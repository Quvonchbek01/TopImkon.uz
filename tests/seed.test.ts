import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

/**
 * Static checks on `supabase/seed.sql`. They run without a database, so CI keeps
 * the 40 demo listings complete even when nobody executed `npm run db:reset`.
 */

const SEED = readFileSync(join(process.cwd(), 'supabase', 'seed.sql'), 'utf8');
const LOCALES = ['en', 'uz', 'ru'] as const;

function splitTopLevel(text: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let inQuote = false;
  let current = '';

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index]!;

    if (inQuote) {
      current += character;
      if (character === "'" && text[index + 1] === "'") {
        current += "'";
        index += 1;
      } else if (character === "'") {
        inQuote = false;
      }
      continue;
    }

    if (character === "'") {
      inQuote = true;
      current += character;
      continue;
    }

    if (character === '(' || character === '[') depth += 1;
    if (character === ')' || character === ']') depth -= 1;

    if (character === ',' && depth === 0) {
      parts.push(current.trim());
      current = '';
      continue;
    }

    current += character;
  }

  if (current.trim()) parts.push(current.trim());
  return parts;
}

const listingLines = SEED.split('\n').filter((line) =>
  /^ {2}\('demo-[a-z0-9-]+', 'Demo /.test(line),
);

const listings = listingLines.map((line) => {
  const slug = line.match(/'(demo-[a-z0-9-]+)'/);
  const body = line.trim().slice(1, -1).replace(/,$/, '');
  const fields = splitTopLevel(body);

  return {
    slug: slug?.[1] ?? '',
    type: fields[2] ?? '',
    deadlineType: fields[12] ?? '',
    nationalityRule: fields[18] ?? '',
  };
});

const translationRows = [...SEED.matchAll(/^ {2}\('(demo-[a-z0-9-]+)', '(en|uz|ru)',(.*)$/gm)].map(
  (match) => ({
    slug: match[1]!,
    locale: match[2] as (typeof LOCALES)[number],
    text: match[3]!,
  }),
);

const translationSlugs = [...new Set(translationRows.map((row) => row.slug))];
const organizations = [
  ...SEED.split('insert into public.organizations')[1]!
    .split(';')[0]!
    .matchAll(/\('(Demo [^']+)'/g),
].map((match) => match[1]!);

describe('seed.sql listings', () => {
  it('contains exactly 40 demo listings and 27 demo organizations', () => {
    expect(listings).toHaveLength(40);
    expect(organizations).toHaveLength(27);
    expect(new Set(listings.map((row) => row.slug)).size).toBe(40);
  });

  it('covers all 14 types, all 4 deadline types and the three nationality rules', () => {
    expect(new Set(listings.map((row) => row.type)).size).toBe(14);
    expect(new Set(listings.map((row) => row.deadlineType))).toEqual(
      new Set(["'fixed'", "'rolling'", "'yearly_recurring'", "'unknown'"]),
    );
    expect(new Set(listings.map((row) => row.nationalityRule))).toEqual(
      new Set(["'open_to_all'", "'only_listed'", "'excluded_listed'"]),
    );
  });

  it('marks every row as demo data', () => {
    expect(SEED).toContain('is_demo');
    expect(SEED).toMatch(/is_demo = true/);
    expect(SEED).toMatch(/d\.is_demo|true,\s*\n\s*-- Draft/);
  });

  it('includes a closed-within-grace listing and one archived listing', () => {
    expect(SEED).toContain("'fixed', -3, 200, 1,");
    expect(SEED).toMatch(/set status = 'archived'[\s\S]*demo-expired-bachelor-scholarship/);
  });

  it('uses reserved example.org URLs only', () => {
    const urls = SEED.match(/https?:\/\/[^'"\s]+/g) ?? [];
    expect(urls.length).toBeGreaterThan(0);
    expect(urls.every((url) => url.startsWith('https://example.org/'))).toBe(true);
  });

  it('never stores the derived Uzbekistan flag and keeps typical_month for yearly rows', () => {
    expect(SEED).not.toContain('uzbekistan_eligible');
    expect(SEED).toContain('typical_month');
  });
});

describe('seed.sql translations', () => {
  it('translates every listing into all three locales', () => {
    expect(translationSlugs).toHaveLength(40);
    expect(translationRows).toHaveLength(120);

    for (const slug of translationSlugs) {
      const locales = translationRows
        .filter((row) => row.slug === slug)
        .map((row) => row.locale)
        .sort();
      expect(locales, `translations for ${slug}`).toEqual([...LOCALES].sort());
    }
  });

  it('writes the Uzbek rows in the new Latin alphabet', () => {
    const uzRows = translationRows.filter((row) => row.locale === 'uz');
    expect(uzRows).toHaveLength(40);

    for (const row of uzRows) {
      for (const oldForm of ['o\u02BB', 'g\u02BB', '\u02BC', "o'", "g'"]) {
        expect(row.text, `${row.slug} still contains ${JSON.stringify(oldForm)}`).not.toContain(
          oldForm,
        );
      }
    }
  });
});

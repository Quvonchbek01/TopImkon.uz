import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

/**
 * Static checks on `supabase/seed.sql`. They run without a database, so CI keeps
 * the demo data complete even when nobody executed `npm run db:reset`.
 *
 * The seed writes listings as one `values` block, one row per demo listing, and
 * translations as a second block joined by slug. A typo in a slug or an
 * organization name drops rows silently in Postgres, which is what these
 * assertions catch.
 */

const SEED_SQL = readFileSync(join(process.cwd(), 'supabase', 'seed.sql'), 'utf8');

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

type Listing = {
  slug: string;
  organization: string;
  type: string;
  deadlineType: string;
  deadlineOffset: string;
  nationalityRule: string;
  verified: string;
  featured: string;
};

function listingRows(): Listing[] {
  const rows: Listing[] = [];

  for (const line of SEED_SQL.split('\n')) {
    const match = line.match(/^ {2}\('(demo-[a-z0-9-]+)', 'Demo ([^']+)'.*\)(?:,?)\r?$/);
    if (!match) continue;

    const body = line.trim().slice(1, -1).replace(/,$/, '');
    const fields = splitTopLevel(body);
    rows.push({
      slug: match[1]!,
      organization: `Demo ${match[2]}`,
      type: fields[2]!,
      deadlineType: fields[12]!,
      deadlineOffset: fields[13]!,
      nationalityRule: fields[18]!,
      verified: fields[27]!,
      featured: fields[28]!,
    });
  }

  return rows;
}

const listings = listingRows();
const organizations = [...SEED_SQL.split('insert into public.organizations')[1]!.split(';')[0]!.matchAll(/\('(Demo [^']+)'/g)].map(
  (match) => match[1]!,
);

const translationRows = [...SEED_SQL.matchAll(/^ {2}\('([a-z0-9-]+)', '(en|uz|ru)',/gm)].map(
  (match) => ({ slug: match[1]!, locale: match[2] as (typeof LOCALES)[number] }),
);

const translationSlugs = [...new Set(translationRows.map((row) => row.slug))];

describe('seed.sql listings', () => {
  it('contains exactly 40 demo listings with unique slugs', () => {
    expect(listings).toHaveLength(40);
    expect(new Set(listings.map((row) => row.slug)).size).toBe(40);
    expect(listings.every((row) => row.slug.startsWith('demo-'))).toBe(true);
  });

  it('joins every listing to a demo organization that exists', () => {
    expect(organizations).toHaveLength(27);
    for (const listing of listings) {
      expect(organizations, `${listing.slug} uses ${listing.organization}`).toContain(
        listing.organization,
      );
    }
  });

  it('covers all 14 opportunity types and all 4 deadline types', () => {
    expect(new Set(listings.map((row) => row.type)).size).toBe(14);
    expect(new Set(listings.map((row) => row.deadlineType))).toEqual(
      new Set(["'fixed'", "'rolling'", "'yearly_recurring'", "'unknown'"]),
    );
  });

  it('covers every nationality rule and keeps the edge cases', () => {
    expect(new Set(listings.map((row) => row.nationalityRule))).toEqual(
      new Set(["'open_to_all'", "'only_listed'", "'excluded_listed'", "'unknown'"]),
    );
  });

  it('only gives fixed deadlines a day offset', () => {
    for (const listing of listings) {
      if (listing.deadlineType === "'fixed'") {
        expect(listing.deadlineOffset, listing.slug).toMatch(/^-?\d+$/);
      } else {
        expect(listing.deadlineOffset, listing.slug).toBe('null');
      }
    }
  });

  it('marks rows as demo data and publishes them after translations', () => {
    expect(SEED_SQL).toContain('is_demo');
    expect(SEED_SQL).toContain("'draft'");
    expect(SEED_SQL).toMatch(/update public\.opportunities\s+set status = 'published'/);
  });

  it('never stores the derived Uzbekistan flag', () => {
    expect(SEED_SQL).not.toContain('uzbekistan_eligible');
  });

  it('stores the eligibility knowledge and language mode explicitly', () => {
    expect(SEED_SQL).toContain('eligibility_knowledge');
    expect(SEED_SQL).toContain('language_requirement_mode');
    expect(SEED_SQL).toContain("'known'");
    expect(SEED_SQL).toContain("'unknown'");
  });

  it('uses reserved example.org URLs only', () => {
    const urls = SEED_SQL.match(/https?:\/\/[^'"\s]+/g) ?? [];
    expect(urls.length).toBeGreaterThan(0);
    expect(urls.every((value) => value.startsWith('https://example.org/'))).toBe(true);
  });
});

describe('seed.sql translations', () => {
  it('translates every listing into all three locales', () => {
    expect(translationSlugs).toHaveLength(40);
    for (const slug of translationSlugs) {
      const locales = translationRows
        .filter((row) => row.slug === slug)
        .map((row) => row.locale)
        .sort();

      expect(locales, `translations for ${slug}`).toEqual([...LOCALES].sort());
      expect(listings.map((row) => row.slug), `${slug} has a listing row`).toContain(slug);
    }
  });

  it('never repeats the same slug and locale pair', () => {
    const seen = new Set(translationRows.map((row) => `${row.slug}|${row.locale}`));
    expect(seen.size).toBe(translationRows.length);
  });

  it('uses the Uzbek modifier letters in the Uzbek titles', () => {
    const uzRows = translationRows.filter((row) => row.locale === 'uz');
    expect(uzRows.length).toBe(40);
    expect(SEED_SQL).toMatch(/[ʻʼ]/);
  });
});

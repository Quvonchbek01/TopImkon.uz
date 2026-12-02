#!/usr/bin/env node
/**
 * Fails if the three message files do not share exactly the same keys, if a
 * value is empty, or if the same ICU placeholders are not used in every locale
 * (ARCHITECTURE.md v2 section 14).
 *
 * Usage: npm run i18n:check
 */
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

const MESSAGES_DIR = join(process.cwd(), 'src', 'messages');
const REQUIRED_LOCALES = ['uz', 'ru', 'en'];

/** @param {unknown} value @param {string} prefix @param {Map<string, unknown>} out */
function flattenEntries(value, prefix = '', out = new Map()) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    if (prefix) out.set(prefix, value);
    return out;
  }

  for (const [key, child] of Object.entries(value)) {
    flattenEntries(child, prefix ? `${prefix}.${key}` : key, out);
  }
  return out;
}

/** @param {string} text @returns {string[]} */
function placeholders(text) {
  return [...text.matchAll(/\{(\w+)/g)].map((match) => match[1]).sort();
}

async function main() {
  const files = await readdir(MESSAGES_DIR);
  const localeFiles = files.filter((file) => file.endsWith('.json')).sort();
  const locales = localeFiles.map((file) => file.replace(/\.json$/, ''));

  const problems = [];
  for (const locale of REQUIRED_LOCALES) {
    if (!locales.includes(locale))
      problems.push(`missing message file: src/messages/${locale}.json`);
  }

  /** @type {Record<string, Map<string, unknown>>} */
  const valuesByLocale = {};
  let allKeys = new Set();

  for (const file of localeFiles) {
    const raw = await readFile(join(MESSAGES_DIR, file), 'utf8');
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (error) {
      problems.push(
        `${file}: invalid JSON (${error instanceof Error ? error.message : 'parse error'})`,
      );
      continue;
    }

    const locale = file.replace(/\.json$/, '');
    const entries = flattenEntries(parsed);
    valuesByLocale[locale] = entries;
    allKeys = new Set([...allKeys, ...entries.keys()]);

    if (locale === 'uz') {
      // Law No. O‘RQ-1184: new Uzbek text uses ö ğ ş ç and the apostrophe ’.
      const oldForms = [
        ['\u02BB', 'ʻ (U+02BB)'],
        ['\u02BC', 'ʼ (U+02BC)'],
        ["o'", "the ASCII o'"],
        ["g'", "the ASCII g'"],
        ["O'", "the ASCII O'"],
        ["G'", "the ASCII G'"],
        ['o\u2019', 'o’ (use ö)'],
        ['g\u2019', 'g’ (use ğ)'],
        ['O\u2019', 'O’ (use Ö)'],
        ['G\u2019', 'G’ (use Ğ)'],
      ];
      for (const [form, label] of oldForms) {
        if (raw.includes(form)) {
          problems.push(`${file}: contains the old Uzbek form ${label}`);
        }
      }
    }

    for (const [key, value] of entries) {
      if (typeof value !== 'string' || value.trim() === '') {
        problems.push(`${file}: empty or non-string value for "${key}"`);
      }
    }
  }

  for (const [locale, entries] of Object.entries(valuesByLocale)) {
    const missing = [...allKeys].filter((key) => !entries.has(key)).sort();
    for (const key of missing) problems.push(`${locale}.json: missing key "${key}"`);
  }

  // ICU placeholders must match the Uzbek source text in every locale.
  const reference = valuesByLocale.uz;
  if (reference) {
    for (const [key, value] of reference) {
      if (typeof value !== 'string') continue;
      const expected = placeholders(value);
      for (const locale of REQUIRED_LOCALES) {
        const translated = valuesByLocale[locale]?.get(key);
        if (typeof translated !== 'string') continue;
        const actual = placeholders(translated);
        if (actual.join(',') !== expected.join(',')) {
          problems.push(
            `${locale}.json: ICU placeholders differ from uz for "${key}" (${actual.join(',') || 'none'} vs ${expected.join(',') || 'none'})`,
          );
        }
      }
    }
  }

  if (problems.length > 0) {
    console.error('i18n check failed:\n');
    for (const problem of problems) console.error(`  - ${problem}`);
    console.error(`\n${problems.length} problem(s) found.`);
    process.exit(1);
  }

  console.log(
    `i18n check passed: ${allKeys.size} keys in ${locales.length} locales (${locales.join(', ')}).`,
  );
}

await main();

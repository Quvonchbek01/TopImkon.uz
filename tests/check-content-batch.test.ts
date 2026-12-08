import fs from 'node:fs';
import { describe, expect, test } from 'vitest';

import { parseCsv } from '@/lib/import/csv';
import { checkHeader, parseImportRow } from '@/lib/import/parse';

/**
 * Checks every content batch exactly the way the admin import does, without
 * touching the database: the real parser, the real header rules, the real value
 * checks, plus duplicate slugs inside a file and already-past deadlines.
 *
 * Run: npx vitest run tests/check-content-batch.test.ts
 * Add a new batch to BATCH_FILES when you create one.
 */
const BATCH_FILES = [
  'content/real/batch-import-all.csv',
  'content/real/batch-08-import.csv',
  'content/real/batch-10-import.csv',
  'content/real/batch-11-import.csv',
];

for (const file of BATCH_FILES) {
  const exists = fs.existsSync(file);

  describe(file, () => {
    test.runIf(exists)('matches the import format', () => {
      const parsed = parseCsv(fs.readFileSync(file, 'utf8'));
      expect(parsed.ok, 'file did not parse').toBe(true);
      if (!parsed.ok) return;

      const header = checkHeader(parsed.header);
      expect(header.missing, 'missing columns').toEqual([]);
      expect(header.unknown, 'unknown columns').toEqual([]);

      const rows = parsed.rows.map((row) => parseImportRow(row, parsed.header));
      const invalid = rows.filter((row) => row.errors.length > 0);
      expect(invalid.map((row) => ({ line: row.line, slug: row.slug, errors: row.errors }))).toEqual([]);

      const seen = new Set<string>();
      const duplicates: string[] = [];
      for (const row of rows) {
        if (row.slug && seen.has(row.slug)) duplicates.push(row.slug);
        if (row.slug) seen.add(row.slug);
      }
      expect(duplicates, 'duplicate slugs').toEqual([]);

      const today = new Date().toISOString().slice(0, 10);
      const past = rows.filter((row) => row.data?.deadline_date && row.data.deadline_date < today);
      expect(past.map((row) => row.slug), 'deadlines already passed').toEqual([]);
    });
  });
}

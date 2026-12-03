import { describe, expect, it } from 'vitest';

import { parseImportRow } from '@/lib/import/parse';
import { TEMPLATE_HEADER } from '@/lib/import/template';

/**
 * Length and range checks on one CSV row (Stage 11 review of Stage 10). These
 * mirror the database limits, so a single bad cell becomes a row error in the
 * preview instead of failing the whole import at commit time.
 */

const HEADER = TEMPLATE_HEADER;

function row(values: Record<string, string>, line = 2) {
  return { line, cells: HEADER.map((column) => values[column] ?? '') };
}

const good = {
  type: 'grant',
  organization: 'Test Foundation',
  slug: 'test-grant',
  country: 'UZ',
  region: 'central_asia',
  is_remote: 'false',
  funding_type: 'fully_funded',
  deadline_type: 'rolling',
  education_levels: 'bachelor',
  fields_of_study: 'engineering',
  application_url: 'https://example.org/apply',
  source_url: 'https://example.org/source',
  title_uz: 'Sinov granti',
};

describe('parseImportRow limits', () => {
  it('accepts a normal duration', () => {
    expect(parseImportRow(row({ ...good, duration_months: '24' }), HEADER).errors).toEqual([]);
  });

  it('reports a zero or too long duration instead of failing the whole file', () => {
    for (const value of ['0', '121']) {
      const parsed = parseImportRow(row({ ...good, duration_months: value }), HEADER);
      expect(parsed.data).toBeNull();
      expect(parsed.errors).toContainEqual({
        column: 'duration_months',
        code: 'invalid_value',
        value,
      });
    }
  });

  it('reports a title longer than the database allows', () => {
    const parsed = parseImportRow(row({ ...good, title_uz: 'A'.repeat(201) }), HEADER);
    expect(parsed.data).toBeNull();
    expect(parsed.errors.some((error) => error.column === 'title_uz')).toBe(true);
  });

  it('reports a summary longer than 400 characters', () => {
    const parsed = parseImportRow(row({ ...good, summary_uz: 'A'.repeat(401) }), HEADER);
    expect(parsed.data).toBeNull();
    expect(parsed.errors.some((error) => error.column === 'summary_uz')).toBe(true);
  });

  it('accepts exactly the maximum lengths', () => {
    const parsed = parseImportRow(
      row({
        ...good,
        title_uz: 'A'.repeat(200),
        summary_uz: 'B'.repeat(400),
      }),
      HEADER,
    );
    expect(parsed.errors).toEqual([]);
    expect(parsed.data).not.toBeNull();
  });
});

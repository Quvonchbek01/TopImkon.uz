import { describe, expect, it } from 'vitest';

import { buildCsvFile, csvCell, parseCsv } from '@/lib/import/csv';
import { checkHeader, parseImportFile, parseImportRow } from '@/lib/import/parse';
import {
  buildSampleCsv,
  buildTemplate,
  SAMPLE_FIRST_DATA_LINE,
  SAMPLE_ERROR_ROWS,
  TEMPLATE_HEADER,
} from '@/lib/import/template';

const HEADER = TEMPLATE_HEADER;

function row(values: Partial<Record<(typeof HEADER)[number], string>>, line = 2) {
  return {
    line,
    cells: HEADER.map((column) => values[column] ?? ''),
  };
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
  education_levels: 'bachelor|master',
  fields_of_study: 'engineering',
  application_url: 'https://example.org/apply',
  source_url: 'https://example.org/source',
  title_uz: 'Sinov granti',
};

describe('parseCsv', () => {
  it('reads quoted fields, escaped quotes and embedded newlines', () => {
    const result = parseCsv('a,b\r\n"x, y","say ""hi"""\r\n"multi\nline",z\r\n');
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.header).toEqual(['a', 'b']);
    expect(result.rows).toHaveLength(2);
    expect(result.rows[0]!.cells).toEqual(['x, y', 'say "hi"']);
    expect(result.rows[1]!.cells).toEqual(['multi\nline', 'z']);
    expect(result.rows[1]!.line).toBe(3);
  });

  it('strips a UTF-8 BOM and skips blank and comment lines', () => {
    const result = parseCsv('\uFEFF;; note, with a comma\r\na,b\n1,2\n\n3,4\n');
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.header).toEqual(['a', 'b']);
    expect(result.headerLine).toBe(2);
    expect(result.rows.map((r) => r.cells)).toEqual([
      ['1', '2'],
      ['3', '4'],
    ]);
    expect(result.rows[0]!.line).toBe(3);
  });

  it('rejects empty input and unclosed quotes', () => {
    expect(parseCsv('   ')).toMatchObject({ ok: false, error: 'empty' });
    expect(parseCsv('a,b\n"open,2\n')).toMatchObject({ ok: false, error: 'unclosed_quote' });
  });

  it('builds a file with a BOM and optional comment lines that parses back', () => {
    const text = buildCsvFile(';; note', ['a', 'b'], [['x,y', 'q"z']]);
    expect(text.startsWith('\uFEFF;; note')).toBe(true);
    const parsed = parseCsv(text);
    expect(parsed.ok && parsed.rows[0]!.cells).toEqual(['x,y', 'q"z']);
    expect(csvCell(null)).toBe('');
  });
});

describe('parseImportRow', () => {
  it('accepts a complete row', () => {
    const parsed = parseImportRow(row(good), HEADER);
    expect(parsed.errors).toEqual([]);
    expect(parsed.data?.translations).toHaveLength(1);
    expect(parsed.data?.education_levels).toEqual(['bachelor', 'master']);
  });

  it('reports every problem of a row at once', () => {
    const parsed = parseImportRow(
      row({ ...good, type: 'webinar', slug: 'Bad Slug', application_url: 'nope' }),
      HEADER,
    );
    const codes = parsed.errors.map((error) => `${error.column}:${error.code}`);
    expect(codes).toContain('type:invalid_value');
    expect(codes).toContain('slug:bad_slug');
    expect(codes).toContain('application_url:invalid_url');
    expect(parsed.data).toBeNull();
  });

  it('needs a title in at least one language', () => {
    const parsed = parseImportRow(row({ ...good, title_uz: '' }), HEADER);
    expect(parsed.errors).toContainEqual({ column: 'title_uz', code: 'missing_title' });
  });

  it('needs a country unless the listing is remote', () => {
    expect(parseImportRow(row({ ...good, country: '' }), HEADER).errors).toContainEqual({
      column: 'country',
      code: 'required',
    });
    expect(parseImportRow(row({ ...good, country: '', is_remote: 'yes' }), HEADER).errors).toEqual(
      [],
    );
  });

  it('needs a date for a fixed deadline and no date otherwise', () => {
    expect(parseImportRow(row({ ...good, deadline_type: 'fixed' }), HEADER).errors).toContainEqual({
      column: 'deadline_date',
      code: 'required',
    });

    expect(
      parseImportRow(
        row({ ...good, deadline_type: 'rolling', deadline_date: '2027-01-01' }),
        HEADER,
      ).errors,
    ).toContainEqual({ column: 'deadline_date', code: 'invalid_value', value: '2027-01-01' });

    const badDate = parseImportRow(
      row({ ...good, deadline_type: 'fixed', deadline_date: '2027-13-45' }),
      HEADER,
    );
    expect(badDate.data).toBeNull();
    expect(badDate.errors.some((error) => error.column === 'deadline_date')).toBe(true);
  });

  it('rejects unknown taxonomy values inside list cells', () => {
    const parsed = parseImportRow(row({ ...good, education_levels: 'bachelor|diploma' }), HEADER);
    expect(parsed.data).toBeNull();
    expect(parsed.errors.some((error) => error.column === 'education_levels')).toBe(true);
  });
});

describe('checkHeader', () => {
  it('lists missing and unknown columns', () => {
    const check = checkHeader(['type', 'organization', 'slug', 'colour']);
    expect(check.missing).toContain('application_url');
    expect(check.unknown).toEqual(['colour']);
  });
});

describe('parseImportFile', () => {
  it('parses the template with exactly one valid row', () => {
    const parsed = parseCsv(buildTemplate());
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.headerLine).toBe(7);
    const summary = parseImportFile(parsed.header, parsed.rows);
    expect(summary.total).toBe(1);
    expect(summary.valid).toBe(1);
  });

  it('parses the 100-row sample: 92 valid, the 8 deliberate errors caught', () => {
    const parsed = parseCsv(buildSampleCsv());
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    const summary = parseImportFile(parsed.header, parsed.rows);
    expect(summary.total).toBe(100);
    expect(summary.valid).toBe(92);
    expect(summary.invalid).toBe(8);

    const invalidRows = summary.rows
      .filter((r) => r.data === null)
      .map((r) => r.line - (SAMPLE_FIRST_DATA_LINE - 1));
    expect(invalidRows.sort((a, b) => a - b)).toEqual([...SAMPLE_ERROR_ROWS]);
  });

  it('flags the second row with the same slug inside the file', () => {
    const parsed = parseImportFile(HEADER, [
      row(good, 2),
      row({ ...good, title_uz: 'Ä°kkinÃ§i' }, 3),
    ]);
    expect(parsed.valid).toBe(1);
    expect(parsed.rows[1]!.errors).toContainEqual({
      column: 'slug',
      code: 'duplicate_in_file',
      value: 'test-grant',
    });
  });
});

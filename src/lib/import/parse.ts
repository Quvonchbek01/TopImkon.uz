import { z } from 'zod';

import {
  deadlineTypeSchema,
  educationLevelSchema,
  fieldOfStudySchema,
  fundingTypeSchema,
  httpUrlSchema,
  isoCountrySchema,
  isoDateSchema,
  localeSchema,
  opportunityTypeSchema,
  regionSchema,
} from '@/lib/validation/taxonomy';

import type { CsvRow } from './csv';

/**
 * The CSV import format (PROJECT_SPEC.md section 6, Stage 10). One row is one
 * listing plus up to three titles. `|` separates list values inside a cell
 * (levels, fields, documents). Validation is row by row so the preview can show
 * every problem with its row number and only valid rows can be committed.
 */

export const CSV_COLUMNS = [
  'type',
  'organization',
  'slug',
  'country',
  'region',
  'city',
  'is_remote',
  'funding_type',
  'deadline_type',
  'deadline_date',
  'duration_months',
  'education_levels',
  'fields_of_study',
  'application_url',
  'source_url',
  'title_uz',
  'summary_uz',
  'title_uz_cyrl',
  'summary_uz_cyrl',
  'title_ru',
  'summary_ru',
  'title_en',
  'summary_en',
] as const;

export type CsvColumn = (typeof CSV_COLUMNS)[number];

export type ParsedRow = {
  line: number;
  /** The slug once it is known (even for an invalid row), for messages. */
  slug: string | null;
  /** Ready-to-insert values (a draft). */
  data: RowListing | null;
  errors: RowError[];
};

export type RowListing = {
  slug: string;
  organization: string;
  type: string;
  country: string | null;
  region: string | null;
  city: string | null;
  is_remote: boolean;
  funding_type: string;
  deadline_type: string;
  deadline_date: string | null;
  duration_months: number | null;
  education_levels: string[];
  fields_of_study: string[];
  application_url: string;
  source_url: string;
  translations: {
    locale: 'uz' | 'uz_cyrl' | 'ru' | 'en';
    title: string;
    short_summary: string | null;
  }[];
};

export type RowError = {
  /** CSV column name, or `row` for problems with the whole line. */
  column: string;
  /** Short code; the UI maps it to a translated sentence. */
  code:
    | 'required'
    | 'invalid_value'
    | 'invalid_url'
    | 'invalid_date'
    | 'bad_slug'
    | 'missing_title'
    | 'duplicate_in_file'
    | 'duplicate_listing';
  /** The value as it appeared (truncated), for the preview. */
  value?: string;
};

const booleanSchema = z.enum(['true', 'false', 'yes', 'no', '1', '0', '']);

const rowSchema = z
  .object({
    slug: z
      .string()
      .trim()
      .min(1)
      .max(120)
      .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
    organization: z.string().trim().min(1).max(160),
    type: opportunityTypeSchema,
    country: isoCountrySchema.nullable(),
    region: regionSchema.nullable(),
    city: z.string().trim().max(120).nullable(),
    is_remote: booleanSchema,
    funding_type: fundingTypeSchema,
    deadline_type: deadlineTypeSchema,
    deadline_date: isoDateSchema.nullable(),
    duration_months: z.string().regex(/^\d+$/).nullable(),
    education_levels: z.array(educationLevelSchema),
    fields_of_study: z.array(fieldOfStudySchema),
    application_url: httpUrlSchema,
    source_url: httpUrlSchema,
  })
  .strict();

function cell(row: CsvRow, header: string[], column: CsvColumn): string {
  const index = header.indexOf(column);
  return index === -1 ? '' : (row.cells[index] ?? '').trim();
}

function list(value: string): string[] {
  return value
    .split('|')
    .map((item) => item.trim())
    .filter(Boolean);
}

function emptyToNull(value: string): string | null {
  return value.length > 0 ? value : null;
}

/** Columns that may be left blank (the database has sensible defaults). */
const OPTIONAL_COLUMNS = new Set(['country', 'region', 'city', 'deadline_date', 'duration_months']);

/** Reads the title columns; a row needs at least one title. Uzbek Cyrillic is optional. */
function readTranslations(row: CsvRow, header: string[]) {
  return (['uz', 'uz_cyrl', 'ru', 'en'] as const)
    .map((locale) => ({
      locale,
      title: cell(row, header, `title_${locale}` as CsvColumn),
      summary: cell(row, header, `summary_${locale}` as CsvColumn),
    }))
    .filter((translation) => translation.title.length > 0);
}

/**
 * Validates one CSV row. The result always carries the row line number; errors
 * are collected (not thrown) so the preview can show all of them at once.
 */
export function parseImportRow(row: CsvRow, header: string[]): ParsedRow {
  const errors: RowError[] = [];
  const raw = {
    slug: cell(row, header, 'slug'),
    organization: cell(row, header, 'organization'),
    type: cell(row, header, 'type'),
    country: emptyToNull(cell(row, header, 'country')),
    region: emptyToNull(cell(row, header, 'region')),
    city: emptyToNull(cell(row, header, 'city')),
    is_remote: cell(row, header, 'is_remote').toLowerCase(),
    funding_type: cell(row, header, 'funding_type'),
    deadline_type: cell(row, header, 'deadline_type'),
    deadline_date: emptyToNull(cell(row, header, 'deadline_date')),
    duration_months: emptyToNull(cell(row, header, 'duration_months')),
    education_levels: list(cell(row, header, 'education_levels')),
    fields_of_study: list(cell(row, header, 'fields_of_study')),
    application_url: cell(row, header, 'application_url'),
    source_url: cell(row, header, 'source_url'),
  };

  const slug = raw.slug || null;
  const translations = readTranslations(row, header);

  for (const [column, value] of Object.entries(raw)) {
    if (value === null || value === '') {
      if (OPTIONAL_COLUMNS.has(column)) continue;
      errors.push({ column, code: 'required', value: undefined });
    }
  }
  if (raw.education_levels.length === 0) {
    errors.push({ column: 'education_levels', code: 'required' });
  }
  if (raw.fields_of_study.length === 0) {
    errors.push({ column: 'fields_of_study', code: 'required' });
  }
  if (translations.length === 0) errors.push({ column: 'title_uz', code: 'missing_title' });

  const parsed = rowSchema.safeParse(raw);

  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const column = String(issue.path[0] ?? 'row');
      if (errors.some((error) => error.column === column && error.code === 'required')) continue;

      const value = String(raw[column as keyof typeof raw] ?? '').slice(0, 60);
      const code: RowError['code'] =
        column === 'slug'
          ? 'bad_slug'
          : column === 'application_url' || column === 'source_url'
            ? 'invalid_url'
            : column === 'deadline_date'
              ? 'invalid_date'
              : 'invalid_value';
      errors.push({ column, code, value });
    }
  }

  // The database also checks these; catching them here gives a clearer message.
  if (parsed.success) {
    const data = parsed.data;
    const remote = ['true', 'yes', '1'].includes(data.is_remote);
    if (!remote && !data.country) {
      errors.push({ column: 'country', code: 'required' });
    }
    if (data.deadline_type === 'fixed' && !data.deadline_date) {
      errors.push({ column: 'deadline_date', code: 'required' });
    }
    if (data.deadline_type !== 'fixed' && data.deadline_date) {
      errors.push({ column: 'deadline_date', code: 'invalid_value', value: data.deadline_date });
    }
    if (data.duration_months != null) {
      const months = Number(data.duration_months);
      if (!Number.isFinite(months) || months < 1 || months > 120) {
        errors.push({
          column: 'duration_months',
          code: 'invalid_value',
          value: data.duration_months,
        });
      }
    }
  }

  // Title and summary lengths are database limits; catching them per row keeps
  // one bad cell from failing the whole import at commit time.
  for (const translation of translations) {
    if (translation.title.length > 200) {
      errors.push({
        column: `title_${translation.locale}`,
        code: 'invalid_value',
        value: translation.title.slice(0, 40),
      });
    }
    if (translation.summary.length > 400) {
      errors.push({
        column: `summary_${translation.locale}`,
        code: 'invalid_value',
        value: translation.summary.slice(0, 40),
      });
    }
  }

  if (errors.length > 0 || !parsed.success) {
    return { line: row.line, slug, data: null, errors };
  }

  const data = parsed.data;
  const isRemote = ['true', 'yes', '1'].includes(data.is_remote);

  return {
    line: row.line,
    slug,
    errors: [],
    data: {
      slug: data.slug,
      organization: data.organization,
      type: data.type,
      country: data.country,
      region: data.region,
      city: data.city,
      is_remote: isRemote,
      funding_type: data.funding_type,
      deadline_type: data.deadline_type,
      deadline_date: data.deadline_date,
      duration_months: data.duration_months ? Number(data.duration_months) : null,
      education_levels: data.education_levels,
      fields_of_study: data.fields_of_study,
      application_url: data.application_url,
      source_url: data.source_url,
      translations: translations.map((translation) => ({
        locale: localeSchema.parse(translation.locale),
        title: translation.title,
        short_summary: emptyToNull(translation.summary),
      })),
    },
  };
}

/** Checks the file header once; unknown or missing columns are reported. */
export function checkHeader(header: string[]): { missing: CsvColumn[]; unknown: string[] } {
  const missing = CSV_COLUMNS.filter((column) => !header.includes(column));
  const unknown = header.filter(
    (value) => value.length > 0 && !(CSV_COLUMNS as readonly string[]).includes(value),
  );
  return { missing, unknown };
}

/** Marks the second and later rows with the same slug inside one file. */
export function markDuplicatesInFile(rows: ParsedRow[]): ParsedRow[] {
  const seen = new Set<string>();
  return rows.map((row) => {
    if (!row.slug) return row;
    if (seen.has(row.slug)) {
      return {
        ...row,
        data: null,
        errors: [...row.errors, { column: 'slug', code: 'duplicate_in_file', value: row.slug }],
      };
    }
    seen.add(row.slug);
    return row;
  });
}

export type ImportSummary = {
  total: number;
  valid: number;
  invalid: number;
  rows: ParsedRow[];
};

/** Parses a whole file: header check, every row, then in-file duplicates. */
export function parseImportFile(header: string[], rows: CsvRow[]): ImportSummary {
  const parsed = markDuplicatesInFile(rows.map((row) => parseImportRow(row, header)));
  const valid = parsed.filter((row) => row.data !== null).length;
  return { total: parsed.length, valid, invalid: parsed.length - valid, rows: parsed };
}

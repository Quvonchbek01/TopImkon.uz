import { z } from 'zod';

import {
  APPLICATION_FEE_FILTERS,
  applicationFeeFilterSchema,
  EDUCATION_LEVELS,
  educationLevelSchema,
  FIELDS_OF_STUDY,
  fieldOfStudySchema,
  FUNDING_TYPES,
  fundingTypeSchema,
  isoCountrySchema,
  isoDateSchema,
  LANGUAGE_TESTS,
  languageTestSchema,
  OPPORTUNITY_TYPES,
  opportunityTypeSchema,
  REGIONS,
  regionSchema,
} from '@/lib/validation/taxonomy';

import {
  DEADLINE_FILTERS,
  SEARCH_SORTS,
  WORK_MODES,
  type DeadlineFilter,
  type SearchCursor,
  type SearchFilters,
  type SearchRpcParams,
  type SearchSort,
} from './types';

/**
 * URL <-> filter conversion for Explore (PROJECT_SPEC.md section 8).
 *
 * The URL is the single source of truth: refresh, back/forward and sharing all
 * replay the same search. Parsing is forgiving on purpose - unknown or invalid
 * values are dropped instead of throwing, because a URL is user input and a
 * broken link must still render a usable page.
 *
 * Query keys are short and stable:
 *   q, type, level, field, country, region, funding, deadline, from, to,
 *   test, score, mode, eligible, verified, closed, sort, cursor
 */

export const DEFAULT_SEARCH_SORT: SearchSort = 'deadline';
export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 50;

export type SearchParamsInput = URLSearchParams | Record<string, string | string[] | undefined>;

/** A cursor is opaque to the UI; only the RPC knows what it means. */
const cursorSchema = z
  .object({
    d: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
    c: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/)
      .optional(),
    s: z.number().int().nonnegative().optional(),
    i: z.string().uuid(),
  })
  .strict();

const sortSchema = z.enum(SEARCH_SORTS);
const deadlineSchema = z.enum(DEADLINE_FILTERS);
const workModeSchema = z.enum(WORK_MODES);
const scoreSchema = z.coerce.number().min(0).max(200);

export function emptySearchFilters(): SearchFilters {
  return {
    q: '',
    types: [],
    education_levels: [],
    fields: [],
    countries: [],
    regions: [],
    funding: [],
    application_fee: null,
    deadline: null,
    deadline_from: null,
    deadline_to: null,
    include_closed: false,
    language_test: null,
    language_score: null,
    modes: [],
    eligible_only: false,
    verified_only: false,
    sort: DEFAULT_SEARCH_SORT,
    cursor: null,
  };
}

function toRecord(input: SearchParamsInput): Record<string, string | string[] | undefined> {
  if (!(input instanceof URLSearchParams)) return input;

  const record: Record<string, string | string[]> = {};
  for (const key of new Set(input.keys())) {
    const values = input.getAll(key);
    const [first] = values;
    record[key] = values.length === 1 && first !== undefined ? first : values;
  }
  return record;
}

function readValues(input: Record<string, string | string[] | undefined>, key: string): string[] {
  const raw = input[key];
  if (raw === undefined) return [];

  const values = (Array.isArray(raw) ? raw : [raw]).flatMap((value) => value.split(','));
  return values.map((value) => value.trim()).filter((value) => value.length > 0);
}

function readOne(
  input: Record<string, string | string[] | undefined>,
  key: string,
): string | undefined {
  const [first] = readValues(input, key);
  return first;
}

function readBoolean(input: Record<string, string | string[] | undefined>, key: string): boolean {
  const value = readOne(input, key)?.toLowerCase();
  return value === '1' || value === 'true' || value === 'yes';
}

/** Keep only valid taxonomy values, in the order they appeared, without repeats. */
function readEnumList<T extends string>(
  input: Record<string, string | string[] | undefined>,
  key: string,
  schema: z.ZodType<T>,
): T[] {
  const seen = new Set<T>();
  for (const value of readValues(input, key)) {
    const parsed = schema.safeParse(value);
    if (parsed.success) seen.add(parsed.data);
  }
  return [...seen];
}

function readCountryList(input: Record<string, string | string[] | undefined>): string[] {
  const seen = new Set<string>();
  for (const value of readValues(input, 'country')) {
    const parsed = isoCountrySchema.safeParse(value.toUpperCase());
    if (parsed.success) seen.add(parsed.data);
  }
  return [...seen];
}

/** Collapses runs of whitespace so "  data   science " and "data science" match. */
export function normalizeQueryText(value: string): string {
  return value.replace(/\s+/g, ' ').trim().slice(0, 120);
}

function decodeCursor(value: string | undefined): SearchCursor | null {
  if (!value) return null;

  try {
    const padded =
      value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (value.length % 4)) % 4);
    const parsed = cursorSchema.safeParse(JSON.parse(atob(padded)));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

function encodeCursor(cursor: SearchCursor): string {
  return btoa(JSON.stringify(cursor)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function parseSearchParams(input: SearchParamsInput): SearchFilters {
  const record = toRecord(input);
  const filters = emptySearchFilters();

  filters.q = normalizeQueryText(readOne(record, 'q') ?? '');
  filters.types = readEnumList(record, 'type', opportunityTypeSchema);
  filters.education_levels = readEnumList(record, 'level', educationLevelSchema);
  filters.fields = readEnumList(record, 'field', fieldOfStudySchema);
  filters.countries = readCountryList(record);
  filters.regions = readEnumList(record, 'region', regionSchema);
  filters.funding = readEnumList(record, 'funding', fundingTypeSchema);
  filters.application_fee = readEnumList(record, 'fee', applicationFeeFilterSchema)[0] ?? null;
  filters.modes = readEnumList(record, 'mode', workModeSchema);
  filters.include_closed = readBoolean(record, 'closed');
  filters.eligible_only = readBoolean(record, 'eligible');
  filters.verified_only = readBoolean(record, 'verified');
  filters.cursor = decodeCursor(readOne(record, 'cursor'));

  const sort = sortSchema.safeParse(readOne(record, 'sort'));
  filters.sort = sort.success ? sort.data : DEFAULT_SEARCH_SORT;

  const deadline = deadlineSchema.safeParse(readOne(record, 'deadline'));
  const requestedDeadline: DeadlineFilter | null = deadline.success ? deadline.data : null;

  if (requestedDeadline === 'custom') {
    const from = isoDateSchema.safeParse(readOne(record, 'from'));
    const to = isoDateSchema.safeParse(readOne(record, 'to'));
    if (from.success && to.success && from.data <= to.data) {
      filters.deadline = 'custom';
      filters.deadline_from = from.data;
      filters.deadline_to = to.data;
    }
  } else {
    filters.deadline = requestedDeadline;
  }

  const test = languageTestSchema.safeParse(readOne(record, 'test'));
  if (test.success) {
    filters.language_test = test.data;
    if (test.data !== 'none') {
      const score = scoreSchema.safeParse(readOne(record, 'score'));
      if (score.success) filters.language_score = score.data;
    }
  }

  return filters;
}

function appendList(params: URLSearchParams, key: string, values: readonly string[]): void {
  if (values.length > 0) params.set(key, values.join(','));
}

export function serializeSearchFilters(filters: SearchFilters): string {
  const params = new URLSearchParams();

  if (filters.q) params.set('q', filters.q);
  appendList(params, 'type', filters.types);
  appendList(params, 'level', filters.education_levels);
  appendList(params, 'field', filters.fields);
  appendList(params, 'country', filters.countries);
  appendList(params, 'region', filters.regions);
  appendList(params, 'funding', filters.funding);
  if (filters.application_fee) params.set('fee', filters.application_fee);

  if (filters.deadline) {
    params.set('deadline', filters.deadline);
    if (filters.deadline === 'custom' && filters.deadline_from && filters.deadline_to) {
      params.set('from', filters.deadline_from);
      params.set('to', filters.deadline_to);
    }
  }

  if (filters.language_test) {
    params.set('test', filters.language_test);
    if (filters.language_test !== 'none' && filters.language_score !== null) {
      params.set('score', String(filters.language_score));
    }
  }

  appendList(params, 'mode', filters.modes);
  if (filters.eligible_only) params.set('eligible', '1');
  if (filters.verified_only) params.set('verified', '1');
  if (filters.include_closed) params.set('closed', '1');
  if (filters.sort !== DEFAULT_SEARCH_SORT) params.set('sort', filters.sort);
  if (filters.cursor) params.set('cursor', encodeCursor(filters.cursor));

  return params.toString();
}

/** The JSON payload accepted by the `search_opportunities` RPC. */
export function buildSearchRpcParams(
  filters: SearchFilters,
  limit: number = DEFAULT_PAGE_SIZE,
): SearchRpcParams {
  const params: SearchRpcParams = {
    sort: filters.sort,
    limit: Math.min(Math.max(Math.trunc(limit), 1), MAX_PAGE_SIZE),
  };

  if (filters.q) params.q = filters.q;
  if (filters.types.length > 0) params.types = filters.types;
  if (filters.education_levels.length > 0) {
    params.education_levels = filters.education_levels;
  }
  if (filters.fields.length > 0) params.fields = filters.fields;
  if (filters.countries.length > 0) params.countries = filters.countries;
  if (filters.regions.length > 0) params.regions = filters.regions;
  if (filters.funding.length > 0) params.funding = filters.funding;
  if (filters.application_fee) params.application_fee = filters.application_fee;
  if (filters.modes.length > 0) params.modes = filters.modes;

  if (filters.deadline) {
    params.deadline = filters.deadline;
    if (filters.deadline === 'custom') {
      if (filters.deadline_from) params.deadline_from = filters.deadline_from;
      if (filters.deadline_to) params.deadline_to = filters.deadline_to;
    }
  }

  if (filters.language_test) {
    params.language_test = filters.language_test;
    if (filters.language_test !== 'none' && filters.language_score !== null) {
      params.language_score = filters.language_score;
    }
  }

  if (filters.include_closed) params.include_closed = true;
  if (filters.eligible_only) params.eligible_only = true;
  if (filters.verified_only) params.verified_only = true;
  if (filters.cursor) params.cursor = filters.cursor;

  return params;
}

/** True when the user narrowed the result set (sort and cursor are not chips). */
export function hasActiveFilters(filters: SearchFilters): boolean {
  return (
    filters.q.length > 0 ||
    filters.types.length > 0 ||
    filters.education_levels.length > 0 ||
    filters.fields.length > 0 ||
    filters.countries.length > 0 ||
    filters.regions.length > 0 ||
    filters.funding.length > 0 ||
    filters.application_fee !== null ||
    filters.deadline !== null ||
    filters.language_test !== null ||
    filters.modes.length > 0 ||
    filters.eligible_only ||
    filters.verified_only ||
    filters.include_closed
  );
}

export {
  APPLICATION_FEE_FILTERS,
  DEADLINE_FILTERS,
  EDUCATION_LEVELS,
  FIELDS_OF_STUDY,
  FUNDING_TYPES,
  LANGUAGE_TESTS,
  OPPORTUNITY_TYPES,
  REGIONS,
  SEARCH_SORTS,
  WORK_MODES,
};

import { describe, expect, it } from 'vitest';

import {
  buildSearchRpcParams,
  emptySearchFilters,
  hasActiveFilters,
  normalizeQueryText,
  parseSearchParams,
  serializeSearchFilters,
} from '@/lib/search/filters';
import type { SearchCursor, SearchFilters } from '@/lib/search/types';

const cursor: SearchCursor = {
  d: '2026-12-31',
  c: '2026-11-30T12:00:00+00:00',
  s: 5,
  i: '11111111-1111-4111-8111-111111111111',
};

function fullFilters(): SearchFilters {
  return {
    q: 'data science',
    types: ['internship', 'scholarship_master'],
    education_levels: ['bachelor', 'master'],
    fields: ['engineering', 'computer_science_it'],
    countries: ['DE', 'UZ'],
    regions: ['europe', 'online'],
    funding: ['fully_funded'],
    application_fee: 'has_fee',
    deadline: 'custom',
    deadline_from: '2026-12-01',
    deadline_to: '2026-12-31',
    include_closed: true,
    language_test: 'ielts',
    language_score: 7,
    modes: ['remote', 'hybrid'],
    eligible_only: true,
    verified_only: true,
    sort: 'saved',
    cursor,
  };
}

describe('parseSearchParams', () => {
  it('returns defaults for an empty URL', () => {
    expect(parseSearchParams(new URLSearchParams())).toEqual(emptySearchFilters());
  });

  it('reads repeated and comma separated values, then dedupes them', () => {
    const params = new URLSearchParams(
      'type=internship,scholarship_master&type=internship&level=bachelor&level=master&field=engineering',
    );
    const filters = parseSearchParams(params);

    expect(filters.types).toEqual(['internship', 'scholarship_master']);
    expect(filters.education_levels).toEqual(['bachelor', 'master']);
    expect(filters.fields).toEqual(['engineering']);
  });

  it('drops unknown taxonomy values instead of throwing', () => {
    const filters = parseSearchParams(
      new URLSearchParams('type=not_a_type&level=phd&funding=free&region=mars&mode=teleport'),
    );

    expect(filters.types).toEqual([]);
    expect(filters.funding).toEqual([]);
    expect(filters.regions).toEqual([]);
    expect(filters.modes).toEqual([]);
    expect(filters.education_levels).toEqual(['phd']);
  });

  it('uppercases and validates country codes', () => {
    const filters = parseSearchParams(new URLSearchParams('country=de,uz&country=USA&country=1A'));

    expect(filters.countries).toEqual(['DE', 'UZ']);
  });

  it('normalizes the query text', () => {
    expect(parseSearchParams(new URLSearchParams('q=%20%20data%20%20%20science%20')).q).toBe(
      'data science',
    );
  });

  it('accepts a custom deadline only when both dates are valid', () => {
    expect(
      parseSearchParams(new URLSearchParams('deadline=custom&from=2026-12-01&to=2026-12-31')),
    ).toMatchObject({
      deadline: 'custom',
      deadline_from: '2026-12-01',
      deadline_to: '2026-12-31',
    });

    expect(
      parseSearchParams(new URLSearchParams('deadline=custom&from=2026-12-31&to=2026-12-01')),
    ).toMatchObject({ deadline: null, deadline_from: null, deadline_to: null });

    expect(parseSearchParams(new URLSearchParams('deadline=custom&from=2026-12-01'))).toMatchObject(
      { deadline: null },
    );
  });

  it('keeps dates only for the custom deadline', () => {
    const filters = parseSearchParams(
      new URLSearchParams('deadline=month&from=2026-12-01&to=2026-12-31'),
    );

    expect(filters.deadline).toBe('month');
    expect(filters.deadline_from).toBeNull();
    expect(filters.deadline_to).toBeNull();
  });

  it('reads the language test and score, and ignores a score for "none"', () => {
    expect(parseSearchParams(new URLSearchParams('test=ielts&score=6.5'))).toMatchObject({
      language_test: 'ielts',
      language_score: 6.5,
    });

    expect(parseSearchParams(new URLSearchParams('test=none&score=7'))).toMatchObject({
      language_test: 'none',
      language_score: null,
    });

    expect(parseSearchParams(new URLSearchParams('test=unknown&score=7'))).toMatchObject({
      language_test: null,
      language_score: null,
    });
  });

  it('reads the application fee filter and drops unknown values', () => {
    expect(parseSearchParams(new URLSearchParams('fee=no_fee')).application_fee).toBe('no_fee');
    expect(parseSearchParams(new URLSearchParams('fee=has_fee')).application_fee).toBe('has_fee');
    expect(parseSearchParams(new URLSearchParams('fee=maybe')).application_fee).toBeNull();
  });

  it('reads boolean toggles from 1 and true', () => {
    expect(
      parseSearchParams(new URLSearchParams('eligible=1&verified=true&closed=yes')),
    ).toMatchObject({ eligible_only: true, verified_only: true, include_closed: true });

    expect(
      parseSearchParams(new URLSearchParams('eligible=0&verified=false&closed=off')),
    ).toMatchObject({ eligible_only: false, verified_only: false, include_closed: false });
  });

  it('ignores an invalid sort and falls back to deadline', () => {
    expect(parseSearchParams(new URLSearchParams('sort=best')).sort).toBe('deadline');
    expect(parseSearchParams(new URLSearchParams('sort=newest')).sort).toBe('newest');
  });

  it('decodes a cursor and drops a malformed one', () => {
    const encoded = serializeSearchFilters({ ...emptySearchFilters(), cursor });

    expect(parseSearchParams(new URLSearchParams(encoded)).cursor).toEqual(cursor);
    expect(parseSearchParams(new URLSearchParams('cursor=not-base64')).cursor).toBeNull();

    const badShape = Buffer.from(JSON.stringify({ nope: true })).toString('base64url');
    expect(parseSearchParams(new URLSearchParams(`cursor=${badShape}`)).cursor).toBeNull();
  });
});

describe('serializeSearchFilters', () => {
  it('round-trips every filter through the URL', () => {
    const filters = fullFilters();

    expect(parseSearchParams(new URLSearchParams(serializeSearchFilters(filters)))).toEqual(
      filters,
    );
  });

  it('writes nothing for default filters', () => {
    expect(serializeSearchFilters(emptySearchFilters())).toBe('');
  });

  it('writes dates only for a custom deadline', () => {
    const month = serializeSearchFilters({
      ...emptySearchFilters(),
      deadline: 'month',
      deadline_from: '2026-12-01',
      deadline_to: '2026-12-31',
    });

    expect(month).toBe('deadline=month');
  });

  it('writes booleans as 1 and omits the default sort', () => {
    const query = serializeSearchFilters({
      ...emptySearchFilters(),
      eligible_only: true,
      verified_only: true,
      include_closed: true,
    });

    expect(query).toBe('eligible=1&verified=1&closed=1');
  });

  it('keeps a stable key order for shareable links', () => {
    const query = serializeSearchFilters({
      ...emptySearchFilters(),
      q: 'ielts',
      types: ['internship'],
      countries: ['DE'],
      sort: 'newest',
    });

    expect(query).toBe('q=ielts&type=internship&country=DE&sort=newest');
  });
});

describe('buildSearchRpcParams', () => {
  it('omits empty filters and keeps the sort and limit', () => {
    expect(buildSearchRpcParams(emptySearchFilters())).toEqual({
      sort: 'deadline',
      limit: 20,
    });
  });

  it('passes the active filters through', () => {
    const params = buildSearchRpcParams(fullFilters(), 12);

    expect(params).toMatchObject({
      q: 'data science',
      types: ['internship', 'scholarship_master'],
      countries: ['DE', 'UZ'],
      application_fee: 'has_fee',
      deadline: 'custom',
      deadline_from: '2026-12-01',
      deadline_to: '2026-12-31',
      language_test: 'ielts',
      language_score: 7,
      include_closed: true,
      eligible_only: true,
      verified_only: true,
      sort: 'saved',
      limit: 12,
      cursor,
    });
  });

  it('clamps a page size into the RPC range', () => {
    expect(buildSearchRpcParams(emptySearchFilters(), 0).limit).toBe(1);
    expect(buildSearchRpcParams(emptySearchFilters(), 999).limit).toBe(50);
  });

  it('does not send a score for the "no test" option', () => {
    const params = buildSearchRpcParams({
      ...emptySearchFilters(),
      language_test: 'none',
      language_score: 7,
    });

    expect(params.language_test).toBe('none');
    expect(params.language_score).toBeUndefined();
  });
});

describe('hasActiveFilters', () => {
  it('ignores sort and cursor but counts a search query', () => {
    expect(hasActiveFilters({ ...emptySearchFilters(), sort: 'newest', cursor })).toBe(false);
    expect(hasActiveFilters({ ...emptySearchFilters(), q: 'ielts' })).toBe(true);
    expect(hasActiveFilters({ ...emptySearchFilters(), include_closed: true })).toBe(true);
  });
});

describe('normalizeQueryText', () => {
  it('collapses whitespace and caps the length', () => {
    expect(normalizeQueryText('  a   b  ')).toBe('a b');
    expect(normalizeQueryText('x'.repeat(200))).toHaveLength(120);
  });
});

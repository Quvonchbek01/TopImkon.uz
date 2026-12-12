import { describe, expect, it } from 'vitest';

import {
  deadlineInfo,
  deadlineTone,
  daysUntil,
  fieldTags,
  hitTitle,
  locationLabel,
} from '@/lib/search/display';

const base = {
  deadline_type: 'fixed',
  deadline_date: '2026-12-10',
  is_remote: false,
  is_hybrid: false,
  city: 'Seoul',
  country: 'KR',
} as const;

describe('daysUntil', () => {
  it('counts whole calendar days, deadline day inclusive', () => {
    expect(daysUntil('2026-12-10', '2026-12-10')).toBe(0);
    expect(daysUntil('2026-12-10', '2026-12-01')).toBe(9);
    expect(daysUntil('2026-12-10', '2026-12-11')).toBe(-1);
  });
});

describe('deadlineInfo', () => {
  it('returns today / soon / later for fixed deadlines', () => {
    expect(deadlineInfo({ ...base, deadline_date: '2026-12-10' }, '2026-12-10')).toEqual({
      kind: 'closes_today',
      days: 0,
      date: '2026-12-10',
    });
    expect(deadlineInfo({ ...base, deadline_date: '2026-12-08' }, '2026-12-01')).toEqual({
      kind: 'closes_in',
      days: 7,
      date: '2026-12-08',
    });
    expect(deadlineInfo(base, '2026-11-01')).toEqual({
      kind: 'closes_on',
      days: 39,
      date: '2026-12-10',
    });
  });

  it('marks a passed deadline as closed', () => {
    expect(deadlineInfo(base, '2026-12-15').kind).toBe('closed');
  });

  it('maps rolling, yearly and unknown deadlines to their kinds', () => {
    expect(deadlineInfo({ ...base, deadline_type: 'rolling' }, '2026-12-01').kind).toBe('rolling');
    expect(deadlineInfo({ ...base, deadline_type: 'yearly_recurring' }, '2026-12-01').kind).toBe(
      'yearly',
    );
    expect(deadlineInfo({ ...base, deadline_type: 'unknown' }, '2026-12-01').kind).toBe('none');
    expect(deadlineInfo({ ...base, deadline_date: null }, '2026-12-01').kind).toBe('none');
  });
});

describe('deadlineTone', () => {
  it('uses the four urgency bands', () => {
    expect(deadlineTone(1)).toBe('urgent');
    expect(deadlineTone(3)).toBe('urgent');
    expect(deadlineTone(4)).toBe('soon');
    expect(deadlineTone(14)).toBe('soon');
    expect(deadlineTone(15)).toBe('warning');
    expect(deadlineTone(30)).toBe('warning');
    expect(deadlineTone(31)).toBe('far');
  });
});

describe('locationLabel', () => {
  it('shows "Remote" for remote rows and city + country otherwise', () => {
    expect(locationLabel({ ...base, is_remote: true }, 'Masofadan')).toBe('Masofadan');
    expect(locationLabel(base, 'Masofadan')).toBe('Seoul, KR');
    expect(locationLabel({ ...base, city: null, country: null }, 'Masofadan')).toBe('');
  });
});

describe('fieldTags', () => {
  it('shows one field and counts the overflow, ignoring any_field', () => {
    expect(fieldTags(['engineering', 'computer_science_it'])).toEqual({
      shown: ['engineering'],
      overflow: 1,
    });
    expect(fieldTags(['any_field'])).toEqual({ shown: [], overflow: 0 });
    expect(fieldTags(['finance'])).toEqual({ shown: ['finance'], overflow: 0 });
  });
});

describe('hitTitle', () => {
  const hit = {
    slug: 'usaid-grant',
    translations: {
      uz: { title: 'USAID granti', short_summary: null },
      'uz-Cyrl': { title: 'УСАИД гранти', short_summary: null },
      en: { title: 'USAID grant', short_summary: null },
    },
  };

  it('returns the title for the requested locale', () => {
    expect(hitTitle(hit, 'uz')).toBe('USAID granti');
    expect(hitTitle(hit, 'en')).toBe('USAID grant');
  });

  it('reads Uzbek Latin before English for Uzbek Cyrillic', () => {
    expect(hitTitle(hit, 'uz-Cyrl')).toBe('УСАИД гранти');
    expect(hitTitle({ ...hit, translations: { uz: hit.translations.uz } }, 'uz-Cyrl')).toBe(
      'USAID granti',
    );
  });

  it('falls back to English, then to the slug, so a title is never empty', () => {
    expect(hitTitle({ ...hit, translations: { en: hit.translations.en } }, 'ru')).toBe(
      'USAID grant',
    );
    expect(hitTitle({ ...hit, translations: {} }, 'ru')).toBe('usaid-grant');
  });
});

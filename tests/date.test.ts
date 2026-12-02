import { describe, expect, it } from 'vitest';

import { todayInTimeZone } from '@/lib/date';

describe('todayInTimeZone', () => {
  it('uses the Tashkent calendar day, not the UTC day', () => {
    expect(todayInTimeZone(new Date('2026-05-01T20:00:00Z'))).toBe('2026-05-02');
  });

  it('keeps the same day before the UTC evening boundary', () => {
    expect(todayInTimeZone(new Date('2026-05-01T18:59:00Z'))).toBe('2026-05-01');
  });

  it('returns an ISO date with zero padding', () => {
    expect(todayInTimeZone(new Date('2026-01-05T10:00:00Z'))).toBe('2026-01-05');
  });
});

import { describe, expect, it } from 'vitest';

import {
  emptyToNull,
  parseSavedSort,
  REPORT_REASONS,
  reportInputSchema,
  saveInputSchema,
  suggestInputSchema,
} from '@/lib/validation/user-content';

const listing = '11111111-1111-4111-8111-111111111111';

describe('reportInputSchema', () => {
  it('accepts each reason with and without details', () => {
    for (const reason of REPORT_REASONS) {
      expect(reportInputSchema.safeParse({ opportunityId: listing, reason }).success).toBe(true);
      expect(
        reportInputSchema.safeParse({ opportunityId: listing, reason, details: 'Deadline passed' })
          .success,
      ).toBe(true);
    }
  });

  it('rejects unknown reasons, bad ids, long notes and extra keys', () => {
    expect(reportInputSchema.safeParse({ opportunityId: listing, reason: 'spam' }).success).toBe(
      false,
    );
    expect(reportInputSchema.safeParse({ opportunityId: 'abc', reason: 'scam' }).success).toBe(
      false,
    );
    expect(
      reportInputSchema.safeParse({
        opportunityId: listing,
        reason: 'scam',
        details: 'x'.repeat(2001),
      }).success,
    ).toBe(false);
    expect(
      reportInputSchema.safeParse({ opportunityId: listing, reason: 'scam', userId: 'mine' })
        .success,
    ).toBe(false);
  });
});

describe('suggestInputSchema', () => {
  it('needs an http(s) link', () => {
    expect(suggestInputSchema.safeParse({ url: 'https://example.org/x' }).success).toBe(true);
    expect(suggestInputSchema.safeParse({ url: 'http://example.org' }).success).toBe(true);
    expect(suggestInputSchema.safeParse({ url: 'example.org' }).success).toBe(false);
    expect(suggestInputSchema.safeParse({ url: 'javascript:alert(1)' }).success).toBe(false);
    expect(suggestInputSchema.safeParse({ url: 'ftp://example.org' }).success).toBe(false);
  });

  it('trims the note and caps it at 2000 characters', () => {
    const trimmed = suggestInputSchema.parse({ url: 'https://example.org', note: '  hi  ' });
    expect(trimmed.note).toBe('hi');
    expect(
      suggestInputSchema.safeParse({ url: 'https://example.org', note: 'x'.repeat(2001) }).success,
    ).toBe(false);
  });
});

describe('saveInputSchema', () => {
  it('accepts a UUID and nothing else', () => {
    expect(saveInputSchema.safeParse({ opportunityId: listing }).success).toBe(true);
    expect(saveInputSchema.safeParse({ opportunityId: 'nope' }).success).toBe(false);
    expect(saveInputSchema.safeParse({ opportunityId: listing, saved: true }).success).toBe(false);
  });
});

describe('helpers', () => {
  it('turns empty notes into NULL', () => {
    expect(emptyToNull(undefined)).toBeNull();
    expect(emptyToNull('   ')).toBeNull();
    expect(emptyToNull(' text ')).toBe('text');
  });

  it('reads the saved sort, defaulting to deadline', () => {
    expect(parseSavedSort('saved')).toBe('saved');
    expect(parseSavedSort('deadline')).toBe('deadline');
    expect(parseSavedSort(['saved'])).toBe('deadline');
    expect(parseSavedSort(undefined)).toBe('deadline');
  });
});

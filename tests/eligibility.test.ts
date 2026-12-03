import { describe, expect, it } from 'vitest';

import {
  checkEligibility,
  type EligibilityInput,
  type LanguageRequirement,
} from '@/lib/eligibility/check-eligibility';

const TODAY = '2026-06-15';

const completeProfile = {
  education_level: 'bachelor',
  citizenship: 'UZ',
  date_of_birth: '2002-03-10',
  fields_of_study: ['engineering'],
  gpa: 3.8,
  gpa_scale: 4,
  language_certificates: [{ test: 'ielts', score: 7, expires_on: '2027-01-01' }],
};

function baseOpportunity(overrides: Record<string, unknown> = {}) {
  return {
    education_levels: ['bachelor'],
    nationality_rule: 'open_to_all',
    nationality_countries: [],
    language_requirements: [],
    min_gpa: null,
    gpa_scale: null,
    age_min: null,
    age_max: null,
    fields_of_study: ['engineering'],
    deadline_type: 'fixed',
    deadline_date: '2026-12-01',
    ...overrides,
  };
}

function run(input: Partial<EligibilityInput> = {}) {
  const hasProfile = 'profile' in input;
  return checkEligibility({
    profile: hasProfile ? input.profile : completeProfile,
    opportunity: input.opportunity ?? baseOpportunity(),
    today: TODAY,
  });
}

function statusOf(result: ReturnType<typeof checkEligibility>, key: string) {
  return result.criteria.find((criterion) => criterion.key === key)?.status;
}

describe('overall status', () => {
  it('returns eligible when every criterion passes', () => {
    const result = run();
    expect(result.status).toBe('eligible');
    expect(result.isEligible).toBe(true);
    expect(result.counts).toEqual({ pass: 7, fail: 0, unknown: 0 });
  });

  it('returns likely when something is unknown but nothing fails', () => {
    const result = run({ profile: null });
    expect(result.status).toBe('likely');
    expect(result.isEligible).toBe(false);
  });

  it('returns not_eligible on the first fail', () => {
    const result = run({
      opportunity: baseOpportunity({ education_levels: ['master'] }),
    });
    expect(result.status).toBe('not_eligible');
    expect(statusOf(result, 'education')).toBe('fail');
  });
});

describe('education criterion', () => {
  it('passes when the level matches', () => {
    expect(statusOf(run(), 'education')).toBe('pass');
  });

  it('fails on a mismatch', () => {
    const result = run({ opportunity: baseOpportunity({ education_levels: ['phd'] }) });
    expect(statusOf(result, 'education')).toBe('fail');
  });

  it('is unknown without a profile level', () => {
    const result = run({ profile: { ...completeProfile, education_level: null } });
    expect(statusOf(result, 'education')).toBe('unknown');
  });

  it('passes when the listing accepts any level', () => {
    const result = run({ opportunity: baseOpportunity({ education_levels: [] }) });
    expect(statusOf(result, 'education')).toBe('pass');
  });
});

describe('nationality criterion', () => {
  it('passes for open_to_all', () => {
    expect(statusOf(run(), 'nationality')).toBe('pass');
  });

  it('passes when citizenship is listed', () => {
    const result = run({
      opportunity: baseOpportunity({
        nationality_rule: 'only_listed',
        nationality_countries: ['UZ', 'KZ'],
      }),
    });
    expect(statusOf(result, 'nationality')).toBe('pass');
  });

  it('fails when citizenship is not listed', () => {
    const result = run({
      opportunity: baseOpportunity({
        nationality_rule: 'only_listed',
        nationality_countries: ['DE'],
      }),
    });
    expect(statusOf(result, 'nationality')).toBe('fail');
  });

  it('fails when citizenship is excluded', () => {
    const result = run({
      opportunity: baseOpportunity({
        nationality_rule: 'excluded_listed',
        nationality_countries: ['UZ'],
      }),
    });
    expect(statusOf(result, 'nationality')).toBe('fail');
  });

  it('passes when citizenship is not excluded', () => {
    const result = run({
      opportunity: baseOpportunity({
        nationality_rule: 'excluded_listed',
        nationality_countries: ['DE'],
      }),
    });
    expect(statusOf(result, 'nationality')).toBe('pass');
  });

  it('is unknown without a profile citizenship', () => {
    const result = run({
      profile: { ...completeProfile, citizenship: null } as unknown as typeof completeProfile,
      opportunity: baseOpportunity({
        nationality_rule: 'only_listed',
        nationality_countries: ['UZ'],
      }),
    });
    expect(statusOf(result, 'nationality')).toBe('unknown');
  });
});

describe('language criterion', () => {
  it('passes with no requirements', () => {
    expect(statusOf(run(), 'language')).toBe('pass');
  });

  it('passes with a matching current certificate', () => {
    const requirement: LanguageRequirement = { test: 'ielts', min_score: 6.5 };
    const result = run({
      opportunity: baseOpportunity({ language_requirements: [requirement] }),
    });
    expect(statusOf(result, 'language')).toBe('pass');
  });

  it('fails when the score is below the minimum', () => {
    const requirement: LanguageRequirement = { test: 'ielts', min_score: 7.5 };
    const result = run({
      opportunity: baseOpportunity({ language_requirements: [requirement] }),
    });
    expect(statusOf(result, 'language')).toBe('fail');
  });

  it('is unknown without a certificate for the test', () => {
    const requirement: LanguageRequirement = { test: 'toefl_ibt', min_score: 90 };
    const result = run({
      opportunity: baseOpportunity({ language_requirements: [requirement] }),
    });
    expect(statusOf(result, 'language')).toBe('unknown');
  });

  it('fails when the certificate is expired', () => {
    const requirement: LanguageRequirement = { test: 'ielts', min_score: 6.5 };
    const result = run({
      profile: {
        ...completeProfile,
        language_certificates: [{ test: 'ielts', score: 7, expires_on: '2026-01-01' }],
      },
      opportunity: baseOpportunity({ language_requirements: [requirement] }),
    });
    expect(statusOf(result, 'language')).toBe('fail');
  });

  it('passes everyone for the "no test needed" requirement', () => {
    const result = run({
      profile: null,
      opportunity: baseOpportunity({ language_requirements: [{ test: 'none' }] }),
    });
    expect(statusOf(result, 'language')).toBe('pass');
  });
});

describe('GPA criterion', () => {
  it('passes with no requirement', () => {
    expect(statusOf(run(), 'gpa')).toBe('pass');
  });

  it('passes when the converted GPA meets the minimum', () => {
    const result = run({
      opportunity: baseOpportunity({ min_gpa: 3.5, gpa_scale: 4 }),
    });
    expect(statusOf(result, 'gpa')).toBe('pass');
  });

  it('converts from a 5-point scale to a 4-point requirement', () => {
    // 4.2 on a 5 scale = 3.36 on a 4 scale, above 3.0.
    const result = run({
      profile: { ...completeProfile, gpa: 4.2, gpa_scale: 5 },
      opportunity: baseOpportunity({ min_gpa: 3.0, gpa_scale: 4 }),
    });
    expect(statusOf(result, 'gpa')).toBe('pass');
  });

  it('converts from a 100-point scale to a 4-point requirement', () => {
    // 85/100 = 3.4/4, above 3.2.
    const result = run({
      profile: { ...completeProfile, gpa: 85, gpa_scale: 100 },
      opportunity: baseOpportunity({ min_gpa: 3.2, gpa_scale: 4 }),
    });
    expect(statusOf(result, 'gpa')).toBe('pass');
  });

  it('fails when the converted GPA is below the minimum', () => {
    const result = run({
      profile: { ...completeProfile, gpa: 2.8, gpa_scale: 4 },
      opportunity: baseOpportunity({ min_gpa: 3.5, gpa_scale: 4 }),
    });
    expect(statusOf(result, 'gpa')).toBe('fail');
  });

  it('is unknown without a profile GPA', () => {
    const result = run({
      profile: { ...completeProfile, gpa: null, gpa_scale: null },
      opportunity: baseOpportunity({ min_gpa: 3.5, gpa_scale: 4 }),
    });
    expect(statusOf(result, 'gpa')).toBe('unknown');
  });
});

describe('age criterion', () => {
  it('passes with no age range', () => {
    expect(statusOf(run(), 'age')).toBe('pass');
  });

  it('passes inside the range', () => {
    const result = run({
      opportunity: baseOpportunity({ age_min: 18, age_max: 30 }),
    });
    expect(statusOf(result, 'age')).toBe('pass');
  });

  it('fails when too young', () => {
    const result = run({
      profile: { ...completeProfile, date_of_birth: '2015-01-01' },
      opportunity: baseOpportunity({ age_min: 18, age_max: 30 }),
    });
    expect(statusOf(result, 'age')).toBe('fail');
  });

  it('fails when too old', () => {
    const result = run({
      profile: { ...completeProfile, date_of_birth: '1990-01-01' },
      opportunity: baseOpportunity({ age_min: 18, age_max: 25 }),
    });
    expect(statusOf(result, 'age')).toBe('fail');
  });

  it('is unknown without a date of birth', () => {
    const result = run({
      profile: { ...completeProfile, date_of_birth: null },
      opportunity: baseOpportunity({ age_min: 18, age_max: 30 }),
    });
    expect(statusOf(result, 'age')).toBe('unknown');
  });

  it('uses the deadline date for a fixed-deadline listing', () => {
    // Born 2002-03-10: 23 on 2026-01-15 (birthday is 2026-03-10), so an
    // age_min of 24 fails against the earlier deadline.
    const result = run({
      opportunity: baseOpportunity({
        age_min: 24,
        age_max: 30,
        deadline_type: 'fixed',
        deadline_date: '2026-01-15',
      }),
    });
    expect(statusOf(result, 'age')).toBe('fail');
  });
});

describe('field criterion', () => {
  it('passes when fields overlap', () => {
    expect(statusOf(run(), 'field')).toBe('pass');
  });

  it('fails when fields do not overlap', () => {
    const result = run({
      opportunity: baseOpportunity({ fields_of_study: ['finance'] }),
    });
    expect(statusOf(result, 'field')).toBe('fail');
  });

  it('passes for any_field', () => {
    const result = run({
      opportunity: baseOpportunity({ fields_of_study: ['any_field'] }),
    });
    expect(statusOf(result, 'field')).toBe('pass');
  });

  it('passes when the listing accepts any field', () => {
    const result = run({
      opportunity: baseOpportunity({ fields_of_study: [] }),
    });
    expect(statusOf(result, 'field')).toBe('pass');
  });

  it('is unknown without profile fields', () => {
    const result = run({
      profile: { ...completeProfile, fields_of_study: [] },
    });
    expect(statusOf(result, 'field')).toBe('unknown');
  });
});

describe('deadline criterion', () => {
  it('passes for an open fixed deadline', () => {
    expect(statusOf(run(), 'deadline')).toBe('pass');
  });

  it('fails for a passed deadline', () => {
    const result = run({
      opportunity: baseOpportunity({ deadline_date: '2026-01-01' }),
    });
    expect(statusOf(result, 'deadline')).toBe('fail');
  });

  it('passes for rolling and unknown deadlines', () => {
    for (const deadline_type of ['rolling', 'unknown', 'yearly_recurring']) {
      const result = run({ opportunity: baseOpportunity({ deadline_type }) });
      expect(statusOf(result, 'deadline')).toBe('pass');
    }
  });

  it('passes when the deadline is today (inclusive)', () => {
    const result = run({ opportunity: baseOpportunity({ deadline_date: TODAY }) });
    expect(statusOf(result, 'deadline')).toBe('pass');
  });
});

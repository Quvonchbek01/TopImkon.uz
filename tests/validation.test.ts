import { describe, expect, it } from 'vitest';

import { opportunityInputSchema } from '@/lib/validation/opportunity';
import { profileInputSchema } from '@/lib/validation/profile';
import {
  DEADLINE_TYPES,
  EDUCATION_LEVELS,
  FIELDS_OF_STUDY,
  FUNDING_TYPES,
  LANGUAGE_TESTS,
  NATIONALITY_RULES,
  OPPORTUNITY_TYPES,
  REGIONS,
  REQUIRED_DOCUMENTS,
  languageRequirementSchema,
} from '@/lib/validation/taxonomy';

const opportunity = {
  slug: 'demo-test-listing',
  organization_name: 'Demo Test Organization',
  type: 'internship',
  country: 'UZ',
  funding_type: 'fully_funded',
  deadline_type: 'fixed',
  deadline_date: '2027-01-31',
  application_url: 'https://example.org/apply',
  source_url: 'https://example.org/source',
  translations: [{ locale: 'en', title: 'Demo test listing' }],
};

describe('taxonomy sizes', () => {
  it('match PROJECT_SPEC.md section 4', () => {
    expect(OPPORTUNITY_TYPES).toHaveLength(14);
    expect(EDUCATION_LEVELS).toHaveLength(5);
    expect(FIELDS_OF_STUDY).toHaveLength(18);
    expect(FUNDING_TYPES).toHaveLength(5);
    expect(REGIONS).toHaveLength(10);
    expect(NATIONALITY_RULES).toHaveLength(3);
    expect(DEADLINE_TYPES).toHaveLength(4);
    expect(REQUIRED_DOCUMENTS).toHaveLength(9);
    expect(LANGUAGE_TESTS).toHaveLength(10);
  });
});

describe('language requirements', () => {
  it('accepts a scored test and rejects a scored test without a score', () => {
    expect(languageRequirementSchema.safeParse({ test: 'ielts', min_score: 6.5 }).success).toBe(
      true,
    );
    expect(languageRequirementSchema.safeParse({ test: 'ielts' }).success).toBe(false);
  });

  it('accepts `none` only on its own and limits CEFR to 1..6', () => {
    expect(languageRequirementSchema.safeParse({ test: 'none' }).success).toBe(true);
    expect(languageRequirementSchema.safeParse({ test: 'none', min_score: 4 }).success).toBe(false);
    expect(languageRequirementSchema.safeParse({ test: 'cefr', min_score: 6 }).success).toBe(true);
    expect(languageRequirementSchema.safeParse({ test: 'cefr', min_score: 7 }).success).toBe(false);
  });
});

describe('opportunityInputSchema', () => {
  it('accepts the minimal valid listing', () => {
    expect(opportunityInputSchema.safeParse(opportunity).success).toBe(true);
  });

  it('requires at least one translation', () => {
    expect(opportunityInputSchema.safeParse({ ...opportunity, translations: [] }).success).toBe(
      false,
    );
  });

  it('requires a date for a fixed deadline and forbids it otherwise', () => {
    expect(opportunityInputSchema.safeParse({ ...opportunity, deadline_date: null }).success).toBe(
      false,
    );
    expect(
      opportunityInputSchema.safeParse({
        ...opportunity,
        deadline_type: 'rolling',
        deadline_date: '2027-01-31',
      }).success,
    ).toBe(false);
  });

  it('enforces nationality, remote and GPA consistency', () => {
    expect(
      opportunityInputSchema.safeParse({
        ...opportunity,
        nationality_rule: 'only_listed',
        nationality_countries: [],
      }).success,
    ).toBe(false);

    expect(
      opportunityInputSchema.safeParse({ ...opportunity, is_remote: true, is_hybrid: true })
        .success,
    ).toBe(false);

    expect(
      opportunityInputSchema.safeParse({ ...opportunity, min_gpa: 3.5, gpa_scale: null }).success,
    ).toBe(false);
  });

  it('does not allow `any_field` with another field', () => {
    expect(
      opportunityInputSchema.safeParse({
        ...opportunity,
        fields_of_study: ['any_field', 'engineering'],
      }).success,
    ).toBe(false);
  });

  it('requires last_verified_at when the listing is verified', () => {
    expect(opportunityInputSchema.safeParse({ ...opportunity, is_verified: true }).success).toBe(
      false,
    );
  });

  it('rejects duplicate translation locales and non-http URLs', () => {
    expect(
      opportunityInputSchema.safeParse({
        ...opportunity,
        translations: [
          { locale: 'en', title: 'One' },
          { locale: 'en', title: 'Two' },
        ],
      }).success,
    ).toBe(false);

    expect(
      opportunityInputSchema.safeParse({ ...opportunity, application_url: 'javascript:alert(1)' })
        .success,
    ).toBe(false);
  });
});

describe('profileInputSchema', () => {
  it('accepts an empty profile (all fields optional)', () => {
    expect(profileInputSchema.safeParse({}).success).toBe(true);
  });

  it('enforces the GPA pair and scale', () => {
    expect(profileInputSchema.safeParse({ gpa: 3.5, gpa_scale: 4 }).success).toBe(true);
    expect(profileInputSchema.safeParse({ gpa: 3.5 }).success).toBe(false);
    expect(profileInputSchema.safeParse({ gpa: 5, gpa_scale: 4 }).success).toBe(false);
  });

  it('rejects a future date of birth and an invalid country', () => {
    expect(profileInputSchema.safeParse({ date_of_birth: '2999-01-01' }).success).toBe(false);
    expect(profileInputSchema.safeParse({ citizenship: 'UZB' }).success).toBe(false);
  });

  it('treats `none` as a preference, not a certificate', () => {
    expect(
      profileInputSchema.safeParse({ language_certificates: [{ test: 'none' }] }).success,
    ).toBe(true);
    expect(
      profileInputSchema.safeParse({ language_certificates: [{ test: 'none', score: 6 }] }).success,
    ).toBe(false);
  });
});

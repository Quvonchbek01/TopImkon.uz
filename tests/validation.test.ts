import { describe, expect, it } from 'vitest';

import {
  criterionKnowledge,
  deadlineFieldsSchema,
  EDUCATION_LEVELS,
  eligibilityKnowledgeSchema,
  FIELDS_OF_STUDY,
  fieldsOfStudySchema,
  FUNDING_TYPES,
  isUzbekistanEligible,
  LANGUAGE_TESTS,
  languageCertificateSchema,
  languageCertificatesSchema,
  languageRequirementSchema,
  languageRequirementsSchema,
  NATIONALITY_RULES,
  REGIONS,
  REQUIRED_DOCUMENTS,
} from '@/lib/validation/taxonomy';
import { OPPORTUNITY_TYPES } from '@/lib/opportunity/types';

describe('taxonomy sizes', () => {
  it('matches PROJECT_SPEC.md section 4', () => {
    expect(OPPORTUNITY_TYPES).toHaveLength(14);
    expect(EDUCATION_LEVELS).toHaveLength(5);
    expect(FIELDS_OF_STUDY).toHaveLength(18);
    expect(FUNDING_TYPES).toHaveLength(5);
    expect(REGIONS).toHaveLength(10);
    expect(REQUIRED_DOCUMENTS).toHaveLength(9);
    expect(LANGUAGE_TESTS).toHaveLength(10);
    expect(NATIONALITY_RULES).toHaveLength(4);
  });
});

describe('languageRequirementSchema', () => {
  it('accepts a scored test', () => {
    expect(languageRequirementSchema.safeParse({ test: 'ielts', min_score: 6.5 }).success).toBe(true);
  });

  it('accepts `none` only without a score', () => {
    expect(languageRequirementSchema.safeParse({ test: 'none' }).success).toBe(true);
    expect(languageRequirementSchema.safeParse({ test: 'none', min_score: 5 }).success).toBe(false);
  });

  it('requires a score for every scored test', () => {
    expect(languageRequirementSchema.safeParse({ test: 'toefl_ibt' }).success).toBe(false);
  });

  it('limits CEFR to A1..C2 stored as 1..6', () => {
    expect(languageRequirementSchema.safeParse({ test: 'cefr', min_score: 1 }).success).toBe(true);
    expect(languageRequirementSchema.safeParse({ test: 'cefr', min_score: 6 }).success).toBe(true);
    expect(languageRequirementSchema.safeParse({ test: 'cefr', min_score: 7 }).success).toBe(false);
  });

  it('rejects unknown keys', () => {
    expect(
      languageRequirementSchema.safeParse({ test: 'ielts', min_score: 6, note: 'x' }).success,
    ).toBe(false);
  });
});

describe('languageRequirementsSchema', () => {
  it('accepts all and any lists', () => {
    expect(
      languageRequirementsSchema.safeParse([
        { test: 'ielts', min_score: 6 },
        { test: 'toefl_ibt', min_score: 80 },
      ]).success,
    ).toBe(true);
  });

  it('does not allow `none` together with scored tests', () => {
    expect(
      languageRequirementsSchema.safeParse([{ test: 'none' }, { test: 'ielts', min_score: 6 }])
        .success,
    ).toBe(false);
  });

  it('accepts an empty list (no requirement recorded)', () => {
    expect(languageRequirementsSchema.safeParse([]).success).toBe(true);
  });
});

describe('language certificates', () => {
  it('accepts a score and an optional ISO expiry', () => {
    expect(
      languageCertificateSchema.safeParse({ test: 'ielts', score: 7, expires_on: '2027-01-31' })
        .success,
    ).toBe(true);
    expect(languageCertificateSchema.safeParse({ test: 'ielts', score: 7 }).success).toBe(true);
  });

  it('rejects a malformed expiry date', () => {
    expect(
      languageCertificateSchema.safeParse({ test: 'ielts', score: 7, expires_on: '31.01.2027' })
        .success,
    ).toBe(false);
  });

  it('treats `none` as a preference, not a certificate', () => {
    expect(languageCertificateSchema.safeParse({ test: 'none' }).success).toBe(true);
    expect(languageCertificateSchema.safeParse({ test: 'none', score: 6 }).success).toBe(false);
    expect(languageCertificatesSchema.safeParse([]).success).toBe(true);
  });
});

describe('eligibilityKnowledgeSchema', () => {
  it('accepts known and unknown criteria', () => {
    expect(
      eligibilityKnowledgeSchema.safeParse({ education: 'known', gpa: 'unknown' }).success,
    ).toBe(true);
  });

  it('rejects unknown criteria and values', () => {
    expect(eligibilityKnowledgeSchema.safeParse({ degree: 'known' }).success).toBe(false);
    expect(eligibilityKnowledgeSchema.safeParse({ education: 'maybe' }).success).toBe(false);
  });

  it('treats a missing key as unverified, never as no restriction', () => {
    expect(criterionKnowledge({}, 'education')).toBe('unknown');
    expect(criterionKnowledge({ education: 'known' }, 'education')).toBe('known');
    expect(criterionKnowledge({ education: 'unknown' }, 'education')).toBe('unknown');
  });
});

describe('fieldsOfStudySchema', () => {
  it('allows `any_field` only on its own', () => {
    expect(fieldsOfStudySchema.safeParse(['any_field']).success).toBe(true);
    expect(fieldsOfStudySchema.safeParse(['any_field', 'engineering']).success).toBe(false);
  });
});

describe('deadlineFieldsSchema', () => {
  const base = { deadline_month: null, deadline_date: null };

  it('requires a date for a fixed deadline', () => {
    expect(
      deadlineFieldsSchema.safeParse({ ...base, deadline_type: 'fixed', deadline_date: '2027-03-01' })
        .success,
    ).toBe(true);
    expect(deadlineFieldsSchema.safeParse({ ...base, deadline_type: 'fixed' }).success).toBe(false);
  });

  it('forbids a date on rolling, yearly and unknown deadlines', () => {
    expect(
      deadlineFieldsSchema.safeParse({ ...base, deadline_type: 'rolling', deadline_date: '2027-03-01' })
        .success,
    ).toBe(false);
  });

  it('allows an informational month only for yearly recurring listings', () => {
    expect(
      deadlineFieldsSchema.safeParse({ ...base, deadline_type: 'yearly_recurring', deadline_month: 3 })
        .success,
    ).toBe(true);
    expect(
      deadlineFieldsSchema.safeParse({ ...base, deadline_type: 'rolling', deadline_month: 3 }).success,
    ).toBe(false);
  });
});

describe('isUzbekistanEligible', () => {
  it('follows the nationality rule', () => {
    expect(isUzbekistanEligible('open_to_all', [])).toBe(true);
    expect(isUzbekistanEligible('only_listed', ['UZ'])).toBe(true);
    expect(isUzbekistanEligible('only_listed', ['DE'])).toBe(false);
    expect(isUzbekistanEligible('excluded_listed', ['UZ'])).toBe(false);
    expect(isUzbekistanEligible('excluded_listed', ['DE'])).toBe(true);
  });

  it('never guesses when the rule is unknown', () => {
    expect(isUzbekistanEligible('unknown', [])).toBe(false);
    expect(isUzbekistanEligible('unknown', ['UZ'])).toBe(false);
  });
});

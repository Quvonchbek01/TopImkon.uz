import { z } from 'zod';

import { OPPORTUNITY_TYPES } from '@/lib/opportunity/types';

/**
 * Shared taxonomy and JSONB shape validation (PROJECT_SPEC.md section 4,
 * ARCHITECTURE.md section 5.1). Import these in server actions, route handlers
 * and admin forms so the browser and the database agree on the same rules.
 */

export const localeSchema = z.enum(['uz', 'ru', 'en']);

export const opportunityTypeSchema = z.enum(OPPORTUNITY_TYPES);

export const EDUCATION_LEVELS = [
  'high_school',
  'bachelor',
  'master',
  'phd',
  'graduate_early_career',
] as const;
export const educationLevelSchema = z.enum(EDUCATION_LEVELS);

export const FIELDS_OF_STUDY = [
  'computer_science_it',
  'engineering',
  'business_economics',
  'finance',
  'law',
  'medicine_health',
  'natural_sciences',
  'math_statistics',
  'social_sciences',
  'humanities_languages',
  'arts_design',
  'education',
  'agriculture_environment',
  'architecture_urban',
  'journalism_media',
  'public_policy_ir',
  'energy_climate',
  'any_field',
] as const;
export const fieldOfStudySchema = z.enum(FIELDS_OF_STUDY);

export const FUNDING_TYPES = [
  'fully_funded',
  'partially_funded',
  'stipend_paid',
  'unfunded',
  'unknown',
] as const;
export const fundingTypeSchema = z.enum(FUNDING_TYPES);

export const REGIONS = [
  'europe',
  'north_america',
  'east_asia',
  'south_east_asia',
  'central_asia',
  'middle_east',
  'africa',
  'oceania',
  'latin_america',
  'online',
] as const;
export const regionSchema = z.enum(REGIONS);

export const DEADLINE_TYPES = ['fixed', 'rolling', 'yearly_recurring', 'unknown'] as const;
export const deadlineTypeSchema = z.enum(DEADLINE_TYPES);

export const NATIONALITY_RULES = [
  'open_to_all',
  'only_listed',
  'excluded_listed',
  'unknown',
] as const;
export const nationalityRuleSchema = z.enum(NATIONALITY_RULES);

export const REQUIRED_DOCUMENTS = [
  'cv',
  'motivation_letter',
  'recommendation_letters',
  'transcript',
  'passport',
  'language_certificate',
  'portfolio',
  'research_proposal',
  'other',
] as const;
export const requiredDocumentSchema = z.enum(REQUIRED_DOCUMENTS);

export const LANGUAGE_TESTS = [
  'ielts',
  'toefl_ibt',
  'duolingo',
  'cefr',
  'testdaf',
  'topik',
  'jlpt',
  'hsk',
  'torfl',
  'none',
] as const;
export const languageTestSchema = z.enum(LANGUAGE_TESTS);

/** CEFR is stored as a number: A1 = 1 ... C2 = 6 (PROJECT_SPEC.md section 4.5). */
export const CEFR_MIN = 1;
export const CEFR_MAX = 6;

export const languageRequirementModeSchema = z.enum(['all', 'any']);

export const isoCountrySchema = z.string().regex(/^[A-Z]{2}$/, 'Expected an ISO 3166-1 alpha-2 code');

/** A scored requirement must name its test and score; `none` must stand alone. */
export const languageRequirementSchema = z
  .object({
    test: languageTestSchema,
    min_score: z.number().nonnegative().optional(),
  })
  .strict()
  .superRefine((value, context) => {
    if (value.test === 'none') {
      if (value.min_score !== undefined) {
        context.addIssue({
          code: 'custom',
          message: '`none` cannot be combined with a score',
          path: ['min_score'],
        });
      }
      return;
    }

    if (value.min_score === undefined) {
      context.addIssue({
        code: 'custom',
        message: 'A scored test needs min_score',
        path: ['min_score'],
      });
      return;
    }

    if (value.test === 'cefr' && (value.min_score < CEFR_MIN || value.min_score > CEFR_MAX)) {
      context.addIssue({
        code: 'custom',
        message: `CEFR scores run from ${CEFR_MIN} (A1) to ${CEFR_MAX} (C2)`,
        path: ['min_score'],
      });
    }
  });

export const languageRequirementsSchema = z
  .array(languageRequirementSchema)
  .superRefine((value, context) => {
    if (value.some((item) => item.test === 'none') && value.length !== 1) {
      context.addIssue({
        code: 'custom',
        message: '`none` cannot be combined with scored tests',
      });
    }
  });

/** A user's certificate. `none` is a preference marker, not a certificate. */
export const languageCertificateSchema = z
  .object({
    test: languageTestSchema,
    score: z.number().nonnegative().optional(),
    expires_on: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected an ISO date (YYYY-MM-DD)')
      .optional(),
  })
  .strict()
  .superRefine((value, context) => {
    if (value.test === 'none') {
      if (value.score !== undefined || value.expires_on !== undefined) {
        context.addIssue({
          code: 'custom',
          message: '`none` cannot carry a score or an expiry date',
        });
      }
      return;
    }

    if (value.score === undefined) {
      context.addIssue({ code: 'custom', message: 'A certificate needs a score', path: ['score'] });
      return;
    }

    if (value.test === 'cefr' && (value.score < CEFR_MIN || value.score > CEFR_MAX)) {
      context.addIssue({
        code: 'custom',
        message: `CEFR scores run from ${CEFR_MIN} (A1) to ${CEFR_MAX} (C2)`,
        path: ['score'],
      });
    }
  });

export const languageCertificatesSchema = z.array(languageCertificateSchema);

export const ELIGIBILITY_CRITERIA = [
  'education',
  'nationality',
  'language',
  'gpa',
  'age',
  'field_of_study',
] as const;

export const criterionKnowledgeSchema = z.enum(['known', 'unknown']);

/**
 * Per-criterion knowledge. A missing key means "unverified", which is not the
 * same as a confirmed absence of a restriction (PROJECT_SPEC.md section 5).
 */
export const eligibilityKnowledgeSchema = z
  .object({
    education: criterionKnowledgeSchema.optional(),
    nationality: criterionKnowledgeSchema.optional(),
    language: criterionKnowledgeSchema.optional(),
    gpa: criterionKnowledgeSchema.optional(),
    age: criterionKnowledgeSchema.optional(),
    field_of_study: criterionKnowledgeSchema.optional(),
  })
  .strict();

export type EligibilityKnowledge = z.infer<typeof eligibilityKnowledgeSchema>;
export type EligibilityCriterion = (typeof ELIGIBILITY_CRITERIA)[number];

export function criterionKnowledge(
  knowledge: EligibilityKnowledge,
  criterion: EligibilityCriterion,
): 'known' | 'unknown' {
  return knowledge[criterion] === 'known' ? 'known' : 'unknown';
}

/** `any_field` is an exclusive choice, never combined with a specific field. */
export const fieldsOfStudySchema = z
  .array(fieldOfStudySchema)
  .superRefine((value, context) => {
    if (value.includes('any_field') && value.length !== 1) {
      context.addIssue({ code: 'custom', message: '`any_field` cannot be combined with other fields' });
    }
  });

/** Cross-field deadline rules from PROJECT_SPEC.md section 4.7. */
export const deadlineFieldsSchema = z
  .object({
    deadline_type: deadlineTypeSchema,
    deadline_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
    deadline_month: z.number().int().min(1).max(12).nullable(),
  })
  .superRefine((value, context) => {
    if (value.deadline_type === 'fixed') {
      if (value.deadline_date === null) {
        context.addIssue({ code: 'custom', message: 'A fixed deadline needs a date', path: ['deadline_date'] });
      }
      if (value.deadline_month !== null) {
        context.addIssue({ code: 'custom', message: 'A fixed deadline has no month field', path: ['deadline_month'] });
      }
      return;
    }

    if (value.deadline_date !== null) {
      context.addIssue({
        code: 'custom',
        message: 'Only a fixed deadline may have a date',
        path: ['deadline_date'],
      });
    }

    if (value.deadline_type !== 'yearly_recurring' && value.deadline_month !== null) {
      context.addIssue({
        code: 'custom',
        message: 'Only a yearly recurring deadline may have a month',
        path: ['deadline_month'],
      });
    }
  });

/** Derived, never stored: true only for a confirmed Uzbekistan-eligible listing. */
export function isUzbekistanEligible(rule: string, countries: readonly string[]): boolean {
  switch (rule) {
    case 'open_to_all':
      return true;
    case 'only_listed':
      return countries.includes('UZ');
    case 'excluded_listed':
      return !countries.includes('UZ');
    default:
      return false;
  }
}

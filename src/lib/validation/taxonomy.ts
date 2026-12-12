import { z } from 'zod';

import { OPPORTUNITY_TYPES } from '@/lib/opportunity/types';

/**
 * Shared taxonomy constants and primitives (PROJECT_SPEC.md section 4).
 * Import these in server actions, route handlers and admin forms so the client
 * and the database agree on the same values.
 */

export const opportunityTypeSchema = z.enum(OPPORTUNITY_TYPES);
export { OPPORTUNITY_TYPES };
export type OpportunityType = (typeof OPPORTUNITY_TYPES)[number];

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

export const fieldsOfStudySchema = z.array(fieldOfStudySchema).superRefine((value, context) => {
  if (value.includes('any_field') && value.length !== 1) {
    context.addIssue({
      code: 'custom',
      message: '`any_field` cannot be combined with other fields',
    });
  }
});

export const FUNDING_TYPES = [
  'fully_funded',
  'partially_funded',
  'stipend_paid',
  'unfunded',
  'unknown',
] as const;
export const fundingTypeSchema = z.enum(FUNDING_TYPES);

/** Application fee filter options. */
export const APPLICATION_FEE_FILTERS = ['no_fee', 'has_fee'] as const;
export const applicationFeeFilterSchema = z.enum(APPLICATION_FEE_FILTERS);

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

export const NATIONALITY_RULES = ['open_to_all', 'only_listed', 'excluded_listed'] as const;
export const nationalityRuleSchema = z.enum(NATIONALITY_RULES);

export const DEADLINE_TYPES = ['fixed', 'rolling', 'yearly_recurring', 'unknown'] as const;
export const deadlineTypeSchema = z.enum(DEADLINE_TYPES);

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

export const localeSchema = z.enum(['uz', 'uz-Cyrl', 'ru', 'en']);
export const themeSchema = z.enum(['light', 'dark', 'system']);

export const isoCountrySchema = z
  .string()
  .regex(/^[A-Z]{2}$/, 'Expected an ISO 3166-1 alpha-2 code');

export const httpUrlSchema = z
  .string()
  .trim()
  .regex(/^https?:\/\/[^ ]+$/, 'Expected an http(s) URL');

// ISO dates are checked for real calendar validity (rejects 2027-13-45).
export const isoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected YYYY-MM-DD')
  .refine((value) => {
    const parsed = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
  }, 'Expected a real calendar date');

/** CEFR levels are stored as numbers: A1 = 1 ... C2 = 6. */
export const CEFR_MIN = 1;
export const CEFR_MAX = 6;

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

/** A user's certificate; `none` is a preference marker, not a certificate. */
export const languageCertificateSchema = z
  .object({
    test: languageTestSchema,
    score: z.number().nonnegative().optional(),
    expires_on: isoDateSchema.optional(),
  })
  .strict()
  .superRefine((value, context) => {
    if (value.test === 'none') {
      if (value.score !== undefined || value.expires_on !== undefined) {
        context.addIssue({ code: 'custom', message: '`none` cannot carry a score or expiry date' });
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

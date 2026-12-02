import { z } from 'zod';

import {
  deadlineTypeSchema,
  educationLevelSchema,
  fieldsOfStudySchema,
  fundingTypeSchema,
  httpUrlSchema,
  isoCountrySchema,
  isoDateSchema,
  languageRequirementSchema,
  localeSchema,
  nationalityRuleSchema,
  opportunityTypeSchema,
  regionSchema,
  requiredDocumentSchema,
} from './taxonomy';

/** One locale of a listing. At least one locale is required per listing. */
export const opportunityTranslationSchema = z
  .object({
    locale: localeSchema,
    title: z.string().trim().min(1).max(200),
    short_summary: z.string().trim().max(400).nullish(),
    description_md: z.string().max(20000).nullish(),
    benefits: z.string().max(4000).nullish(),
    how_to_apply: z.string().max(4000).nullish(),
  })
  .strict();

const gpaScaleSchema = z.union([z.literal(4), z.literal(5), z.literal(100)]);

/**
 * The canonical shape of a listing as accepted by admin forms and CSV import.
 * Database constraints repeat the important checks; this schema gives readable
 * errors before a query is sent.
 */
export const opportunityInputSchema = z
  .object({
    slug: z
      .string()
      .trim()
      .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use lowercase words and hyphens'),
    organization_name: z.string().trim().min(1).max(160),
    type: opportunityTypeSchema,
    country: isoCountrySchema.nullish(),
    region: regionSchema.nullish(),
    city: z.string().trim().min(1).max(120).nullish(),
    is_remote: z.boolean().default(false),
    is_hybrid: z.boolean().default(false),
    funding_type: fundingTypeSchema.default('unknown'),
    funding_details: z.string().max(4000).nullish(),
    stipend_amount: z.number().nonnegative().nullish(),
    currency: z
      .string()
      .regex(/^[A-Z]{3}$/)
      .nullish(),
    deadline_type: deadlineTypeSchema.default('unknown'),
    deadline_date: isoDateSchema.nullish(),
    typical_month: z.number().int().min(1).max(12).nullish(),
    start_date: isoDateSchema.nullish(),
    duration_months: z.number().int().positive().max(120).nullish(),
    education_levels: z.array(educationLevelSchema).default([]),
    fields_of_study: fieldsOfStudySchema.default([]),
    nationality_rule: nationalityRuleSchema.default('open_to_all'),
    nationality_countries: z.array(isoCountrySchema).default([]),
    min_gpa: z.number().nonnegative().nullish(),
    gpa_scale: gpaScaleSchema.nullish(),
    age_min: z.number().int().nonnegative().nullish(),
    age_max: z.number().int().nonnegative().nullish(),
    language_requirements: z.array(languageRequirementSchema).default([]),
    required_documents: z.array(requiredDocumentSchema).default([]),
    application_url: httpUrlSchema,
    source_url: httpUrlSchema,
    is_verified: z.boolean().default(false),
    last_verified_at: z.string().datetime().nullish(),
    is_featured: z.boolean().default(false),
    is_demo: z.boolean().default(false),
    status: z.enum(['draft', 'published', 'reported_hold', 'archived']).default('draft'),
    translations: z.array(opportunityTranslationSchema).min(1, 'Add at least one translation'),
  })
  .strict()
  .superRefine((value, context) => {
    if (value.deadline_type === 'fixed') {
      if (!value.deadline_date) {
        context.addIssue({
          code: 'custom',
          message: 'A fixed deadline needs deadline_date',
          path: ['deadline_date'],
        });
      }
      if (value.typical_month != null) {
        context.addIssue({
          code: 'custom',
          message: 'typical_month is only for yearly recurring listings',
          path: ['typical_month'],
        });
      }
    } else {
      if (value.deadline_date) {
        context.addIssue({
          code: 'custom',
          message: 'Only a fixed deadline may have a date',
          path: ['deadline_date'],
        });
      }
      if (value.deadline_type !== 'yearly_recurring' && value.typical_month != null) {
        context.addIssue({
          code: 'custom',
          message: 'typical_month is only for yearly recurring listings',
          path: ['typical_month'],
        });
      }
    }

    if (value.is_remote && value.is_hybrid) {
      context.addIssue({ code: 'custom', message: 'A listing cannot be remote and hybrid' });
    }
    if (!value.is_remote && !value.country) {
      context.addIssue({
        code: 'custom',
        message: 'An onsite or hybrid listing needs a country',
        path: ['country'],
      });
    }

    if (value.nationality_rule !== 'open_to_all' && value.nationality_countries.length === 0) {
      context.addIssue({
        code: 'custom',
        message: 'This nationality rule needs at least one country',
        path: ['nationality_countries'],
      });
    }

    if ((value.min_gpa == null) !== (value.gpa_scale == null)) {
      context.addIssue({
        code: 'custom',
        message: 'Provide both min_gpa and gpa_scale, or neither',
        path: ['gpa_scale'],
      });
    }

    if (value.min_gpa != null && value.gpa_scale != null && value.min_gpa > value.gpa_scale) {
      context.addIssue({
        code: 'custom',
        message: 'min_gpa is above the scale',
        path: ['min_gpa'],
      });
    }

    if (value.age_min != null && value.age_max != null && value.age_min > value.age_max) {
      context.addIssue({ code: 'custom', message: 'age_min is above age_max', path: ['age_min'] });
    }

    if ((value.stipend_amount == null) !== (value.currency == null)) {
      context.addIssue({
        code: 'custom',
        message: 'Provide both stipend_amount and currency, or neither',
        path: ['currency'],
      });
    }

    if (value.is_verified && !value.last_verified_at) {
      context.addIssue({
        code: 'custom',
        message: 'A verified listing needs last_verified_at',
        path: ['last_verified_at'],
      });
    }

    const locales = value.translations.map((translation) => translation.locale);
    if (new Set(locales).size !== locales.length) {
      context.addIssue({
        code: 'custom',
        message: 'Each locale may appear only once',
        path: ['translations'],
      });
    }
  });

export type OpportunityInput = z.infer<typeof opportunityInputSchema>;

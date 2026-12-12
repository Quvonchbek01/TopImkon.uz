import { z } from 'zod';

import {
  deadlineTypeSchema,
  educationLevelSchema,
  fieldsOfStudySchema,
  fundingTypeSchema,
  httpUrlSchema,
  isoCountrySchema,
  isoDateSchema,
  localeSchema,
  nationalityRuleSchema,
  opportunityTypeSchema,
  regionSchema,
  requiredDocumentSchema,
} from './taxonomy';

/**
 * Admin listing forms (PROJECT_SPEC.md section 11, Stage 9). These read from
 * `FormData` instead of JSON, so the server action can reuse them. Every
 * field is optional at parse time except the ones the database requires; the
 * `superRefine` at the bottom reports the same rules as `opportunityInputSchema`.
 */

const STATUSES = ['draft', 'published', 'archived'] as const;

function text(form: FormData, key: string): string {
  const value = form.get(key);
  return typeof value === 'string' ? value.trim() : '';
}

function optionalText(form: FormData, key: string): string | null {
  const value = text(form, key);
  return value.length > 0 ? value : null;
}

function checkbox(form: FormData, key: string): boolean {
  return form.get(key) === 'on' || form.get(key) === 'true';
}

function number(form: FormData, key: string): number | null {
  const value = text(form, key);
  if (!value) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function list(form: FormData, key: string): string[] {
  return form
    .getAll(key)
    .filter((value): value is string => typeof value === 'string')
    .map((value) => value.trim())
    .filter(Boolean);
}

const baseFields = {
  slug: z
    .string()
    .trim()
    .min(1)
    .max(120)
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'slug'),
  organization_name: z.string().trim().min(1).max(160),
  type: opportunityTypeSchema,
  country: isoCountrySchema.nullable(),
  region: regionSchema.nullable(),
  city: z.string().trim().max(120).nullable(),
  is_remote: z.boolean(),
  is_hybrid: z.boolean(),
  funding_type: fundingTypeSchema,
  funding_details: z.string().max(4000).nullable(),
  stipend_amount: z.number().nonnegative().nullable(),
  currency: z
    .string()
    .regex(/^[A-Z]{3}$/)
    .nullable(),
  deadline_type: deadlineTypeSchema,
  deadline_date: isoDateSchema.nullable(),
  typical_month: z.number().int().min(1).max(12).nullable(),
  start_date: isoDateSchema.nullable(),
  duration_months: z.number().int().min(1).max(120).nullable(),
  education_levels: z.array(educationLevelSchema),
  fields_of_study: fieldsOfStudySchema,
  nationality_rule: nationalityRuleSchema,
  nationality_countries: z.array(isoCountrySchema),
  min_gpa: z.number().nonnegative().nullable(),
  gpa_scale: z.union([z.literal(4), z.literal(5), z.literal(100)]).nullable(),
  age_min: z.number().int().nonnegative().nullable(),
  age_max: z.number().int().nonnegative().nullable(),
  required_documents: z.array(requiredDocumentSchema),
  application_url: httpUrlSchema,
  source_url: httpUrlSchema,
  status: z.enum(STATUSES),
};

const sharedChecks = (value: z.infer<z.ZodObject<typeof baseFields>>, context: z.RefinementCtx) => {
  if (value.deadline_type === 'fixed') {
    if (!value.deadline_date) {
      context.addIssue({ code: 'custom', path: ['deadline_date'], message: 'deadline_required' });
    }
    if (value.typical_month != null) {
      context.addIssue({ code: 'custom', path: ['typical_month'], message: 'typical_month_only' });
    }
  } else {
    if (value.deadline_date) {
      context.addIssue({ code: 'custom', path: ['deadline_date'], message: 'date_needs_fixed' });
    }
    if (value.deadline_type !== 'yearly_recurring' && value.typical_month != null) {
      context.addIssue({ code: 'custom', path: ['typical_month'], message: 'typical_month_only' });
    }
  }

  if (value.is_remote && value.is_hybrid) {
    context.addIssue({ code: 'custom', path: ['is_hybrid'], message: 'remote_and_hybrid' });
  }
  if (!value.is_remote && !value.country) {
    context.addIssue({ code: 'custom', path: ['country'], message: 'country_required' });
  }
  if (value.nationality_rule !== 'open_to_all' && value.nationality_countries.length === 0) {
    context.addIssue({
      code: 'custom',
      path: ['nationality_countries'],
      message: 'countries_required',
    });
  }
  if ((value.min_gpa == null) !== (value.gpa_scale == null)) {
    context.addIssue({ code: 'custom', path: ['gpa_scale'], message: 'gpa_pair' });
  }
  if (value.min_gpa != null && value.gpa_scale != null && value.min_gpa > value.gpa_scale) {
    context.addIssue({ code: 'custom', path: ['min_gpa'], message: 'gpa_above_scale' });
  }
  if (value.age_min != null && value.age_max != null && value.age_min > value.age_max) {
    context.addIssue({ code: 'custom', path: ['age_min'], message: 'age_order' });
  }
  if ((value.stipend_amount == null) !== (value.currency == null)) {
    context.addIssue({ code: 'custom', path: ['currency'], message: 'stipend_pair' });
  }
};

/** Reads the shared fields of the listing form. */
export function parseListingForm(form: FormData) {
  const hasGpa = Boolean(text(form, 'min_gpa')) && Boolean(text(form, 'gpa_scale'));
  return {
    slug: text(form, 'slug'),
    organization_name: text(form, 'organization_name'),
    type: text(form, 'type'),
    country: optionalText(form, 'country'),
    region: optionalText(form, 'region'),
    city: optionalText(form, 'city'),
    is_remote: checkbox(form, 'is_remote'),
    is_hybrid: checkbox(form, 'is_hybrid'),
    funding_type: text(form, 'funding_type') || 'unknown',
    funding_details: optionalText(form, 'funding_details'),
    stipend_amount: number(form, 'stipend_amount'),
    currency: optionalText(form, 'currency'),
    deadline_type: text(form, 'deadline_type') || 'unknown',
    deadline_date: optionalText(form, 'deadline_date'),
    typical_month: number(form, 'typical_month'),
    start_date: optionalText(form, 'start_date'),
    duration_months: number(form, 'duration_months'),
    education_levels: list(form, 'education_levels'),
    fields_of_study: list(form, 'fields_of_study'),
    nationality_rule: text(form, 'nationality_rule') || 'open_to_all',
    nationality_countries: list(form, 'nationality_countries'),
    min_gpa: hasGpa ? number(form, 'min_gpa') : null,
    gpa_scale: hasGpa ? number(form, 'gpa_scale') : null,
    age_min: number(form, 'age_min'),
    age_max: number(form, 'age_max'),
    required_documents: list(form, 'required_documents'),
    application_url: text(form, 'application_url'),
    source_url: text(form, 'source_url'),
    status: text(form, 'status') || 'draft',
  };
}

export function parseTranslationForm(form: FormData, locale: 'uz' | 'uz-Cyrl' | 'ru' | 'en') {
  return {
    locale,
    title: text(form, `title_${locale}`),
    short_summary: optionalText(form, `short_summary_${locale}`),
    description_md: optionalText(form, `description_md_${locale}`),
    benefits: optionalText(form, `benefits_${locale}`),
    how_to_apply: optionalText(form, `how_to_apply_${locale}`),
  };
}

const translationFields = z.object({
  locale: localeSchema,
  title: z.string().trim().min(1).max(200),
  short_summary: z.string().max(400).nullable(),
  description_md: z.string().max(20000).nullable(),
  benefits: z.string().max(4000).nullable(),
  how_to_apply: z.string().max(4000).nullable(),
});

export const listingFormSchema = z
  .object({
    ...baseFields,
    translations: z.array(translationFields).min(1),
  })
  .superRefine(sharedChecks);

export type ListingFormData = z.infer<typeof listingFormSchema>;

/** Compact codes used in the UI instead of long English messages. */
export const LISTING_ERROR_MESSAGES = {
  slug: 'Slug: use lowercase letters, numbers and hyphens',
  deadline_required: 'A fixed deadline needs a date',
  deadline_date: 'Only a fixed deadline may have a date',
  typical_month_only: 'The month is only for yearly listings',
  remote_and_hybrid: 'A listing is either remote or hybrid, not both',
  country_required: 'An onsite or hybrid listing needs a country',
  countries_required: 'Choose at least one country for this rule',
  gpa_pair: 'Fill in both the GPA and its scale, or neither',
  gpa_above_scale: 'The GPA is above the scale',
  age_order: 'The minimum age is above the maximum',
  stipend_pair: 'Fill in both the amount and the currency, or neither',
  translations: 'Add a title in at least one language',
} as const;

/** Flattens the first Zod issue into a code the form can translate. */
export function firstListingError(error: z.ZodError): { path: string; code: string } {
  const issue = error.issues[0];
  const path = (issue?.path ?? []).join('.') || 'form';
  return { path, code: issue?.message ?? 'invalid' };
}

import { z } from 'zod';

import {
  educationLevelSchema,
  fieldsOfStudySchema,
  httpUrlSchema,
  isoCountrySchema,
  isoDateSchema,
  languageCertificateSchema,
  localeSchema,
  opportunityTypeSchema,
  regionSchema,
  themeSchema,
} from './taxonomy';
const gpaScaleSchema = z.union([z.literal(4), z.literal(5), z.literal(100)]);

/** Editable profile fields (PROJECT_SPEC.md section 5). */
export const profileInputSchema = z
  .object({
    full_name: z.string().trim().min(1).max(120).nullish(),
    avatar_url: httpUrlSchema.nullish(),
    date_of_birth: isoDateSchema.nullish(),
    citizenship: isoCountrySchema.nullish(),
    education_level: educationLevelSchema.nullish(),
    university: z.string().trim().max(160).nullish(),
    fields_of_study: fieldsOfStudySchema.default([]),
    gpa: z.number().nonnegative().nullish(),
    gpa_scale: gpaScaleSchema.nullish(),
    graduation_year: z.number().int().min(1950).max(2100).nullish(),
    language_certificates: z.array(languageCertificateSchema).default([]),
    interested_types: z.array(opportunityTypeSchema).default([]),
    interested_countries: z.array(isoCountrySchema).default([]),
    interested_regions: z.array(regionSchema).default([]),
    funding_need: z.enum(['must_be_fully_funded', 'partial_ok', 'any']).default('any'),
    preferred_locale: localeSchema.default('uz'),
    theme: themeSchema.default('system'),
  })
  .strict()
  .superRefine((value, context) => {
    if ((value.gpa == null) !== (value.gpa_scale == null)) {
      context.addIssue({
        code: 'custom',
        message: 'Provide both gpa and gpa_scale, or neither',
        path: ['gpa_scale'],
      });
    }

    if (value.gpa != null && value.gpa_scale != null && value.gpa > value.gpa_scale) {
      context.addIssue({ code: 'custom', message: 'GPA is above the scale', path: ['gpa'] });
    }

    if (value.date_of_birth) {
      const birth = new Date(`${value.date_of_birth}T00:00:00Z`);
      if (Number.isNaN(birth.getTime()) || birth > new Date()) {
        context.addIssue({
          code: 'custom',
          message: 'Date of birth cannot be in the future',
          path: ['date_of_birth'],
        });
      }
    }
  });

export type ProfileInput = z.infer<typeof profileInputSchema>;

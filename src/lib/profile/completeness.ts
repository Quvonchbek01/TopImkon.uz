import type { Tables } from '@/lib/database.types';

/**
 * Profile completeness for the bar on the profile and For You screens.
 * Core fields reach 90%; the optional extras fill the last 10%.
 *
 * This is a product display metric, not an eligibility rule.
 */
export const COMPLETENESS_WEIGHTS = {
  full_name: 15,
  education_level: 15,
  fields_of_study: 20,
  interested_types: 15,
  interested_countries: 15,
  funding_need: 10,
  university: 4,
  gpa: 3,
  language_certificates: 3,
} as const;

/** `{ test: 'none' }` means "no certificate", so it must not earn points. */
function certificateCount(value: Tables<'profiles'>['language_certificates'] | undefined): number {
  if (!Array.isArray(value)) return 0;
  return value.filter(
    (item) =>
      typeof item === 'object' &&
      item !== null &&
      !Array.isArray(item) &&
      typeof item.test === 'string' &&
      item.test !== 'none',
  ).length;
}

export function profileCompleteness(
  profile: Partial<Tables<'profiles'>> | null | undefined,
): number {
  if (!profile) return 0;

  let score = 0;

  if (profile.full_name?.trim()) score += COMPLETENESS_WEIGHTS.full_name;
  if (profile.education_level) score += COMPLETENESS_WEIGHTS.education_level;
  if ((profile.fields_of_study?.length ?? 0) > 0) score += COMPLETENESS_WEIGHTS.fields_of_study;
  if ((profile.interested_types?.length ?? 0) > 0) score += COMPLETENESS_WEIGHTS.interested_types;
  if ((profile.interested_countries?.length ?? 0) > 0) {
    score += COMPLETENESS_WEIGHTS.interested_countries;
  }
  if (profile.funding_need) score += COMPLETENESS_WEIGHTS.funding_need;

  if (profile.university?.trim()) score += COMPLETENESS_WEIGHTS.university;
  if (profile.gpa != null) score += COMPLETENESS_WEIGHTS.gpa;
  if (certificateCount(profile.language_certificates) > 0) {
    score += COMPLETENESS_WEIGHTS.language_certificates;
  }

  return Math.max(0, Math.min(100, score));
}

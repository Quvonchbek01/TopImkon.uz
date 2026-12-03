import { checkEligibility, type OverallStatus } from './check-eligibility';
import type { SearchHit } from '@/lib/search/types';
import type { Tables } from '@/lib/database.types';

/**
 * Eligibility badge data for cards (DESIGN.md 6.2) and the detail checklist.
 * Cards only show a badge for logged-in users with a profile; guests see none.
 */

export type EligibilityBadge = {
  status: OverallStatus;
  /** The listing is closed — badge shows "Closed", not eligibility. */
  isClosed: boolean;
};

export function badgeFor(
  profile:
    | Pick<
        Tables<'profiles'>,
        | 'education_level'
        | 'citizenship'
        | 'fields_of_study'
        | 'gpa'
        | 'gpa_scale'
        | 'date_of_birth'
        | 'language_certificates'
      >
    | null
    | undefined,
  hit: Pick<
    SearchHit,
    | 'deadline_type'
    | 'deadline_date'
    | 'education_levels'
    | 'fields_of_study'
    | 'nationality_rule'
    | 'nationality_countries'
    | 'language_requirements'
    | 'min_gpa'
    | 'gpa_scale'
    | 'age_min'
    | 'age_max'
  >,
  today: string,
): EligibilityBadge | null {
  if (!profile) return null;

  const result = checkEligibility({ profile, opportunity: hit, today });
  return {
    status: result.status,
    isClosed:
      result.status === 'not_eligible' &&
      result.criteria.some((c) => c.key === 'deadline' && c.status === 'fail'),
  };
}

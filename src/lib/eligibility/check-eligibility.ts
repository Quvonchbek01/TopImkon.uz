/**
 * Eligibility engine (PROJECT_SPEC.md section 7). Pure, unit-tested, and the
 * only full implementation of the rules — the SQL pre-filter in
 * `search_matches` stays coarse by design (ARCHITECTURE.md section 7).
 *
 * Every criterion returns `pass | fail | unknown`:
 * - Missing data on either side gives `unknown`, never `fail`.
 * - A user with no profile rows (guest) is treated as all `unknown`.
 * - Overall status: `eligible` (all pass), `likely` (no fail, some unknown),
 *   `not_eligible` (at least one fail).
 */

export type CriterionStatus = 'pass' | 'fail' | 'unknown';

export type CriterionResult = {
  key: CriterionKey;
  status: CriterionStatus;
  /** Short machine-readable reason; the UI maps it to translated text. */
  reason: string;
};

export type OverallStatus = 'eligible' | 'likely' | 'not_eligible';

export type EligibilityResult = {
  status: OverallStatus;
  criteria: CriterionResult[];
  /** Number of pass / fail / unknown criteria (for the progress ring). */
  counts: { pass: number; fail: number; unknown: number };
  /** Shortcut: does the user meet every requirement? */
  isEligible: boolean;
};

/** The user profile fields the engine reads (a superset of the DB row shape). */
export type EligibilityProfileInput = {
  education_level?: string | null;
  citizenship?: string | null;
  date_of_birth?: string | null;
  fields_of_study?: string[] | null;
  gpa?: number | null;
  gpa_scale?: number | null;
  language_certificates?: unknown;
};

/** The listing fields the engine reads (both the detail row and SearchHit fit). */
export type EligibilityOpportunityInput = {
  education_levels?: string[];
  nationality_rule?: string;
  nationality_countries?: string[];
  language_requirements?: unknown;
  min_gpa?: number | null;
  gpa_scale?: number | null;
  age_min?: number | null;
  age_max?: number | null;
  fields_of_study?: string[];
  deadline_type?: string;
  deadline_date?: string | null;
};

export type EligibilityInput = {
  profile: EligibilityProfileInput | null | undefined;
  opportunity: EligibilityOpportunityInput | null | undefined;
  /** Today as `YYYY-MM-DD` in Asia/Tashkent. Defaults to the server date. */
  today?: string;
};

export const CRITERION_KEYS = [
  'education',
  'nationality',
  'language',
  'gpa',
  'age',
  'field',
  'deadline',
] as const;

export type CriterionKey = (typeof CRITERION_KEYS)[number];

export type LanguageRequirement = {
  test: string;
  min_score?: number;
};

export type LanguageCertificate = {
  test: string;
  score?: number;
  expires_on?: string;
};

/** Whole calendar days between `YYYY-MM-DD` strings (positive = in the future). */
function daysBetween(from: string, to: string): number {
  const a = new Date(`${from}T00:00:00Z`).getTime();
  const b = new Date(`${to}T00:00:00Z`).getTime();
  return Math.round((b - a) / 86_400_000);
}

function ageOn(dateOfBirth: string, on: string): number {
  const birth = new Date(`${dateOfBirth}T00:00:00Z`);
  const at = new Date(`${on}T00:00:00Z`);
  let age = at.getUTCFullYear() - birth.getUTCFullYear();
  const birthdayPassed =
    at.getUTCMonth() > birth.getUTCMonth() ||
    (at.getUTCMonth() === birth.getUTCMonth() && at.getUTCDate() >= birth.getUTCDate());
  if (!birthdayPassed) age -= 1;
  return age;
}

/**
 * Converts a GPA between scales (PROJECT_SPEC.md section 7). The user's own
 * scale is unknown only when both sides are absent.
 */
function convertGpa(userGpa: number, userScale: number, targetScale: number): number | null {
  if (targetScale === userScale) return userGpa;
  return (userGpa * targetScale) / userScale;
}

function parseRequirements(value: unknown): LanguageRequirement[] | null {
  if (!Array.isArray(value)) return null;
  const valid = value.filter(
    (item): item is LanguageRequirement =>
      typeof item === 'object' &&
      item !== null &&
      !Array.isArray(item) &&
      typeof (item as LanguageRequirement).test === 'string',
  );
  return valid;
}

function parseCertificates(value: unknown): LanguageCertificate[] | null {
  if (!Array.isArray(value)) return null;
  const valid = value.filter(
    (item): item is LanguageCertificate =>
      typeof item === 'object' &&
      item !== null &&
      !Array.isArray(item) &&
      typeof (item as LanguageCertificate).test === 'string',
  );
  return valid;
}

/**
 * The "no language test needed" requirement (test: 'none') is satisfied by
 * everyone, including users with no certificates. A real test requirement
 * needs a certificate that is current (not expired) and meets the score.
 */
function languageMatches(
  requirement: LanguageRequirement,
  certificates: LanguageCertificate[],
  today: string,
): boolean {
  if (requirement.test === 'none') return true;

  const expiresOn = (cert: LanguageCertificate) =>
    typeof cert.expires_on === 'string' && cert.expires_on.length > 0 ? cert.expires_on : null;

  return certificates.some((cert) => {
    if (cert.test !== requirement.test) return false;

    const expiry = expiresOn(cert);
    if (expiry && daysBetween(today, expiry) < 0) return false;

    if (requirement.min_score !== undefined) {
      if (cert.score === undefined) return false;
      return cert.score >= requirement.min_score;
    }
    return true;
  });
}

export function checkEligibility({
  profile,
  opportunity,
  today = new Date().toISOString().slice(0, 10),
}: EligibilityInput): EligibilityResult {
  const criteria: CriterionResult[] = [];

  // 1. Education level: the listing lists levels; the user has one.
  const userLevel = profile?.education_level ?? null;
  const listingLevels = opportunity?.education_levels;
  if (Array.isArray(listingLevels) && listingLevels.length === 0) {
    criteria.push({ key: 'education', status: 'pass', reason: 'no_levels_listed' });
  } else if (!userLevel) {
    criteria.push({ key: 'education', status: 'unknown', reason: 'profile_missing' });
  } else if (Array.isArray(listingLevels) && !listingLevels.includes(userLevel)) {
    criteria.push({ key: 'education', status: 'fail', reason: 'level_mismatch' });
  } else {
    criteria.push({ key: 'education', status: 'pass', reason: 'level_matches' });
  }

  // 2. Nationality: the listing may restrict citizenship.
  const userCitizenship = profile?.citizenship ?? null;
  const rule = opportunity?.nationality_rule;
  const listedCountries = opportunity?.nationality_countries;
  if (!rule || rule === 'open_to_all') {
    criteria.push({ key: 'nationality', status: 'pass', reason: 'open_to_all' });
  } else if (!userCitizenship) {
    criteria.push({ key: 'nationality', status: 'unknown', reason: 'profile_missing' });
  } else if (rule === 'only_listed' && Array.isArray(listedCountries)) {
    criteria.push(
      listedCountries.includes(userCitizenship)
        ? { key: 'nationality', status: 'pass', reason: 'listed' }
        : { key: 'nationality', status: 'fail', reason: 'not_listed' },
    );
  } else if (rule === 'excluded_listed' && Array.isArray(listedCountries)) {
    criteria.push(
      listedCountries.includes(userCitizenship)
        ? { key: 'nationality', status: 'fail', reason: 'excluded' }
        : { key: 'nationality', status: 'pass', reason: 'not_excluded' },
    );
  } else {
    criteria.push({ key: 'nationality', status: 'unknown', reason: 'rule_unknown' });
  }

  // 3. Language requirement.
  const requirements = parseRequirements(opportunity?.language_requirements);
  const certificates = parseCertificates(profile?.language_certificates) ?? [];
  if (requirements === null || requirements.length === 0) {
    criteria.push({ key: 'language', status: 'pass', reason: 'no_requirements' });
  } else if (requirements.some((req) => languageMatches(req, certificates, today))) {
    criteria.push({ key: 'language', status: 'pass', reason: 'matches' });
  } else {
    // Some certificates are missing data; some requirements fail outright.
    const allHaveCertificates = requirements.every(
      (req) => req.test === 'none' || certificates.some((cert) => cert.test === req.test),
    );
    criteria.push(
      allHaveCertificates
        ? { key: 'language', status: 'fail', reason: 'score_below_minimum' }
        : { key: 'language', status: 'unknown', reason: 'no_certificate' },
    );
  }

  // 4. GPA with scale conversion.
  const userGpa = profile?.gpa ?? null;
  const userScale = profile?.gpa_scale ?? null;
  const minGpa = opportunity?.min_gpa ?? null;
  const gpaScale = opportunity?.gpa_scale ?? null;
  if (minGpa === null || gpaScale === null) {
    criteria.push({ key: 'gpa', status: 'pass', reason: 'no_gpa_requirement' });
  } else if (userGpa === null || userScale === null) {
    criteria.push({ key: 'gpa', status: 'unknown', reason: 'profile_missing' });
  } else {
    const converted = convertGpa(userGpa, userScale, gpaScale);
    criteria.push(
      converted !== null && converted >= minGpa
        ? { key: 'gpa', status: 'pass', reason: 'above_minimum' }
        : { key: 'gpa', status: 'fail', reason: 'below_minimum' },
    );
  }

  // 5. Age: age today, or on the deadline when the deadline is fixed.
  const dateOfBirth = profile?.date_of_birth ?? null;
  const ageMin = opportunity?.age_min ?? null;
  const ageMax = opportunity?.age_max ?? null;
  if (ageMin === null && ageMax === null) {
    criteria.push({ key: 'age', status: 'pass', reason: 'no_age_range' });
  } else if (!dateOfBirth) {
    criteria.push({ key: 'age', status: 'unknown', reason: 'profile_missing' });
  } else {
    const on =
      opportunity?.deadline_type === 'fixed' && opportunity.deadline_date
        ? opportunity.deadline_date
        : today;
    const age = ageOn(dateOfBirth, on);
    if ((ageMin !== null && age < ageMin) || (ageMax !== null && age > ageMax)) {
      criteria.push({ key: 'age', status: 'fail', reason: 'outside_age_range' });
    } else {
      criteria.push({ key: 'age', status: 'pass', reason: 'within_age_range' });
    }
  }

  // 6. Field of study.
  const userFields = profile?.fields_of_study;
  const listingFields = opportunity?.fields_of_study;
  if (Array.isArray(listingFields) && listingFields.length === 0) {
    criteria.push({ key: 'field', status: 'pass', reason: 'no_fields_listed' });
  } else if (Array.isArray(listingFields) && listingFields.includes('any_field')) {
    criteria.push({ key: 'field', status: 'pass', reason: 'any_field' });
  } else if (!Array.isArray(userFields) || userFields.length === 0) {
    criteria.push({ key: 'field', status: 'unknown', reason: 'profile_missing' });
  } else if (
    Array.isArray(listingFields) &&
    listingFields.some((field) => userFields.includes(field))
  ) {
    criteria.push({ key: 'field', status: 'pass', reason: 'field_matches' });
  } else {
    criteria.push({ key: 'field', status: 'fail', reason: 'field_mismatch' });
  }

  // 7. Deadline not passed (PROJECT_SPEC.md 4.8).
  const deadlineType = opportunity?.deadline_type;
  const deadlineDate = opportunity?.deadline_date;
  if (
    !deadlineType ||
    deadlineType === 'rolling' ||
    deadlineType === 'unknown' ||
    deadlineType === 'yearly_recurring'
  ) {
    criteria.push({ key: 'deadline', status: 'pass', reason: 'no_fixed_deadline' });
  } else if (typeof deadlineDate === 'string') {
    criteria.push(
      daysBetween(today, deadlineDate) >= 0
        ? { key: 'deadline', status: 'pass', reason: 'open' }
        : { key: 'deadline', status: 'fail', reason: 'closed' },
    );
  } else {
    criteria.push({ key: 'deadline', status: 'pass', reason: 'no_fixed_date' });
  }

  const counts = { pass: 0, fail: 0, unknown: 0 };
  for (const criterion of criteria) counts[criterion.status] += 1;

  const status: OverallStatus =
    counts.fail > 0 ? 'not_eligible' : counts.unknown > 0 ? 'likely' : 'eligible';

  return {
    status,
    criteria,
    counts,
    isEligible: status === 'eligible',
  };
}

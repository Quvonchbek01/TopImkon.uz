import type { Tables } from '@/lib/database.types';

/**
 * Shared eligibility fixtures (ARCHITECTURE.md section 7). One file of
 * (profile, opportunity) pairs used by BOTH the TypeScript unit tests and the
 * SQL coarse pre-filter test, so the two implementations stay in sync.
 *
 * The SQL pre-filter must never drop a pair that `checkEligibility` marks
 * `eligible` or `likely`; it may keep extra pairs.
 *
 * Deadlines are relative (`deadlineOffsetDays` from "today") so the same file
 * works on any run date: the test converts it to a concrete `YYYY-MM-DD`.
 */

type FixtureProfile = Partial<Tables<'profiles'>>;
type FixtureOpportunity = Omit<Partial<Tables<'opportunities'>>, 'deadline_date'> & {
  /** Deadline as days from today; negative = past, 0 = today. */
  deadlineOffsetDays?: number;
};

export type EligibilityFixture = {
  name: string;
  profile: FixtureProfile | null;
  opportunity: FixtureOpportunity;
};

export const ELIGIBILITY_FIXTURES: EligibilityFixture[] = [
  {
    name: 'full-match-bachelor-uz-engineering',
    profile: {
      education_level: 'bachelor',
      citizenship: 'UZ',
      fields_of_study: ['engineering'],
      gpa: 3.8,
      gpa_scale: 4,
      language_certificates: [{ test: 'ielts', score: 7, expires_on: '2027-01-01' }],
      date_of_birth: '2002-03-10',
    },
    opportunity: {
      education_levels: ['bachelor'],
      nationality_rule: 'open_to_all',
      nationality_countries: [],
      fields_of_study: ['engineering'],
      language_requirements: [{ test: 'ielts', min_score: 6.5 }],
      min_gpa: 3.5,
      gpa_scale: 4,
      age_min: 18,
      age_max: 30,
      deadline_type: 'fixed',
      deadlineOffsetDays: 60,
    },
  },
  {
    name: 'guest-no-profile',
    profile: null,
    opportunity: {
      education_levels: ['bachelor', 'master'],
      nationality_rule: 'open_to_all',
      fields_of_study: ['any_field'],
      language_requirements: [],
      deadline_type: 'rolling',
    },
  },
  {
    name: 'uz-citizen-only-listed-uz',
    profile: { citizenship: 'UZ', education_level: 'master' },
    opportunity: {
      nationality_rule: 'only_listed',
      nationality_countries: ['UZ'],
      education_levels: ['master', 'phd'],
      deadline_type: 'unknown',
    },
  },
  {
    name: 'de-citizen-excluded-from-uz-listing',
    profile: { citizenship: 'DE', education_level: 'bachelor' },
    opportunity: {
      nationality_rule: 'excluded_listed',
      nationality_countries: ['UZ'],
      education_levels: ['bachelor'],
      deadline_type: 'yearly_recurring',
    },
  },
  {
    name: 'no-profile-education-but-open-to-all',
    profile: { education_level: 'phd' },
    opportunity: {
      nationality_rule: 'open_to_all',
      education_levels: ['phd'],
      fields_of_study: ['any_field'],
      deadline_type: 'unknown',
    },
  },
  {
    name: 'missing-citizenship-only-listed',
    profile: { education_level: 'bachelor' }, // citizenship unknown
    opportunity: {
      nationality_rule: 'only_listed',
      nationality_countries: ['UZ'],
      education_levels: ['bachelor'],
      deadline_type: 'unknown',
    },
  },
  {
    name: 'master-vs-bachelor-only-listing',
    profile: { education_level: 'master' },
    opportunity: {
      education_levels: ['bachelor'],
      nationality_rule: 'open_to_all',
      deadline_type: 'unknown',
    },
  },
  {
    name: 'gpa-below-minimum-4-scale',
    profile: { education_level: 'bachelor', gpa: 2.8, gpa_scale: 4 },
    opportunity: {
      education_levels: ['bachelor'],
      nationality_rule: 'open_to_all',
      min_gpa: 3.5,
      gpa_scale: 4,
      deadline_type: 'unknown',
    },
  },
  {
    name: 'language-score-below-requirement',
    profile: {
      education_level: 'bachelor',
      language_certificates: [{ test: 'ielts', score: 6, expires_on: '2027-01-01' }],
    },
    opportunity: {
      education_levels: ['bachelor'],
      nationality_rule: 'open_to_all',
      language_requirements: [{ test: 'ielts', min_score: 6.5 }],
      deadline_type: 'unknown',
    },
  },
  {
    name: 'closed-listing-past-deadline',
    profile: { education_level: 'bachelor' },
    opportunity: {
      education_levels: ['bachelor'],
      nationality_rule: 'open_to_all',
      deadline_type: 'fixed',
      deadlineOffsetDays: -10,
    },
  },
  {
    name: 'open-listing-today-deadline',
    profile: { education_level: 'bachelor' },
    opportunity: {
      education_levels: ['bachelor'],
      nationality_rule: 'open_to_all',
      deadline_type: 'fixed',
      deadlineOffsetDays: 0,
    },
  },
  {
    name: 'excluded-list-with-uz-citizen',
    profile: { citizenship: 'UZ', education_level: 'master' },
    opportunity: {
      nationality_rule: 'excluded_listed',
      nationality_countries: ['UZ'],
      education_levels: ['master'],
      deadline_type: 'unknown',
    },
  },
  {
    name: 'gpa-on-5-scale-above-4-point-min',
    profile: { education_level: 'bachelor', gpa: 4.5, gpa_scale: 5 },
    opportunity: {
      education_levels: ['bachelor'],
      nationality_rule: 'open_to_all',
      min_gpa: 3.0,
      gpa_scale: 4,
      deadline_type: 'unknown',
    },
  },
  {
    name: 'any-field-listing-with-engineer',
    profile: { education_level: 'bachelor', fields_of_study: ['engineering'] },
    opportunity: {
      education_levels: ['bachelor'],
      nationality_rule: 'open_to_all',
      fields_of_study: ['any_field'],
      deadline_type: 'unknown',
    },
  },
];

import type {
  EDUCATION_LEVELS,
  FIELDS_OF_STUDY,
  FUNDING_TYPES,
  REGIONS,
  OpportunityType,
} from '@/lib/validation/taxonomy';

export type EducationLevel = (typeof EDUCATION_LEVELS)[number];
export type FieldOfStudy = (typeof FIELDS_OF_STUDY)[number];
export type FundingType = (typeof FUNDING_TYPES)[number];
export type Region = (typeof REGIONS)[number];

/** The three sorts allowed by PROJECT_SPEC.md section 8. */
export const SEARCH_SORTS = ['deadline', 'newest', 'saved'] as const;
export type SearchSort = (typeof SEARCH_SORTS)[number];

/** Deadline choices shown in Explore. `custom` uses deadline_from/to. */
export const DEADLINE_FILTERS = ['week', 'month', 'three_months', 'custom', 'rolling'] as const;
export type DeadlineFilter = (typeof DEADLINE_FILTERS)[number];

/** How a listing is delivered; a listing is exactly one of these. */
export const WORK_MODES = ['onsite', 'remote', 'hybrid'] as const;
export type WorkMode = (typeof WORK_MODES)[number];

/**
 * Opaque keyset cursor returned by the RPC and stored in the URL. Which fields
 * are present depends on the sort (deadline: d+c+i, newest: c+i, saved: s+c+i).
 */
export type SearchCursor = {
  d?: string;
  c?: string;
  s?: number;
  i: string;
};

export type ApplicationFeeFilter = 'no_fee' | 'has_fee';

export type SearchFilters = {
  q: string;
  types: OpportunityType[];
  education_levels: EducationLevel[];
  fields: FieldOfStudy[];
  countries: string[];
  regions: Region[];
  funding: FundingType[];
  application_fee: ApplicationFeeFilter | null;
  deadline: DeadlineFilter | null;
  deadline_from: string | null;
  deadline_to: string | null;
  include_closed: boolean;
  language_test: string | null;
  language_score: number | null;
  modes: WorkMode[];
  eligible_only: boolean;
  verified_only: boolean;
  sort: SearchSort;
  cursor: SearchCursor | null;
};

/** The JSON object accepted by the `search_opportunities` RPC. */
export type SearchRpcParams = {
  q?: string;
  types?: OpportunityType[];
  education_levels?: EducationLevel[];
  fields?: FieldOfStudy[];
  countries?: string[];
  regions?: Region[];
  funding?: FundingType[];
  application_fee?: ApplicationFeeFilter;
  deadline?: DeadlineFilter;
  deadline_from?: string;
  deadline_to?: string;
  include_closed?: boolean;
  language_test?: string;
  language_score?: number;
  modes?: WorkMode[];
  eligible_only?: boolean;
  verified_only?: boolean;
  /** Restrict to these listing ids (/saved page); empty array = no rows. */
  ids?: string[];
  sort: SearchSort;
  limit: number;
  cursor?: SearchCursor;
};

export type SearchTranslation = {
  title: string;
  short_summary: string | null;
};

export type SearchHit = {
  id: string;
  slug: string;
  type: OpportunityType;
  country: string | null;
  region: Region | null;
  city: string | null;
  is_remote: boolean;
  is_hybrid: boolean;
  funding_type: FundingType;
  deadline_type: string;
  deadline_date: string | null;
  start_date: string | null;
  duration_months: number | null;
  education_levels: EducationLevel[];
  fields_of_study: FieldOfStudy[];
  language_requirements: { test: string; min_score?: number }[];
  nationality_rule: string;
  nationality_countries: string[];
  min_gpa: number | null;
  gpa_scale: number | null;
  age_min: number | null;
  age_max: number | null;
  is_verified: boolean;
  is_featured: boolean;
  is_demo: boolean;
  saves_count: number;
  views_count: number;
  uzbekistan_eligible: boolean;
  created_at: string;
  organization: {
    name: string;
    logo_url: string | null;
    website: string | null;
  };
  translations: Partial<Record<'uz' | 'uz-Cyrl' | 'ru' | 'en', SearchTranslation>>;
};

export type SearchFacets = {
  types: Partial<Record<OpportunityType, number>>;
  education_levels: Partial<Record<EducationLevel, number>>;
  fields: Partial<Record<FieldOfStudy, number>>;
  countries: Record<string, number>;
  regions: Partial<Record<Region, number>>;
  funding: Partial<Record<FundingType, number>>;
  modes: Partial<Record<WorkMode, number>>;
  verified: number;
};

export type SearchResult = {
  rows: SearchHit[];
  total: number;
  facets: SearchFacets;
  next_cursor: SearchCursor | null;
};

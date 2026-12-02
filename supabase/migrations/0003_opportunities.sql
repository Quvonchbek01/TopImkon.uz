-- 0003_opportunities.sql
-- Organizations, listings and translations (MVP schema).
-- PROJECT_SPEC.md sections 4, 4.8 and 5; ARCHITECTURE.md sections 5.1 to 5.5.

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 160),
  website text check (website is null or website ~* '^https?://[^ ]+$'),
  logo_url text check (logo_url is null or logo_url ~* '^https?://[^ ]+$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index organizations_name_lower_key on public.organizations (lower(name));

create trigger organizations_set_updated_at
before update on public.organizations
for each row execute function public.set_updated_at();

create table public.opportunities (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  organization_id uuid not null references public.organizations (id) on delete restrict,
  type text not null check (
    type in (
      'internship', 'summer_school', 'scholarship_bachelor', 'scholarship_master',
      'scholarship_phd', 'exchange', 'fellowship', 'research_program', 'grant',
      'competition', 'conference', 'volunteering', 'job_entry', 'course'
    )
  ),
  country text check (country is null or country ~ '^[A-Z]{2}$'),
  region text check (
    region is null or region in (
      'europe', 'north_america', 'east_asia', 'south_east_asia', 'central_asia',
      'middle_east', 'africa', 'oceania', 'latin_america', 'online'
    )
  ),
  city text check (city is null or length(trim(city)) between 1 and 120),
  is_remote boolean not null default false,
  is_hybrid boolean not null default false,
  funding_type text not null default 'unknown' check (
    funding_type in ('fully_funded', 'partially_funded', 'stipend_paid', 'unfunded', 'unknown')
  ),
  funding_details text,
  stipend_amount numeric check (stipend_amount is null or stipend_amount >= 0),
  currency text check (currency is null or currency ~ '^[A-Z]{3}$'),
  -- A draft does not know its deadline yet, so `unknown` is the only safe
  -- default. `fixed` always requires deadline_date (decision log).
  deadline_type text not null default 'unknown' check (
    deadline_type in ('fixed', 'rolling', 'yearly_recurring', 'unknown')
  ),
  deadline_date date,
  typical_month smallint check (typical_month is null or typical_month between 1 and 12),
  start_date date,
  duration_months int check (duration_months is null or duration_months between 1 and 120),
  education_levels text[] not null default '{}' check (
    education_levels <@ array['high_school', 'bachelor', 'master', 'phd', 'graduate_early_career']::text[]
  ),
  fields_of_study text[] not null default '{}' check (
    fields_of_study <@ array[
      'computer_science_it', 'engineering', 'business_economics', 'finance', 'law',
      'medicine_health', 'natural_sciences', 'math_statistics', 'social_sciences',
      'humanities_languages', 'arts_design', 'education', 'agriculture_environment',
      'architecture_urban', 'journalism_media', 'public_policy_ir', 'energy_climate', 'any_field'
    ]::text[]
  ),
  nationality_rule text not null default 'open_to_all' check (
    nationality_rule in ('open_to_all', 'only_listed', 'excluded_listed')
  ),
  nationality_countries text[] not null default '{}' check (
    public.is_iso_country_list(nationality_countries)
  ),
  -- Derived ONLY by the trigger below; never edited by hand (PROJECT_SPEC.md 5).
  uzbekistan_eligible boolean not null default true,
  min_gpa numeric check (min_gpa is null or min_gpa >= 0),
  gpa_scale numeric check (gpa_scale is null or gpa_scale in (4, 5, 100)),
  age_min int check (age_min is null or age_min >= 0),
  age_max int check (age_max is null or age_max >= 0),
  language_requirements jsonb not null default '[]'::jsonb check (
    jsonb_typeof(language_requirements) = 'array'
  ),
  required_documents text[] not null default '{}' check (
    required_documents <@ array[
      'cv', 'motivation_letter', 'recommendation_letters', 'transcript', 'passport',
      'language_certificate', 'portfolio', 'research_proposal', 'other'
    ]::text[]
  ),
  application_url text not null check (application_url ~* '^https?://[^ ]+$'),
  source_url text not null check (source_url ~* '^https?://[^ ]+$'),
  is_verified boolean not null default false,
  last_verified_at timestamptz,
  is_featured boolean not null default false,
  is_demo boolean not null default false,
  status text not null default 'draft' check (
    status in ('draft', 'published', 'reported_hold', 'archived')
  ),
  views_count int not null default 0 check (views_count >= 0),
  saves_count int not null default 0 check (saves_count >= 0),
  -- Filled by the search trigger in Stage 5; columns exist now so the schema
  -- and the generated types stay stable.
  search_text text,
  search_vector tsvector,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint opportunities_deadline_fields check (
    (deadline_type = 'fixed'
      and deadline_date is not null
      and typical_month is null)
    or (deadline_type = 'rolling'
      and deadline_date is null
      and typical_month is null)
    or (deadline_type = 'yearly_recurring'
      and deadline_date is null
      and (typical_month is null or typical_month between 1 and 12))
    or (deadline_type = 'unknown'
      and deadline_date is null
      and typical_month is null)
  ),
  constraint opportunities_deadline_before_start check (
    deadline_date is null or start_date is null or deadline_date <= start_date
  ),
  constraint opportunities_remote_modes check (not (is_remote and is_hybrid)),
  constraint opportunities_country_required check (is_remote or country is not null),
  constraint opportunities_any_field_alone check (
    not ('any_field' = any(fields_of_study)) or cardinality(fields_of_study) = 1
  ),
  constraint opportunities_nationality_rule_countries_check check (
    (nationality_rule <> 'only_listed' or cardinality(nationality_countries) > 0)
    and (nationality_rule <> 'excluded_listed' or cardinality(nationality_countries) > 0)
  ),
  constraint opportunities_age_range check (
    (age_min is null or age_min <= age_max or age_max is null)
    and (age_max is null or age_min is null or age_min <= age_max)
  ),
  constraint opportunities_gpa_pair check ((min_gpa is null) = (gpa_scale is null)),
  constraint opportunities_gpa_range check (
    min_gpa is null
    or (gpa_scale = 4 and min_gpa between 0 and 4)
    or (gpa_scale = 5 and min_gpa between 0 and 5)
    or (gpa_scale = 100 and min_gpa between 0 and 100)
  ),
  constraint opportunities_stipend_pair check ((stipend_amount is null) = (currency is null)),
  constraint opportunities_verified_has_date check (
    not is_verified or last_verified_at is not null
  )
);

comment on table public.opportunities is 'One row per listing (PROJECT_SPEC.md section 5).';

-- ---------------------------------------------------------------------------
-- set_uzbekistan_eligible(): the ONLY writer of the derived flag.
-- open_to_all -> true; only_listed -> UZ in the list; excluded_listed -> not.
-- ---------------------------------------------------------------------------
create or replace function public.set_uzbekistan_eligible()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.uzbekistan_eligible := case new.nationality_rule
    when 'open_to_all' then true
    when 'only_listed' then 'UZ' = any(coalesce(new.nationality_countries, '{}'::text[]))
    when 'excluded_listed' then not ('UZ' = any(coalesce(new.nationality_countries, '{}'::text[])))
    else false
  end;
  return new;
end;
$$;

create trigger opportunities_set_uzbekistan_eligible
before insert or update on public.opportunities
for each row execute function public.set_uzbekistan_eligible();

create trigger opportunities_set_updated_at
before update on public.opportunities
for each row execute function public.set_updated_at();

create table public.opportunity_translations (
  opportunity_id uuid not null references public.opportunities (id) on delete cascade,
  locale text not null check (locale in ('uz', 'ru', 'en')),
  title text not null check (length(trim(title)) between 1 and 200),
  short_summary text check (short_summary is null or length(trim(short_summary)) <= 400),
  description_md text,
  benefits text,
  how_to_apply text,
  primary key (opportunity_id, locale)
);

-- ---------------------------------------------------------------------------
-- Indexes (ARCHITECTURE.md section 5.3).
-- ---------------------------------------------------------------------------
create index opportunities_search_vector_idx
  on public.opportunities using gin (search_vector);

create index opportunities_search_text_trgm_idx
  on public.opportunities using gin (search_text extensions.gin_trgm_ops);

create index opportunities_education_levels_idx
  on public.opportunities using gin (education_levels);

create index opportunities_fields_of_study_idx
  on public.opportunities using gin (fields_of_study);

create index opportunities_status_deadline_idx
  on public.opportunities (status, deadline_date);

create index opportunities_type_idx on public.opportunities (type);
create index opportunities_country_idx on public.opportunities (country);
create index opportunities_funding_type_idx on public.opportunities (funding_type);
create index opportunities_featured_idx
  on public.opportunities (is_featured) where is_featured;
create index opportunities_organization_idx on public.opportunities (organization_id);

-- ---------------------------------------------------------------------------
-- Row Level Security (ARCHITECTURE.md section 5.5).
-- Guests and signed-in users read published and archived listings; drafts and
-- reported_hold rows are staff-only. Archived rows are reachable by direct link
-- but the search function keeps them out of lists (Stage 5).
-- ---------------------------------------------------------------------------
alter table public.organizations enable row level security;
alter table public.opportunities enable row level security;
alter table public.opportunity_translations enable row level security;

create policy organizations_public_read on public.organizations
  for select to anon
  using (
    exists (
      select 1
      from public.opportunities o
      where o.organization_id = organizations.id
        and o.status in ('published', 'archived')
    )
  );

create policy organizations_authenticated_read on public.organizations
  for select to authenticated
  using (
    public.is_staff()
    or exists (
      select 1
      from public.opportunities o
      where o.organization_id = organizations.id
        and o.status in ('published', 'archived')
    )
  );

create policy organizations_staff_write on public.organizations
  for all to authenticated
  using (public.is_staff())
  with check (public.is_staff());

create policy opportunities_public_read on public.opportunities
  for select to anon
  using (status in ('published', 'archived'));

create policy opportunities_authenticated_read on public.opportunities
  for select to authenticated
  using (status in ('published', 'archived') or public.is_staff());

create policy opportunities_staff_write on public.opportunities
  for all to authenticated
  using (public.is_staff())
  with check (public.is_staff());

create policy opportunity_translations_public_read on public.opportunity_translations
  for select to anon
  using (
    exists (
      select 1
      from public.opportunities o
      where o.id = opportunity_translations.opportunity_id
        and o.status in ('published', 'archived')
    )
  );

create policy opportunity_translations_authenticated_read on public.opportunity_translations
  for select to authenticated
  using (
    public.is_staff()
    or exists (
      select 1
      from public.opportunities o
      where o.id = opportunity_translations.opportunity_id
        and o.status in ('published', 'archived')
    )
  );

create policy opportunity_translations_staff_write on public.opportunity_translations
  for all to authenticated
  using (public.is_staff())
  with check (public.is_staff());

-- Table privileges. RLS still filters every row.
revoke all on public.organizations, public.opportunities, public.opportunity_translations
  from anon, authenticated;

grant select on public.organizations, public.opportunities, public.opportunity_translations
  to anon, authenticated;

grant insert, update, delete on public.organizations, public.opportunities,
  public.opportunity_translations to authenticated;

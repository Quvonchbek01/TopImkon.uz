-- 0009_locale_search.sql
-- Locale-aware search (ARCHITECTURE.md section 6) and the timezone-correct
-- archive rule (PROJECT_SPEC.md sections 4.7 and 4.8).
--
-- 0003 stored one mixed `search_vector`. ARCHITECTURE.md requires three
-- weighted vectors: Uzbek uses the `simple` parser, Russian `russian`, English
-- `english`. Title is weight A, organization B, summary C in each vector, and
-- the trigram `search_text` stays as the typo/partial-term fallback.


drop function if exists public.search_opportunities(jsonb);

drop trigger if exists opportunities_refresh_search on public.opportunities;
drop trigger if exists opportunity_translations_refresh_search on public.opportunity_translations;
drop trigger if exists organizations_refresh_search on public.organizations;

drop index if exists public.opportunities_search_vector_idx;

alter table public.opportunities drop column if exists search_vector;

alter table public.opportunities
  add column search_vector_uz tsvector,
  add column search_vector_ru tsvector,
  add column search_vector_en tsvector;

-- ---------------------------------------------------------------------------
-- One trigger target: recompute search_text and the three locale vectors.
-- unaccent() is not IMMUTABLE, so a trigger keeps the columns honest.
-- ---------------------------------------------------------------------------
create or replace function public.refresh_opportunity_search(p_opportunity_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_org text;
  v_slug text;
  v_city text;
  v_country text;
  v_region text;
  v_fields text;
  v_levels text;
  v_title_uz text;
  v_title_ru text;
  v_title_en text;
  v_summary_uz text;
  v_summary_ru text;
  v_summary_en text;
  v_text text;
  v_uz tsvector;
  v_ru tsvector;
  v_en tsvector;
begin
  select
    coalesce(o.name, ''),
    op.slug,
    coalesce(op.city, ''),
    coalesce(op.country, ''),
    coalesce(op.region, ''),
    array_to_string(op.fields_of_study, ' '),
    array_to_string(op.education_levels, ' '),
    coalesce(max(t.title) filter (where t.locale = 'uz'), ''),
    coalesce(max(t.title) filter (where t.locale = 'ru'), ''),
    coalesce(max(t.title) filter (where t.locale = 'en'), ''),
    coalesce(max(t.short_summary) filter (where t.locale = 'uz'), ''),
    coalesce(max(t.short_summary) filter (where t.locale = 'ru'), ''),
    coalesce(max(t.short_summary) filter (where t.locale = 'en'), '')
  into
    v_org, v_slug, v_city, v_country, v_region, v_fields, v_levels,
    v_title_uz, v_title_ru, v_title_en,
    v_summary_uz, v_summary_ru, v_summary_en
  from public.opportunities op
  left join public.organizations o on o.id = op.organization_id
  left join public.opportunity_translations t on t.opportunity_id = op.id
  where op.id = p_opportunity_id
  group by op.id, o.name;

  if not found then
    return;
  end if;

  v_text := lower(
    extensions.unaccent(
      concat_ws(
        ' ',
        v_slug, v_org, v_city, v_country, v_region, v_fields, v_levels,
        v_title_uz, v_title_ru, v_title_en,
        v_summary_uz, v_summary_ru, v_summary_en
      )
    )
  );

  v_uz := setweight(to_tsvector('simple', lower(extensions.unaccent(v_title_uz))), 'A')
    || setweight(to_tsvector('simple', lower(extensions.unaccent(v_org))), 'B')
    || setweight(to_tsvector('simple', lower(extensions.unaccent(v_summary_uz))), 'C');

  v_ru := setweight(to_tsvector('russian', v_title_ru), 'A')
    || setweight(to_tsvector('russian', v_org), 'B')
    || setweight(to_tsvector('russian', v_summary_ru), 'C');

  v_en := setweight(to_tsvector('english', v_title_en), 'A')
    || setweight(to_tsvector('english', v_org), 'B')
    || setweight(to_tsvector('english', v_summary_en), 'C');

  -- The IS DISTINCT FROM guard stops the update trigger from recursing: the
  -- second run computes the same values and updates zero rows.
  update public.opportunities
  set search_text = v_text,
      search_vector_uz = v_uz,
      search_vector_ru = v_ru,
      search_vector_en = v_en
  where id = p_opportunity_id
    and (
      search_text is distinct from v_text
      or search_vector_uz is distinct from v_uz
      or search_vector_ru is distinct from v_ru
      or search_vector_en is distinct from v_en
    );
end;
$$;

create or replace function public.trg_refresh_opportunity_search()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.refresh_opportunity_search(new.id);
  return new;
end;
$$;

create or replace function public.trg_refresh_translation_search()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    perform public.refresh_opportunity_search(old.opportunity_id);
    return old;
  end if;

  perform public.refresh_opportunity_search(new.opportunity_id);
  return new;
end;
$$;

create or replace function public.trg_refresh_organization_search()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  for v_id in
    select id from public.opportunities where organization_id = new.id
  loop
    perform public.refresh_opportunity_search(v_id);
  end loop;
  return new;
end;
$$;

create trigger opportunities_refresh_search
after insert or update of slug, organization_id, type, country, region, city,
  fields_of_study, education_levels
on public.opportunities
for each row execute function public.trg_refresh_opportunity_search();

create trigger opportunity_translations_refresh_search
after insert or update or delete on public.opportunity_translations
for each row execute function public.trg_refresh_translation_search();

create trigger organizations_refresh_search
after update of name on public.organizations
for each row execute function public.trg_refresh_organization_search();

create index opportunities_search_vector_uz_idx
  on public.opportunities using gin (search_vector_uz);
create index opportunities_search_vector_ru_idx
  on public.opportunities using gin (search_vector_ru);
create index opportunities_search_vector_en_idx
  on public.opportunities using gin (search_vector_en);

revoke all on function public.refresh_opportunity_search(uuid) from public;
revoke all on function public.trg_refresh_opportunity_search() from public;
revoke all on function public.trg_refresh_translation_search() from public;
revoke all on function public.trg_refresh_organization_search() from public;

-- ---------------------------------------------------------------------------
-- Uzbekistan eligibility is derived from the nationality rule, never stored
-- (PROJECT_SPEC.md section 5). `unknown` means not confirmed, so it is false.
-- ---------------------------------------------------------------------------
create or replace function public.is_uzbekistan_eligible(p_rule text, p_countries text[])
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case p_rule
    when 'open_to_all' then true
    when 'only_listed' then 'UZ' = any(coalesce(p_countries, '{}'::text[]))
    when 'excluded_listed' then not ('UZ' = any(coalesce(p_countries, '{}'::text[])))
    else false
  end;
$$;

comment on function public.is_uzbekistan_eligible(text, text[]) is
  'Derived Uzbekistan eligibility; `unknown` is intentionally false.';

revoke all on function public.is_uzbekistan_eligible(text, text[]) from public;
grant execute on function public.is_uzbekistan_eligible(text, text[]) to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- search_opportunities (first version; Stage 4 adds keyset pagination and
-- facets). SECURITY INVOKER so Row Level Security filters every row.
-- ---------------------------------------------------------------------------
create or replace function public.search_opportunities(p_params jsonb default '{}'::jsonb)
returns table (
  id uuid,
  slug text,
  type text,
  country text,
  region text,
  city text,
  is_remote boolean,
  is_hybrid boolean,
  funding_type text,
  deadline_type text,
  deadline_date date,
  deadline_month smallint,
  start_date date,
  duration_months int,
  education_levels text[],
  fields_of_study text[],
  is_verified boolean,
  is_featured boolean,
  is_demo boolean,
  saves_count int,
  views_count int,
  organization_name text,
  organization_logo_url text,
  uzbekistan_eligible boolean,
  title text,
  short_summary text,
  total_count bigint
)
language sql
stable
security invoker
set search_path = ''
as $$
  with params as (
    select
      nullif(trim(coalesce(p_params ->> 'query', '')), '') as query,
      extensions.unaccent(lower(nullif(trim(coalesce(p_params ->> 'query', '')), ''))) as query_norm,
      case
        when p_params ->> 'locale' in ('uz', 'ru', 'en') then p_params ->> 'locale'
        else 'uz'
      end as locale,
      least(greatest(coalesce((p_params ->> 'limit')::int, 20), 1), 100) as row_limit,
      greatest(coalesce((p_params ->> 'offset')::int, 0), 0) as row_offset,
      coalesce((p_params ->> 'include_expired')::boolean, false) as include_expired,
      coalesce((p_params ->> 'include_rolling')::boolean, true) as include_rolling,
      coalesce((p_params ->> 'remote_only')::boolean, false) as remote_only,
      coalesce((p_params ->> 'verified_only')::boolean, false) as verified_only,
      coalesce((p_params ->> 'featured_only')::boolean, false) as featured_only,
      coalesce(p_params ->> 'sort', 'deadline') as sort,
      (now() at time zone 'Asia/Tashkent')::date as today
  ),
  filtered as (
    select
      o.*,
      org.name as organization_name,
      org.logo_url as organization_logo_url,
      tr.title,
      tr.short_summary,
      public.is_uzbekistan_eligible(o.nationality_rule, o.nationality_countries) as uz_eligible,
      case
        when p.query is not null then greatest(
          ts_rank(o.search_vector_uz, websearch_to_tsquery('simple', p.query)),
          ts_rank(o.search_vector_ru, websearch_to_tsquery('russian', p.query)),
          ts_rank(o.search_vector_en, websearch_to_tsquery('english', p.query))
        )
        else 0
      end as rank
    from public.opportunities o
    cross join params p
    left join public.organizations org on org.id = o.organization_id
    left join lateral (
      select t.title, t.short_summary
      from public.opportunity_translations t
      where t.opportunity_id = o.id
      order by case t.locale when p.locale then 0 when 'en' then 1 else 2 end
      limit 1
    ) tr on true
    where o.status = 'published'
      and (
        p.include_expired
        or o.deadline_date is null
        or o.deadline_date >= p.today
      )
      and (
        p.include_rolling
        or o.deadline_type = 'fixed'
      )
      and (
        p.query is null
        or o.search_vector_uz @@ websearch_to_tsquery('simple', p.query)
        or o.search_vector_ru @@ websearch_to_tsquery('russian', p.query)
        or o.search_vector_en @@ websearch_to_tsquery('english', p.query)
        or o.search_text ilike '%' || p.query_norm || '%'
        or extensions.similarity(o.search_text, p.query_norm) > 0.25
      )
      and (
        not p.featured_only
        or o.is_featured
      )
      and (
        jsonb_typeof(p_params -> 'types') is distinct from 'array'
        or jsonb_array_length(p_params -> 'types') = 0
        or o.type in (select jsonb_array_elements_text(p_params -> 'types'))
      )
      and (
        jsonb_typeof(p_params -> 'education_levels') is distinct from 'array'
        or jsonb_array_length(p_params -> 'education_levels') = 0
        or o.education_levels && (
          select array_agg(value)
          from jsonb_array_elements_text(p_params -> 'education_levels') as value
        )
      )
      and (
        jsonb_typeof(p_params -> 'fields_of_study') is distinct from 'array'
        or jsonb_array_length(p_params -> 'fields_of_study') = 0
        or o.fields_of_study && (
          select array_agg(value)
          from jsonb_array_elements_text(p_params -> 'fields_of_study') as value
        )
      )
      and (
        jsonb_typeof(p_params -> 'countries') is distinct from 'array'
        or jsonb_array_length(p_params -> 'countries') = 0
        or o.country in (select jsonb_array_elements_text(p_params -> 'countries'))
      )
      and (
        jsonb_typeof(p_params -> 'regions') is distinct from 'array'
        or jsonb_array_length(p_params -> 'regions') = 0
        or o.region in (select jsonb_array_elements_text(p_params -> 'regions'))
      )
      and (
        jsonb_typeof(p_params -> 'funding_types') is distinct from 'array'
        or jsonb_array_length(p_params -> 'funding_types') = 0
        or o.funding_type in (select jsonb_array_elements_text(p_params -> 'funding_types'))
      )
      and (
        p.remote_only is false
        or o.is_remote
        or o.is_hybrid
      )
      and (
        p.verified_only is false
        or o.is_verified
      )
      and (
        nullif(p_params ->> 'deadline_from', '') is null
        or o.deadline_date >= (p_params ->> 'deadline_from')::date
      )
      and (
        nullif(p_params ->> 'deadline_to', '') is null
        or o.deadline_date <= (p_params ->> 'deadline_to')::date
      )
      and (
        nullif(p_params ->> 'duration_min_months', '') is null
        or o.duration_months >= (p_params ->> 'duration_min_months')::int
      )
      and (
        nullif(p_params ->> 'duration_max_months', '') is null
        or o.duration_months <= (p_params ->> 'duration_max_months')::int
      )
  )
  select
    f.id,
    f.slug,
    f.type,
    f.country,
    f.region,
    f.city,
    f.is_remote,
    f.is_hybrid,
    f.funding_type,
    f.deadline_type,
    f.deadline_date,
    f.deadline_month,
    f.start_date,
    f.duration_months,
    f.education_levels,
    f.fields_of_study,
    f.is_verified,
    f.is_featured,
    f.is_demo,
    f.saves_count,
    f.views_count,
    f.organization_name,
    f.organization_logo_url,
    f.uz_eligible,
    f.title,
    f.short_summary,
    count(*) over () as total_count
  from filtered f
  cross join params p
  order by
    case when p.sort = 'newest' then f.created_at end desc nulls last,
    case when p.sort = 'popular' then f.saves_count end desc nulls last,
    case when p.sort = 'relevance' then f.rank end desc nulls last,
    case when p.sort = 'deadline' then f.deadline_date end asc nulls last,
    f.deadline_date asc nulls last,
    f.created_at desc,
    f.id asc
  limit (select row_limit from params)
  offset (select row_offset from params);
$$;

comment on function public.search_opportunities(jsonb) is
  'Stage 2 search: locale vectors + trigram, taxonomy filters, sort, offset pagination, total count.';

revoke all on function public.search_opportunities(jsonb) from public;
grant execute on function public.search_opportunities(jsonb) to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- archive_expired(): seven full Asia/Tashkent calendar days after a fixed
-- deadline. The deadline day itself is inclusive (PROJECT_SPEC.md section 7).
-- ---------------------------------------------------------------------------
create or replace function public.archive_expired()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  update public.opportunities
  set status = 'archived'
  where status = 'published'
    and deadline_type = 'fixed'
    and deadline_date < (now() at time zone 'Asia/Tashkent')::date - 7;

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

comment on function public.archive_expired() is
  'Archives published fixed-deadline listings after seven full Asia/Tashkent calendar days.';

revoke all on function public.archive_expired() from public;
grant execute on function public.archive_expired() to service_role;

-- Backfill rows that existed before the locale vectors were introduced.
select public.refresh_opportunity_search(o.id) from public.opportunities o;


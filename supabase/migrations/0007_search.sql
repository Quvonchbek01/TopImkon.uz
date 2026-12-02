-- 0007_search.sql
-- Search backend: Uzbek normalization, the maintained search columns and the
-- final `search_opportunities` RPC (PROJECT_SPEC.md section 8,
-- ARCHITECTURE.md section 6).
--
-- Design notes:
-- * `search_text` keeps one canonical, unaccented copy of every searchable
--   field. It is used by the trigram index and by typo-tolerant matching.
-- * `search_vector` keeps weighted tsvectors for the English, Russian and
--   simple (Uzbek) configurations. `simple` is used for Uzbek because Postgres
--   has no Uzbek dictionary.
-- * `normalize_uz` maps both Uzbek Latin spellings (oʻ/gʻ/sh/ch and ö/ğ/ş/ç)
--   to one form. `search_key` additionally removes the remaining apostrophes
--   and unaccents the text, so "ozbekiston" and "oʻzbekiston" converge.
-- * Archived rows are never returned. Closed rows are hidden unless the caller
--   asks for them, and rows older than the seven-day grace period are treated
--   as archived even if the cron job has not run yet.

-- ---------------------------------------------------------------------------
-- normalize_uz(): one canonical Uzbek spelling (ARCHITECTURE.md section 6).
-- Apostrophe variants are first folded to ASCII, then oʻ/gʻ/sh/ch are mapped
-- to ö/ğ/ş/ç. Foreign names are changed by this search-only function; display
-- text is never rewritten.
-- ---------------------------------------------------------------------------
create or replace function public.normalize_uz(value text)
returns text
language sql
immutable
set search_path = ''
as $$
  select trim(
    regexp_replace(
      replace(
        replace(
          replace(
            replace(
              regexp_replace(
                lower(value),
                '[ʻʼ‘’`′]',
                chr(39),
                'g'
              ),
              'o''',
              'ö'
            ),
            'g''',
            'ğ'
          ),
          'sh',
          'ş'
        ),
        'ch',
        'ç'
      ),
      '[[:space:]]+',
      ' ',
      'g'
    )
  );
$$;

comment on function public.normalize_uz(text) is
  'Maps both Uzbek Latin spellings to the new alphabet (ö ğ ş ç) for search only.';

-- ---------------------------------------------------------------------------
-- search_key(): the exact value stored in search_text and applied to queries.
-- Removing the remaining apostrophe makes "ma’lumot" and "malumot" equal;
-- unaccent makes "özbekiston", "oʻzbekiston" and "ozbekiston" equal too.
-- ---------------------------------------------------------------------------
create or replace function public.search_key(value text)
returns text
language sql
stable
set search_path = ''
as $$
  select trim(
    regexp_replace(
      translate(
        extensions.unaccent(replace(public.normalize_uz(value), chr(39), '')),
        'öğşç',
        'ogsc'
      ),
      '[[:space:]]+',
      ' ',
      'g'
    )
  );
$$;

comment on function public.search_key(text) is
  'Canonical lower/unaccented search form used for indexed text and for every query.';

-- ---------------------------------------------------------------------------
-- Country and field names. The database stores ISO codes and taxonomy slugs;
-- search still has to find "Germany" or "informatika". The lists cover
-- Uzbekistan, Central Asia and the usual study destinations (the same list the
-- profile picker uses) plus the values present in the seed.
-- ---------------------------------------------------------------------------
create or replace function public.country_search_names(code text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case upper(coalesce(code, ''))
    when 'UZ' then 'Uzbekistan Узбекистан Özbekiston'
    when 'KZ' then 'Kazakhstan Казахстан Qozoğiston'
    when 'KG' then 'Kyrgyzstan Кыргызстан Qırğıziston'
    when 'TJ' then 'Tajikistan Таджикистан Tojikiston'
    when 'TM' then 'Turkmenistan Туркменистан Türkmenistan'
    when 'AZ' then 'Azerbaijan Азербайджан Ozarbayjon'
    when 'GE' then 'Georgia Грузия Gruziya'
    when 'AM' then 'Armenia Армения Armaniston'
    when 'TR' then 'Türkiye Turkey Турция Türkiye'
    when 'AE' then 'United Arab Emirates UAE ОАЭ Birlashgan Arab Amirliklari'
    when 'QA' then 'Qatar Катар Qatar'
    when 'SA' then 'Saudi Arabia Саудовская Аравия Saudiya Arabistoni'
    when 'US' then 'United States USA США AQSh Amerika Qoşma Ştatlari'
    when 'CA' then 'Canada Канада Kanada'
    when 'GB' then 'United Kingdom UK Великобритания Buyuk Britaniya'
    when 'IE' then 'Ireland Ирландия Irlandiya'
    when 'DE' then 'Germany Германия Germaniya'
    when 'FR' then 'France Франция Fransiya'
    when 'NL' then 'Netherlands Нидерланды Niderlandiya'
    when 'BE' then 'Belgium Бельгия Belgiya'
    when 'CH' then 'Switzerland Швейцария Şveytsariya'
    when 'AT' then 'Austria Австрия Avstriya'
    when 'SE' then 'Sweden Швеция Şvetsiya'
    when 'NO' then 'Norway Норвегия Norvegiya'
    when 'FI' then 'Finland Финляндия Finlyandiya'
    when 'DK' then 'Denmark Дания Daniya'
    when 'IT' then 'Italy Италия Italiya'
    when 'ES' then 'Spain Испания Ispaniya'
    when 'PT' then 'Portugal Португалия Portugaliya'
    when 'PL' then 'Poland Польша Polşa'
    when 'CZ' then 'Czechia Чехия Çexiya'
    when 'HU' then 'Hungary Венгрия Vengriya'
    when 'GR' then 'Greece Греция Gretsiya'
    when 'RU' then 'Russia Россия Rossiya'
    when 'UA' then 'Ukraine Украина Ukraina'
    when 'JP' then 'Japan Япония Yaponiya'
    when 'KR' then 'South Korea Korea Южная Корея Janubiy Koreya'
    when 'CN' then 'China Китай Xitoy'
    when 'SG' then 'Singapore Сингапур Singapur'
    when 'MY' then 'Malaysia Малайзия Malayziya'
    when 'IN' then 'India Индия Hindiston'
    when 'AU' then 'Australia Австралия Avstraliya'
    when 'NZ' then 'New Zealand Новая Зеландия Yangi Zelandiya'
    when 'BR' then 'Brazil Бразилия Braziliya'
    when 'MX' then 'Mexico Мексика Meksika'
    when 'CL' then 'Chile Чили Çili'
    when 'ZA' then 'South Africa Южная Африка Janubiy Afrika'
    when 'KE' then 'Kenya Кения Keniya'
    when 'EG' then 'Egypt Египет Misr'
    else coalesce(upper(code), '')
  end;
$$;

comment on function public.country_search_names(text) is
  'Searchable country names (uz/ru/en) for an ISO code.';

create or replace function public.field_search_names(fields text[])
returns text
language sql
immutable
set search_path = ''
as $$
  select coalesce(
    string_agg(
      case field
        when 'computer_science_it' then 'Computer Science IT Информатика ИТ Kompyuter fanlari IT'
        when 'engineering' then 'Engineering Инженерия Muhandislik'
        when 'business_economics' then 'Business Economics Бизнес экономика Biznes iqtisodiyot'
        when 'finance' then 'Finance Финансы Moliya'
        when 'law' then 'Law Право Huquq'
        when 'medicine_health' then 'Medicine Health Медицина Tibbiyot soğliq'
        when 'natural_sciences' then 'Natural Sciences Естественные науки Tabiiy fanlar'
        when 'math_statistics' then 'Mathematics Statistics Математика Matematika statistika'
        when 'social_sciences' then 'Social Sciences Социальные науки Ijtimoiy fanlar'
        when 'humanities_languages' then 'Humanities Languages Гуманитарные науки Gumanitar tillar'
        when 'arts_design' then 'Arts Design Искусство дизайн San’at dizayn'
        when 'education' then 'Education Образование Ta’lim'
        when 'agriculture_environment' then 'Agriculture Environment Сельское хозяйство Qishloq xöjaligi ekologiya'
        when 'architecture_urban' then 'Architecture Urban Архитектура Arxitektura şahar'
        when 'journalism_media' then 'Journalism Media Журналистика Jurnalistika media'
        when 'public_policy_ir' then 'Public Policy International Relations Политология Davlat siyosati xalqaro'
        when 'energy_climate' then 'Energy Climate Энергетика климат Energetika iqlim'
        when 'any_field' then 'Any Field Любая сфера Har qanday soha'
        else replace(field, '_', ' ')
      end,
      ' '
    ),
    ''
  )
  from unnest(coalesce(fields, '{}'::text[])) as field;
$$;

comment on function public.field_search_names(text[]) is
  'Searchable field names (uz/ru/en) for taxonomy slugs.';

-- ---------------------------------------------------------------------------
-- build/refresh the search columns. The function runs BEFORE INSERT/UPDATE so
-- it can see the organization and translations that already exist. A
-- translation or organization change nulls search_text, which forces this
-- trigger to rebuild it.
-- ---------------------------------------------------------------------------
create or replace function public.refresh_opportunity_search()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_changed boolean;
  v_org text;
  v_common text;
  v_uz_title text;
  v_uz_summary text;
  v_ru_title text;
  v_ru_summary text;
  v_en_title text;
  v_en_summary text;
begin
  if tg_op = 'UPDATE' then
    v_changed :=
      new.organization_id is distinct from old.organization_id
      or new.slug is distinct from old.slug
      or new.type is distinct from old.type
      or new.country is distinct from old.country
      or new.region is distinct from old.region
      or new.city is distinct from old.city
      or new.education_levels is distinct from old.education_levels
      or new.fields_of_study is distinct from old.fields_of_study
      or new.funding_type is distinct from old.funding_type;

    if not v_changed and new.search_text is not null then
      return new;
    end if;
  end if;

  select name into v_org
  from public.organizations
  where id = new.organization_id;

  select
    max(title) filter (where locale = 'uz'),
    max(short_summary) filter (where locale = 'uz'),
    max(title) filter (where locale = 'ru'),
    max(short_summary) filter (where locale = 'ru'),
    max(title) filter (where locale = 'en'),
    max(short_summary) filter (where locale = 'en')
  into v_uz_title, v_uz_summary, v_ru_title, v_ru_summary, v_en_title, v_en_summary
  from public.opportunity_translations
  where opportunity_id = new.id;

  v_common := concat_ws(
    ' ',
    v_org,
    new.slug,
    replace(new.type, '_', ' '),
    replace(new.funding_type, '_', ' '),
    new.city,
    new.country,
    public.country_search_names(new.country),
    new.region,
    array_to_string(new.education_levels, ' '),
    array_to_string(new.fields_of_study, ' '),
    replace(array_to_string(new.fields_of_study, ' '), '_', ' '),
    public.field_search_names(new.fields_of_study)
  );

  new.search_text := public.search_key(
    concat_ws(' ', v_common, v_uz_title, v_uz_summary, v_ru_title, v_ru_summary, v_en_title, v_en_summary)
  );

  new.search_vector :=
    setweight(to_tsvector('simple', public.search_key(coalesce(v_uz_title, ''))), 'A')
    || setweight(to_tsvector('simple', public.search_key(v_common)), 'B')
    || setweight(to_tsvector('simple', public.search_key(coalesce(v_uz_summary, ''))), 'C')
    || setweight(to_tsvector('russian', public.search_key(coalesce(v_ru_title, ''))), 'A')
    || setweight(to_tsvector('russian', public.search_key(coalesce(v_ru_summary, ''))), 'C')
    || setweight(to_tsvector('english', public.search_key(coalesce(v_en_title, ''))), 'A')
    || setweight(to_tsvector('english', public.search_key(coalesce(v_en_summary, ''))), 'C');

  return new;
end;
$$;

comment on function public.refresh_opportunity_search() is
  'Rebuilds search_text and the weighted search_vector for one listing.';

create trigger opportunities_refresh_search
before insert or update on public.opportunities
for each row execute function public.refresh_opportunity_search();

create or replace function public.refresh_translation_search()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_opportunity_id uuid;
begin
  if tg_op = 'DELETE' then
    v_opportunity_id := old.opportunity_id;
  else
    v_opportunity_id := new.opportunity_id;
  end if;

  update public.opportunities
  set search_text = null
  where id = v_opportunity_id;

  return null;
end;
$$;

create trigger opportunity_translations_refresh_search
after insert or update or delete on public.opportunity_translations
for each row execute function public.refresh_translation_search();

create or replace function public.refresh_organization_search()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.opportunities
  set search_text = null
  where organization_id = new.id;

  return null;
end;
$$;

create trigger organizations_refresh_search
after update of name on public.organizations
for each row execute function public.refresh_organization_search();

-- Backfill the listings that already exist (seed data and any local rows).
update public.opportunities
set search_text = null;

-- ---------------------------------------------------------------------------
-- Small input helpers. They make the RPC robust against direct API calls and
-- keep empty arrays meaning "no filter".
-- ---------------------------------------------------------------------------
create or replace function public.jsonb_text_array(p jsonb, key text)
returns text[]
language sql
immutable
set search_path = ''
as $$
  select case
    when p is null or jsonb_typeof(p -> key) is distinct from 'array' then null
    else nullif(array(select jsonb_array_elements_text(p -> key)), '{}'::text[])
  end;
$$;

-- The caller's own profile row, readable even by anon (returns no rows then).
-- SECURITY DEFINER is needed because `profiles` is not readable by anon.
create or replace function public.current_profile_for_search()
returns table (education_level text, citizenship text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.education_level, p.citizenship
  from public.profiles p
  where p.user_id = (select auth.uid());
$$;

comment on function public.current_profile_for_search() is
  'The current user''s education level and citizenship for the coarse eligibility pre-filter.';

revoke all on function public.current_profile_for_search() from public;
revoke all on function public.current_profile_for_search() from anon;
grant execute on function public.current_profile_for_search() to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- search_matches(): the single source of the 10 MVP filters and the lifecycle.
-- `skip` lets the facet queries exclude exactly one filter group. It is a plain
-- SQL function so the trigram and GIN indexes can be used.
-- ---------------------------------------------------------------------------
create or replace function public.search_matches(params jsonb, skip text default null)
returns setof public.opportunities
language sql
stable
security invoker
set search_path = ''
as $$
  with p as (
    select
      nullif(public.search_key(params ->> 'q'), '') as qkey,
      public.jsonb_text_array(params, 'types') as types,
      public.jsonb_text_array(params, 'education_levels') as levels,
      public.jsonb_text_array(params, 'fields') as fields,
      public.jsonb_text_array(params, 'countries') as countries,
      public.jsonb_text_array(params, 'regions') as regions,
      public.jsonb_text_array(params, 'funding') as funding,
      public.jsonb_text_array(params, 'modes') as modes,
      nullif(params ->> 'deadline', '') as deadline,
      case
        when coalesce(params ->> 'deadline_from', '') ~ '^\d{4}-\d{2}-\d{2}$'
          then (params ->> 'deadline_from')::date
      end as deadline_from,
      case
        when coalesce(params ->> 'deadline_to', '') ~ '^\d{4}-\d{2}-\d{2}$'
          then (params ->> 'deadline_to')::date
      end as deadline_to,
      nullif(params ->> 'language_test', '') as language_test,
      case
        when coalesce(params ->> 'language_score', '') ~ '^\d+(\.\d+)?$'
          then (params ->> 'language_score')::numeric
      end as language_score,
      coalesce(
        case
          when params ->> 'include_closed' in ('true', 'false')
            then (params ->> 'include_closed')::boolean
        end,
        false
      ) as include_closed,
      coalesce(
        case
          when params ->> 'eligible_only' in ('true', 'false')
            then (params ->> 'eligible_only')::boolean
        end,
        false
      ) as eligible_only,
      coalesce(
        case
          when params ->> 'verified_only' in ('true', 'false')
            then (params ->> 'verified_only')::boolean
        end,
        false
      ) as verified_only,
      (now() at time zone 'Asia/Tashkent')::date as today
  )
  select o.*
  from public.opportunities o
  cross join p
  where o.status = 'published'
    and case
      when p.include_closed then
        o.deadline_type <> 'fixed' or o.deadline_date >= p.today - 7
      else
        o.deadline_type <> 'fixed' or o.deadline_date >= p.today
    end
    and (
      p.qkey is null
      or o.search_vector @@ websearch_to_tsquery('simple', p.qkey)
      or o.search_vector @@ websearch_to_tsquery('english', p.qkey)
      or o.search_vector @@ websearch_to_tsquery('russian', p.qkey)
      or o.search_text operator(extensions.%>) p.qkey
    )
    and (
      skip is not distinct from 'types'
      or p.types is null
      or o.type = any (p.types)
    )
    and (
      skip is not distinct from 'education_levels'
      or p.levels is null
      or cardinality(o.education_levels) = 0
      or o.education_levels && p.levels
    )
    and (
      skip is not distinct from 'fields'
      or p.fields is null
      or cardinality(o.fields_of_study) = 0
      or 'any_field' = any (o.fields_of_study)
      or o.fields_of_study && p.fields
    )
    and (
      -- Country and region form one OR-group, but each facet can exclude its
      -- own half and still honour the other half.
      (skip is not distinct from 'countries' and (p.regions is null or o.region = any (p.regions)))
      or (skip is not distinct from 'regions' and (p.countries is null or o.country = any (p.countries)))
      or (
        skip is distinct from 'countries'
        and skip is distinct from 'regions'
        and (
          (p.countries is null and p.regions is null)
          or (p.countries is not null and o.country = any (p.countries))
          or (p.regions is not null and o.region = any (p.regions))
        )
      )
    )
    and (
      skip is not distinct from 'funding'
      or p.funding is null
      or o.funding_type = any (p.funding)
    )
    and (
      p.deadline is null
      or (p.deadline = 'rolling' and o.deadline_type = 'rolling')
      or (
        p.deadline = 'week'
        and o.deadline_type = 'fixed'
        and o.deadline_date between p.today and p.today + 7
      )
      or (
        p.deadline = 'month'
        and o.deadline_type = 'fixed'
        and o.deadline_date between p.today and p.today + 30
      )
      or (
        p.deadline = 'three_months'
        and o.deadline_type = 'fixed'
        and o.deadline_date between p.today and p.today + 90
      )
      or (
        p.deadline = 'custom'
        and o.deadline_type = 'fixed'
        and o.deadline_date between p.deadline_from and p.deadline_to
      )
    )
    and (
      p.language_test is null
      or (
        p.language_test = 'none'
        and (
          jsonb_array_length(o.language_requirements) = 0
          or o.language_requirements @> '[{"test":"none"}]'::jsonb
        )
      )
      or (
        p.language_test <> 'none'
        and (
          jsonb_array_length(o.language_requirements) = 0
          or o.language_requirements @> '[{"test":"none"}]'::jsonb
          or exists (
            select 1
            from jsonb_array_elements(o.language_requirements) as requirement
            where requirement ->> 'test' = p.language_test
              and (
                p.language_score is null
                or coalesce((requirement ->> 'min_score')::numeric, 0) <= p.language_score
              )
          )
        )
      )
    )
    and (
      skip is not distinct from 'modes'
      or p.modes is null
      or ('remote' = any (p.modes) and o.is_remote)
      or ('hybrid' = any (p.modes) and o.is_hybrid)
      or ('onsite' = any (p.modes) and not o.is_remote and not o.is_hybrid)
    )
    and (
      not p.eligible_only
      or not exists (select 1 from public.current_profile_for_search())
      or exists (
        select 1
        from public.current_profile_for_search() as profile
        where (
          profile.education_level is null
          or cardinality(o.education_levels) = 0
          or profile.education_level = any (o.education_levels)
        )
        and (
          profile.citizenship is null
          or o.nationality_rule = 'open_to_all'
          or (
            o.nationality_rule = 'only_listed'
            and profile.citizenship = any (o.nationality_countries)
          )
          or (
            o.nationality_rule = 'excluded_listed'
            and not (profile.citizenship = any (o.nationality_countries))
          )
        )
      )
    )
    and (
      skip is not distinct from 'verified'
      or not p.verified_only
      or o.is_verified
    );
$$;

comment on function public.search_matches(jsonb, text) is
  'Lifecycle + 10 MVP filter matches; `skip` omits one facet group.';

revoke all on function public.search_matches(jsonb, text) from public;
grant execute on function public.search_matches(jsonb, text) to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- search_opportunities(): rows + total + facet counts + keyset cursor.
-- ---------------------------------------------------------------------------
create or replace function public.search_opportunities(params jsonb)
returns jsonb
language plpgsql
stable
security invoker
set search_path = ''
as $$
declare
  v_rows jsonb;
  v_has_more boolean;
  v_next_cursor jsonb;
  v_total int;
  v_facets jsonb;
begin
  with p as (
    select
      case
        when coalesce(params ->> 'limit', '') ~ '^[0-9]+$'
          then least(greatest((params ->> 'limit')::int, 1), 50)
        else 20
      end as lim,
      case
        when params ->> 'sort' in ('deadline', 'newest', 'saved')
          then params ->> 'sort'
        else 'deadline'
      end as sort,
      case
        when jsonb_typeof(params -> 'cursor') = 'object' then params -> 'cursor'
        else '{}'::jsonb
      end as cur
  ),
  parsed as (
    select
      p.lim,
      p.sort,
      case
        when coalesce(p.cur ->> 'd', '') ~ '^\d{4}-\d{2}-\d{2}$'
          then (p.cur ->> 'd')::date
      end as c_d,
      case
        when coalesce(p.cur ->> 'c', '') ~ '^\d{4}-\d{2}-\d{2}T'
          then (p.cur ->> 'c')::timestamptz
      end as c_c,
      case
        when coalesce(p.cur ->> 's', '') ~ '^\d+$'
          then (p.cur ->> 's')::int
      end as c_s,
      case
        when coalesce(p.cur ->> 'i', '') ~ '^[0-9a-fA-F-]{36}$'
          then (p.cur ->> 'i')::uuid
      end as c_i
    from p
  ),
  candidates as (
    select o.*, coalesce(o.deadline_date, date '9999-12-31') as sort_deadline
    from public.search_matches(params, null) o
    cross join parsed p
    where (
      p.sort <> 'deadline'
      or p.c_d is null
      or p.c_c is null
      or p.c_i is null
      or coalesce(o.deadline_date, date '9999-12-31') > p.c_d
      or (
        coalesce(o.deadline_date, date '9999-12-31') = p.c_d
        and (o.created_at < p.c_c or (o.created_at = p.c_c and o.id < p.c_i))
      )
    )
    and (
      p.sort <> 'saved'
      or p.c_s is null
      or p.c_c is null
      or p.c_i is null
      or o.saves_count < p.c_s
      or (
        o.saves_count = p.c_s
        and (o.created_at < p.c_c or (o.created_at = p.c_c and o.id < p.c_i))
      )
    )
    and (
      p.sort <> 'newest'
      or p.c_c is null
      or p.c_i is null
      or o.created_at < p.c_c
      or (o.created_at = p.c_c and o.id < p.c_i)
    )
    order by
      case when p.sort = 'deadline' then coalesce(o.deadline_date, date '9999-12-31') end asc nulls last,
      case when p.sort = 'saved' then o.saves_count end desc nulls last,
      o.created_at desc,
      o.id desc
    limit (select lim + 1 from parsed)
  ),
  page as (
    select c.*
    from candidates c
    cross join parsed p
    order by
      case when p.sort = 'deadline' then c.sort_deadline end asc nulls last,
      case when p.sort = 'saved' then c.saves_count end desc nulls last,
      c.created_at desc,
      c.id desc
    limit (select lim from parsed)
  ),
  page_rows as (
    select
      o.sort_deadline,
      o.created_at,
      o.saves_count,
      o.id,
      jsonb_build_object(
        'id', o.id,
        'slug', o.slug,
        'type', o.type,
        'country', o.country,
        'region', o.region,
        'city', o.city,
        'is_remote', o.is_remote,
        'is_hybrid', o.is_hybrid,
        'funding_type', o.funding_type,
        'deadline_type', o.deadline_type,
        'deadline_date', o.deadline_date,
        'start_date', o.start_date,
        'duration_months', o.duration_months,
        'education_levels', to_jsonb(o.education_levels),
        'fields_of_study', to_jsonb(o.fields_of_study),
        'language_requirements', o.language_requirements,
        'is_verified', o.is_verified,
        'is_featured', o.is_featured,
        'is_demo', o.is_demo,
        'saves_count', o.saves_count,
        'views_count', o.views_count,
        'uzbekistan_eligible', o.uzbekistan_eligible,
        'created_at', o.created_at,
        'organization', jsonb_build_object(
          'name', org.name,
          'logo_url', org.logo_url,
          'website', org.website
        ),
        'translations', coalesce(tr.translations, '{}'::jsonb)
      ) as row_json
    from page o
    join public.organizations org on org.id = o.organization_id
    left join lateral (
      select jsonb_object_agg(
        t.locale,
        jsonb_build_object('title', t.title, 'short_summary', t.short_summary)
      ) as translations
      from public.opportunity_translations t
      where t.opportunity_id = o.id
    ) tr on true
  )
  select
    coalesce(
      (
        select jsonb_agg(
          page_row.row_json
          order by
            case when p.sort = 'deadline' then page_row.sort_deadline end asc nulls last,
            case when p.sort = 'saved' then page_row.saves_count end desc nulls last,
            page_row.created_at desc,
            page_row.id desc
        )
        from page_rows page_row
        cross join p
      ),
      '[]'::jsonb
    ),
    (select count(*) > (select lim from p) from candidates),
    (
      select jsonb_build_object(
        'd', to_char(page_row.sort_deadline, 'YYYY-MM-DD'),
        'c', page_row.created_at,
        's', page_row.saves_count,
        'i', page_row.id
      )
      from page_rows page_row
      cross join p
      order by
        case when p.sort = 'deadline' then page_row.sort_deadline end desc nulls first,
        case when p.sort = 'saved' then page_row.saves_count end asc nulls first,
        page_row.created_at asc,
        page_row.id asc
      limit 1
    )
  into v_rows, v_has_more, v_next_cursor;

  select count(*) into v_total
  from public.search_matches(params, null);

  select jsonb_build_object(
    'types', coalesce(
      (
        select jsonb_object_agg(f.value, f.n)
        from (
          select m.type as value, count(*)::int as n
          from public.search_matches(params, 'types') m
          group by m.type
        ) f
      ),
      '{}'::jsonb
    ),
    'education_levels', coalesce(
      (
        select jsonb_object_agg(f.value, f.n)
        from (
          select u.value, count(distinct m.id)::int as n
          from public.search_matches(params, 'education_levels') m
          cross join lateral unnest(m.education_levels) as u(value)
          group by u.value
        ) f
      ),
      '{}'::jsonb
    ),
    'fields', coalesce(
      (
        select jsonb_object_agg(f.value, f.n)
        from (
          select u.value, count(distinct m.id)::int as n
          from public.search_matches(params, 'fields') m
          cross join lateral unnest(m.fields_of_study) as u(value)
          group by u.value
        ) f
      ),
      '{}'::jsonb
    ),
    'countries', coalesce(
      (
        select jsonb_object_agg(f.value, f.n)
        from (
          select m.country as value, count(*)::int as n
          from public.search_matches(params, 'countries') m
          where m.country is not null
          group by m.country
        ) f
      ),
      '{}'::jsonb
    ),
    'regions', coalesce(
      (
        select jsonb_object_agg(f.value, f.n)
        from (
          select m.region as value, count(*)::int as n
          from public.search_matches(params, 'regions') m
          where m.region is not null
          group by m.region
        ) f
      ),
      '{}'::jsonb
    ),
    'funding', coalesce(
      (
        select jsonb_object_agg(f.value, f.n)
        from (
          select m.funding_type as value, count(*)::int as n
          from public.search_matches(params, 'funding') m
          group by m.funding_type
        ) f
      ),
      '{}'::jsonb
    ),
    'modes', coalesce(
      (
        select jsonb_object_agg(f.value, f.n)
        from (
          select
            case
              when m.is_remote then 'remote'
              when m.is_hybrid then 'hybrid'
              else 'onsite'
            end as value,
            count(*)::int as n
          from public.search_matches(params, 'modes') m
          group by 1
        ) f
      ),
      '{}'::jsonb
    ),
    'verified', (
      select count(*)::int
      from public.search_matches(params, 'verified') m
      where m.is_verified
    )
  ) into v_facets;

  return jsonb_build_object(
    'rows', v_rows,
    'total', v_total,
    'facets', v_facets,
    'next_cursor', case when v_has_more then v_next_cursor else null end
  );
end;
$$;

comment on function public.search_opportunities(jsonb) is
  'Search rows, total, facet counts and a keyset cursor (PROJECT_SPEC.md section 8).';

revoke all on function public.search_opportunities(jsonb) from public;
grant execute on function public.search_opportunities(jsonb) to anon, authenticated, service_role;

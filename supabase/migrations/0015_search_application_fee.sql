-- 0015_search_application_fee.sql
-- Adds the "Application fee" filter to `search_matches()` (PROJECT_SPEC.md
-- section 8). The filter uses the `application_fee` column added in 0014.
--
-- `search_opportunities(params jsonb)` passes the whole `params` object through
-- to `search_matches`, so only this function needs to change. This file is a
-- copy of the 0011 definition with one extra predicate.
--
-- Decision (PROJECT_SPEC.md section 18): the owner asked for an application-fee
-- filter on Explore. The MVP schema had no such column, so 0014 adds one
-- (`0` = no fee). Existing listings default to `0` until an editor fills it in.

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
      nullif(params ->> 'application_fee', '') as application_fee,
      public.jsonb_text_array(params, 'modes') as modes,
      -- null = no id restriction; '{}' = no rows at all (an empty saved list).
      case
        when params ? 'ids' and jsonb_typeof(params -> 'ids') = 'array'
          then array(
            select (value)::uuid
            from jsonb_array_elements_text(params -> 'ids') as value
            where value ~ '^[0-9a-fA-F-]{36}$'
          )
      end as ids,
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
    and (
      p.ids is null
      or (cardinality(p.ids) > 0 and o.id = any (p.ids))
    )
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
      p.application_fee is null
      or (p.application_fee = 'no_fee' and o.application_fee = 0)
      or (p.application_fee = 'has_fee' and o.application_fee > 0)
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
  'Lifecycle + MVP filter matches; `skip` omits one facet group; `ids` restricts to a list; `application_fee` filters the fee.';

revoke all on function public.search_matches(jsonb, text) from public;
grant execute on function public.search_matches(jsonb, text) to anon, authenticated, service_role;

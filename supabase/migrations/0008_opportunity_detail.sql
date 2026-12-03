-- 0008_opportunity_detail.sql
-- Extends `search_opportunities` so the card and detail page can run the
-- TypeScript eligibility engine client-side (PROJECT_SPEC.md section 7,
-- Stage 7). The RPC now returns the nationality, GPA and age fields that
-- `checkEligibility` needs, without changing any search semantics.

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
        'nationality_rule', o.nationality_rule,
        'nationality_countries', to_jsonb(o.nationality_countries),
        'min_gpa', o.min_gpa,
        'gpa_scale', o.gpa_scale,
        'age_min', o.age_min,
        'age_max', o.age_max,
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

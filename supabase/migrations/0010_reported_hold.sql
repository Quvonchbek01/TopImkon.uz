-- 0010_reported_hold.sql
-- Three open reports on one listing take it off the public site
-- (PROJECT_SPEC.md section 11, Stage 8). The rule lives in a trigger so it
-- holds however a report is inserted (app, admin script, future import).

alter table public.opportunities
  drop constraint opportunities_status_check;

alter table public.opportunities
  add constraint opportunities_status_check check (
    status in ('draft', 'published', 'reported_hold', 'archived')
  );

comment on column public.opportunities.status is
  'draft | published | reported_hold (3+ open reports, hidden until staff review) | archived';

-- Every public read now excludes 'reported_hold'. The Stage 5 search function
-- already filters on 'published' and needs no change. Staff can read every row.
drop policy organizations_public_read on public.organizations;
drop policy organizations_authenticated_read on public.organizations;

create policy organizations_public_read on public.organizations
  for select to anon
  using (
    exists (
      select 1
      from public.opportunities o
      where o.organization_id = organizations.id
        and o.status = 'published'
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

drop policy opportunities_public_read on public.opportunities;
drop policy opportunities_authenticated_read on public.opportunities;

create policy opportunities_public_read on public.opportunities
  for select to anon
  using (status = 'published');

create policy opportunities_authenticated_read on public.opportunities
  for select to authenticated
  using (status in ('published', 'archived') or public.is_staff());

drop policy opportunity_translations_public_read on public.opportunity_translations;
drop policy opportunity_translations_authenticated_read on public.opportunity_translations;

create policy opportunity_translations_public_read on public.opportunity_translations
  for select to anon
  using (
    exists (
      select 1
      from public.opportunities o
      where o.id = opportunity_translations.opportunity_id
        and o.status = 'published'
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

-- Third distinct reporter moves a published listing to reported_hold. Staff
-- later decide in the admin queue (Stage 9) whether to restore or archive it.
create or replace function public.reports_hold_opportunity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_reporters integer;
begin
  select count(distinct r.user_id) into v_reporters
  from public.reports r
  where r.opportunity_id = new.opportunity_id
    and r.status = 'open';

  if v_reporters >= 3 then
    update public.opportunities
    set status = 'reported_hold'
    where id = new.opportunity_id
      and status = 'published';
  end if;

  return new;
end;
$$;

create trigger reports_hold_opportunity
after insert on public.reports
for each row execute function public.reports_hold_opportunity();

revoke all on function public.reports_hold_opportunity() from public, anon, authenticated;

-- Repair any listing that already has three open reports (no-op on a fresh
-- database).
update public.opportunities o
set status = 'reported_hold'
where o.status = 'published'
  and (
    select count(distinct r.user_id)
    from public.reports r
    where r.opportunity_id = o.id
      and r.status = 'open'
  ) >= 3;

-- 0004_saved_reports_suggestions.sql
-- Saved items, user reports and suggestions (MVP user-owned data).
-- PROJECT_SPEC.md sections 9 and 11; ARCHITECTURE.md section 5.

create table public.saved_opportunities (
  user_id uuid not null references auth.users (id) on delete cascade,
  opportunity_id uuid not null references public.opportunities (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, opportunity_id)
);

create index saved_opportunities_opportunity_idx
  on public.saved_opportunities (opportunity_id);

-- Keep saves_count in sync without giving users UPDATE on the listing.
create or replace function public.sync_opportunity_saves_count()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.opportunities
    set saves_count = saves_count + 1
    where id = new.opportunity_id;
    return new;
  end if;

  update public.opportunities
  set saves_count = greatest(saves_count - 1, 0)
  where id = old.opportunity_id;
  return old;
end;
$$;

create trigger saved_opportunities_sync_saves_count
after insert or delete on public.saved_opportunities
for each row execute function public.sync_opportunity_saves_count();

alter table public.saved_opportunities enable row level security;

create policy saved_opportunities_select_own on public.saved_opportunities
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy saved_opportunities_insert_own on public.saved_opportunities
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy saved_opportunities_delete_own on public.saved_opportunities
  for delete to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.saved_opportunities from anon, authenticated;
grant select, insert, delete on public.saved_opportunities to authenticated;

-- ---------------------------------------------------------------------------
-- reports: a signed-in user flags a listing; only staff read the queue.
-- ---------------------------------------------------------------------------
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid not null references public.opportunities (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  reason text not null check (reason in ('expired', 'wrong_info', 'scam')),
  details text check (details is null or length(details) <= 2000),
  status text not null default 'open' check (
    status in ('open', 'reviewing', 'dismissed', 'hidden', 'archived')
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index reports_status_created_idx on public.reports (status, created_at desc);
create index reports_opportunity_idx on public.reports (opportunity_id);

create trigger reports_set_updated_at
before update on public.reports
for each row execute function public.set_updated_at();

alter table public.reports enable row level security;

create policy reports_insert_own on public.reports
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy reports_select_staff on public.reports
  for select to authenticated
  using (public.is_staff());

create policy reports_update_staff on public.reports
  for update to authenticated
  using (public.is_staff())
  with check (public.is_staff());

revoke all on public.reports from anon, authenticated;
grant insert, select, update on public.reports to authenticated;

-- ---------------------------------------------------------------------------
-- suggestions: "Suggest an opportunity" (login required).
-- ---------------------------------------------------------------------------
create table public.suggestions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  url text not null check (url ~* '^https?://[^ ]+$'),
  note text check (note is null or length(note) <= 2000),
  status text not null default 'new' check (
    status in ('new', 'reviewing', 'converted', 'rejected')
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index suggestions_status_created_idx on public.suggestions (status, created_at desc);

create trigger suggestions_set_updated_at
before update on public.suggestions
for each row execute function public.set_updated_at();

alter table public.suggestions enable row level security;

create policy suggestions_insert_own on public.suggestions
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy suggestions_select_staff on public.suggestions
  for select to authenticated
  using (public.is_staff());

create policy suggestions_update_staff on public.suggestions
  for update to authenticated
  using (public.is_staff())
  with check (public.is_staff());

revoke all on public.suggestions from anon, authenticated;
grant insert, select, update on public.suggestions to authenticated;

-- ---------------------------------------------------------------------------
-- enforce_daily_limit(): max 5 reports and 5 suggestions per user per 24 h
-- (PROJECT_SPEC.md section 9). SECURITY DEFINER so the count sees all of the
-- user's rows even though users cannot read the queues.
-- ---------------------------------------------------------------------------
create or replace function public.enforce_daily_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  if tg_table_name = 'reports' then
    select count(*) into v_count
    from public.reports
    where user_id = new.user_id
      and created_at > now() - interval '24 hours';
  else
    select count(*) into v_count
    from public.suggestions
    where user_id = new.user_id
      and created_at > now() - interval '24 hours';
  end if;

  if v_count >= 5 then
    raise exception 'Daily limit of 5 % reached; try again later', tg_table_name
      using errcode = 'check_violation';
  end if;

  return new;
end;
$$;

create trigger reports_enforce_daily_limit
before insert on public.reports
for each row execute function public.enforce_daily_limit();

create trigger suggestions_enforce_daily_limit
before insert on public.suggestions
for each row execute function public.enforce_daily_limit();

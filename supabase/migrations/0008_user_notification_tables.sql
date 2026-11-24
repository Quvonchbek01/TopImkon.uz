-- 0008_user_notification_tables.sql
-- Adds the tables Stage 2's acceptance list requires but 0004/0005 missed:
--   * dismissed_opportunities: persistent "Not interested" state for For You.
--   * notifications: the user-facing in-app notification center. It is
--     deliberately separate from the internal notification_queue.
--   * opportunity_popularity: precomputed 30-day saves for scoring.
-- RLS is enabled in the same file that creates each table.


-- ---------------------------------------------------------------------------
-- dismissed_opportunities (PROJECT_SPEC.md sections 5 and 9)
-- A dismissal must survive the 180-day user_events cleanup, so it gets its own
-- row. The user can undo it by deleting only their own row.
-- ---------------------------------------------------------------------------
create table public.dismissed_opportunities (
  user_id uuid not null references auth.users (id) on delete cascade,
  opportunity_id uuid not null references public.opportunities (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, opportunity_id)
);

create index dismissed_opportunities_user_idx
  on public.dismissed_opportunities (user_id);

alter table public.dismissed_opportunities enable row level security;

create policy dismissed_opportunities_select_own on public.dismissed_opportunities
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy dismissed_opportunities_insert_own on public.dismissed_opportunities
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy dismissed_opportunities_delete_own on public.dismissed_opportunities
  for delete to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.dismissed_opportunities from anon, authenticated;
grant select, insert, delete on public.dismissed_opportunities to authenticated;

-- ---------------------------------------------------------------------------
-- notifications (ARCHITECTURE.md section 10)
-- Owner-scoped in-app records. Clients may read their own rows and mark them
-- read; they cannot insert rows or change content/owner (column grant below).
-- ---------------------------------------------------------------------------
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (
    kind in ('deadline_reminder', 'tracker_reminder', 'saved_search_alert', 'system')
  ),
  title text not null check (length(trim(title)) between 1 and 200),
  body text not null check (length(trim(body)) between 1 and 2000),
  href text check (href is null or href ~ '^/[A-Za-z0-9/_.?=&%#-]*$'),
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index notifications_user_created_idx
  on public.notifications (user_id, created_at desc);

alter table public.notifications enable row level security;

create policy notifications_select_own on public.notifications
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy notifications_update_own on public.notifications
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Only `read_at` is writable by the client; content and owner stay server-only.
revoke all on public.notifications from anon, authenticated;
grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;
grant all on public.notifications to service_role;

-- ---------------------------------------------------------------------------
-- opportunity_popularity (ARCHITECTURE.md section 7)
-- Rebuilt by the daily popularity-refresh job. No client table access; safe
-- aggregates are exposed through server-side queries in Stage 6.
-- ---------------------------------------------------------------------------
create table public.opportunity_popularity (
  opportunity_id uuid primary key references public.opportunities (id) on delete cascade,
  saves_30d int not null default 0 check (saves_30d >= 0),
  calculated_at timestamptz not null default now()
);

alter table public.opportunity_popularity enable row level security;

revoke all on public.opportunity_popularity from anon, authenticated;
grant all on public.opportunity_popularity to service_role;


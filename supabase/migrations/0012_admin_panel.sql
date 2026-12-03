-- 0012_admin_panel.sql
-- Admin panel support (PROJECT_SPEC.md section 11, Stage 9):
-- - staff_role(): the caller's own role, so the server can guard every page;
-- - re-verification timestamps for listings saved before the column existed.

-- One small helper instead of two separate is_staff()/is_admin() round trips.
-- SECURITY DEFINER: ordinary users cannot read admin_roles at all.
create or replace function public.staff_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select r.role
  from public.admin_roles r
  where r.user_id = (select auth.uid());
$$;

comment on function public.staff_role() is
  'The caller''s own role (admin/editor), or NULL for everyone else.';

revoke all on function public.staff_role() from public;
revoke all on function public.staff_role() from anon;
grant execute on function public.staff_role() to authenticated, service_role;

-- The dashboard lists "needs re-verification" (verified, but older than 90
-- days). A partial index keeps that count cheap as the table grows.
create index if not exists opportunities_reverify_idx
  on public.opportunities (last_verified_at)
  where status = 'published' and is_verified;

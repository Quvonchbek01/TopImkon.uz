-- 0013_rls_probe.sql
-- Locks down the remaining client grants and adds one small read-only probe
-- used by the RLS coverage test (Stage 11, ARCHITECTURE.md section 12).
--
-- 1. `authenticated` may not write `admin_roles` or `audit_log` at the grant
--    level (RLS already denies it; this removes even the chance to try).
-- 2. `rls_enabled_tables()` lists every public table with its RLS flag. It
--    exposes no row data and is service-role only.

revoke all on public.admin_roles from authenticated;
revoke all on public.audit_log from authenticated;
grant all on public.admin_roles to service_role;
grant all on public.audit_log to service_role;

create or replace function public.rls_enabled_tables()
returns table (table_name text, enabled boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select c.relname::text, c.relrowsecurity
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public'
    and c.relkind = 'r'
  order by c.relname;
$$;

comment on function public.rls_enabled_tables() is
  'Every public table and whether row level security is on (no row data).';

revoke all on function public.rls_enabled_tables() from public, anon, authenticated;
grant execute on function public.rls_enabled_tables() to service_role;

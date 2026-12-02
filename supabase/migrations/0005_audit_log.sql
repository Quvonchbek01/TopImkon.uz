-- 0005_audit_log.sql
-- Append-only admin audit log. Server-only: RLS is enabled and deliberately has
-- no client policies, so only the service role can read or write it.

create table public.audit_log (
  id bigserial primary key,
  actor uuid references auth.users (id) on delete set null,
  action text not null check (length(trim(action)) between 1 and 80),
  entity text not null check (length(trim(entity)) between 1 and 60),
  entity_id text,
  diff jsonb check (diff is null or jsonb_typeof(diff) = 'object'),
  created_at timestamptz not null default now()
);

create index audit_log_created_idx on public.audit_log (created_at desc);
create index audit_log_entity_idx on public.audit_log (entity, entity_id);

alter table public.audit_log enable row level security;

revoke all on public.audit_log from anon, authenticated;
grant all on public.audit_log to service_role;
grant usage, select on sequence public.audit_log_id_seq to service_role;

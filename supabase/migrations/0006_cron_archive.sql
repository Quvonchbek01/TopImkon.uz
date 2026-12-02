-- 0006_cron_archive.sql
-- Archive fixed-deadline listings after the seven-day grace period and schedule
-- the job with pg_cron (MVP background jobs, ARCHITECTURE.md section 9).
--
-- The job runs at 03:15 UTC (08:15 Asia/Tashkent). The deadline day itself is
-- inclusive, so a listing is archived only after seven full local days have
-- passed (PROJECT_SPEC.md sections 4.8 and 7).

create extension if not exists pg_cron;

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
revoke all on function public.archive_expired() from anon;
revoke all on function public.archive_expired() from authenticated;
grant execute on function public.archive_expired() to service_role;

-- Scheduled once per database. Re-running the migration on a fresh database is
-- what `db reset` does; the job name is unique.
select cron.schedule(
  'archive-expired-daily',
  '15 3 * * *',
  $$select public.archive_expired();$$
);

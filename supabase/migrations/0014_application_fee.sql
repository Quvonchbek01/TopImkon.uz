-- 0014_application_fee.sql
-- Adds the `application_fee` column used by the Explore "Application fee"
-- filter. 0 = no application fee; a positive amount = the fee in the smallest
-- currency unit (for example tiyin). Existing listings default to 0.
--
-- Decision (PROJECT_SPEC.md section 18): the owner asked for this filter after
-- the MVP schema was frozen, so the column is added here and wired up in 0015.

alter table public.opportunities
  add column if not exists application_fee numeric not null default 0
  check (application_fee >= 0);

comment on column public.opportunities.application_fee is
  'Application fee in the smallest currency unit. 0 = no application fee.';

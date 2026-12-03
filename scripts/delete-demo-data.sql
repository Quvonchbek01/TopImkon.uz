-- scripts/delete-demo-data.sql
-- Deletes every demo listing before launch (PROJECT_SPEC.md section 6).
-- Run it in the Supabase SQL editor on the PRODUCTION project, once the content
-- gate is met and the real listings are published:
--
--   1. Check the count first:  select count(*) from public.opportunities where is_demo;
--   2. Run this file top to bottom.
--   3. Confirm:                select count(*) from public.opportunities where is_demo;  -- 0
--
-- Real listings (is_demo = false) are never touched.

begin;

-- Translations, saves and reports go with the listing (ON DELETE CASCADE), but
-- deleting the translations explicitly keeps the intent readable in the log.
delete from public.opportunity_translations t
using public.opportunities o
where t.opportunity_id = o.id
  and o.is_demo = true;

delete from public.opportunities
where is_demo = true;

-- Organizations that existed only for demo data (no listing left) are removed.
delete from public.organizations org
where not exists (
  select 1
  from public.opportunities o
  where o.organization_id = org.id
);

commit;

-- After this, the launch gate numbers in PROGRESS.md should be updated by hand.

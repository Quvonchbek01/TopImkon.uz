-- Adds Uzbek (Cyrillic) as a fourth content locale.
--
-- The owner asked for a full Uzbek Cyrillic interface (2026-12-08): users who
-- read Cyrillic should get the same experience as Latin-script users. Content
-- translations gain a `uz_cyrl` locale; profile preferences accept it too.
--
-- Rows that have no `uz_cyrl` translation fall back to `uz` in the app, so no
-- data backfill is required here.

-- 1. opportunity_translations: allow 'uz_cyrl'.
alter table public.opportunity_translations
  drop constraint if exists opportunity_translations_locale_check;

alter table public.opportunity_translations
  add constraint opportunity_translations_locale_check
  check (locale in ('uz', 'ru', 'en', 'uz_cyrl'));

-- 2. profiles: allow 'uz_cyrl' as a preferred UI language.
alter table public.profiles
  drop constraint if exists profiles_preferred_locale_check;

alter table public.profiles
  add constraint profiles_preferred_locale_check
  check (preferred_locale in ('uz', 'ru', 'en', 'uz_cyrl'));

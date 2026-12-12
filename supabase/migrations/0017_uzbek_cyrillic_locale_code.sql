-- Renames the Cyrillic content locale code from `uz_cyrl` to `uz-Cyrl`.
--
-- A locale code is handed to `Intl` verbatim, so it must be a valid BCP 47 tag.
-- `uz_cyrl` (underscore) is not, and in next-intl v4 it broke client-side
-- navigation: every `Link` was rendered with the invalid tag as the URL prefix,
-- which the middleware did not recognise (the reported "Sahifa topilmadi").
-- Existing Cyrillic content is migrated, never dropped.

-- 1. opportunity_translations: move rows, then allow 'uz-Cyrl'.
update public.opportunity_translations
  set locale = 'uz-Cyrl'
  where locale = 'uz_cyrl';

alter table public.opportunity_translations
  drop constraint if exists opportunity_translations_locale_check;

alter table public.opportunity_translations
  add constraint opportunity_translations_locale_check
  check (locale in ('uz', 'ru', 'en', 'uz-Cyrl'));

-- 2. profiles: move the saved UI preference, then allow 'uz-Cyrl'.
update public.profiles
  set preferred_locale = 'uz-Cyrl'
  where preferred_locale = 'uz_cyrl';

alter table public.profiles
  drop constraint if exists profiles_preferred_locale_check;

alter table public.profiles
  add constraint profiles_preferred_locale_check
  check (preferred_locale in ('uz', 'ru', 'en', 'uz-Cyrl'));

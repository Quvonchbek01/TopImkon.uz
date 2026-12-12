import { defineRouting } from 'next-intl/routing';

/**
 * Supported locales. Uzbek (Latin) is the default; Cyrillic is a full UI locale.
 *
 * A locale code is handed to `Intl` verbatim, so every code must be a valid
 * BCP 47 tag — `uz_cyrl` (underscore) is not, which made every `Intl` call throw
 * "Invalid language tag". The Cyrillic locale is therefore `uz-Cyrl`, and its
 * URL follows the same `/{locale}` rule as every other locale (`/uz-Cyrl`).
 */
export const locales = ['uz', 'uz-Cyrl', 'ru', 'en'] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = 'uz';

/** BCP 47 tag for each route code (route codes are not language tags). */
export const htmlLang: Record<Locale, string> = {
  uz: 'uz-Latn-UZ',
  'uz-Cyrl': 'uz-Cyrl-UZ',
  ru: 'ru-RU',
  en: 'en-US',
};

/**
 * Interface labels for the language switcher. Taiwanese-style short codes are
 * not used on purpose: the switcher must not need any translation lookup.
 */
export const localeLabels: Record<Locale, string> = {
  uz: 'Öz',
  'uz-Cyrl': 'Ўз',
  ru: 'Ру',
  en: 'En',
};

/** Locales that a listing translation may be written in (content, not UI). */
export const CONTENT_LOCALES = locales;

export const routing = defineRouting({
  locales,
  defaultLocale,
  localePrefix: 'always',
});

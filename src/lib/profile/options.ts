/**
 * Country choices for the profile and onboarding forms. The list covers
 * Uzbekistan, Central Asia and the most common study destinations; the database
 * accepts any ISO 3166-1 alpha-2 code.
 */
export const COUNTRY_CODES = [
  'UZ',
  'KZ',
  'KG',
  'TJ',
  'TM',
  'AZ',
  'GE',
  'AM',
  'TR',
  'AE',
  'QA',
  'SA',
  'US',
  'CA',
  'GB',
  'IE',
  'DE',
  'FR',
  'NL',
  'BE',
  'CH',
  'AT',
  'SE',
  'NO',
  'FI',
  'DK',
  'IT',
  'ES',
  'PT',
  'PL',
  'CZ',
  'HU',
  'GR',
  'RU',
  'UA',
  'JP',
  'KR',
  'CN',
  'SG',
  'MY',
  'IN',
  'AU',
  'NZ',
  'BR',
  'MX',
  'CL',
  'ZA',
  'KE',
  'EG',
] as const;

/** Localized country name with a safe fallback to the ISO code. */
export function countryName(code: string, locale: string): string {
  try {
    return new Intl.DisplayNames([locale], { type: 'region' }).of(code) ?? code;
  } catch {
    return code;
  }
}

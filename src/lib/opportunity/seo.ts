import { siteConfig } from '@/lib/site';

import type { DetailData, DetailTranslation } from './detail';

export type { DetailData, DetailTranslation };

/**
 * The best translation for a locale with fallbacks (PROJECT_SPEC.md section 5).
 * Uzbek Cyrillic falls back to Uzbek Latin before English, so readers never see
 * a Latin script inside a Cyrillic page when a cyrillic text is missing.
 */
export function pickTranslation(
  translations: Partial<Record<'uz' | 'uz-Cyrl' | 'ru' | 'en', DetailTranslation>>,
  locale: string,
): DetailTranslation | null {
  const key = locale as 'uz' | 'uz-Cyrl' | 'ru' | 'en';
  const chain =
    key === 'uz-Cyrl'
      ? [translations['uz-Cyrl'], translations.uz, translations.en]
      : [translations[key], translations.en];
  return chain.find(Boolean) ?? Object.values(translations)[0] ?? null;
}

type JsonLdOptions = {
  detail: DetailData;
  translation: DetailTranslation;
  locale: string;
  /** The listing is closed or archived — the offer is no longer available. */
  open: boolean;
};

/**
 * JSON-LD for the detail page (PROJECT_SPEC.md section 10). One
 * `EducationalOccupationalProgram` block with the provider and the application
 * offer. Nothing is invented: unknown fields are simply omitted.
 */
export function buildJsonLd({ detail, translation, locale, open }: JsonLdOptions) {
  return {
    '@context': 'https://schema.org',
    '@type': 'EducationalOccupationalProgram',
    name: translation.title,
    ...(translation.short_summary ? { description: translation.short_summary } : {}),
    url: `${siteConfig.url}/${locale}/opportunities/${detail.slug}`,
    inLanguage: locale,
    provider: {
      '@type': 'Organization',
      name: detail.organization.name,
      ...(detail.organization.website ? { sameAs: detail.organization.website } : {}),
    },
    ...(detail.duration_months ? { timeRequired: `P${detail.duration_months}M` } : {}),
    ...(detail.deadline_date ? { applicationDeadline: detail.deadline_date } : {}),
    offers: {
      '@type': 'Offer',
      url: detail.application_url,
      availability: open ? 'https://schema.org/InStock' : 'https://schema.org/SoldOut',
      ...(detail.deadline_date ? { validThrough: detail.deadline_date } : {}),
    },
  };
}

/**
 * Serialises JSON-LD for a `<script>` tag. `<` is escaped so a listing title
 * can never close the script element early.
 */
export function serializeJsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

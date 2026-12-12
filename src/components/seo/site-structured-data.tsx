import { getTranslations } from 'next-intl/server';

import type { Locale } from '@/lib/i18n/routing';
import { buildOrganizationJsonLd, buildWebsiteJsonLd } from '@/lib/seo/structured-data';

import { JsonLd } from './json-ld';

/**
 * The brand entities, rendered once in the locale layout so every route ships
 * the same `Organization` and `WebSite` blocks (see `lib/seo/structured-data`).
 * The description is the localised home subtitle, so the text matches the page.
 */
export async function SiteStructuredData({ locale }: { locale: Locale }) {
  const t = await getTranslations({ locale, namespace: 'pages.home' });

  return (
    <>
      <JsonLd value={buildOrganizationJsonLd()} />
      <JsonLd value={buildWebsiteJsonLd({ locale, description: t('subtitle') })} />
    </>
  );
}

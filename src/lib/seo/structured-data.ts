import { htmlLang, type Locale } from '@/lib/i18n/routing';
import { siteConfig } from '@/lib/site';

/**
 * Site-wide structured data (PROJECT_SPEC.md section 10, ARCHITECTURE.md
 * section 11). Professional search engines identify a brand through two linked
 * entities, so every page carries both:
 *
 * - `Organization` — the publisher; `@id` `/#organization`.
 * - `WebSite`      — the site itself; `@id` `/#website`, `publisher` pointing at
 *   the organization and a `SearchAction` that powers the sitelinks search box.
 *
 * Names, URLs and the logo all come from `siteConfig`, so no page can drift and
 * no value is invented.
 */

/** Stable `@id`s, so a page can reference the same entities across blocks. */
export const ORGANIZATION_ID = `${siteConfig.url}/#organization`;
export const WEBSITE_ID = `${siteConfig.url}/#website`;

/**
 * Spellings people actually type for the brand, including the domain form and
 * the two-word form. `alternateName` is how Google links "topimkon" to the site.
 */
const ALTERNATE_NAMES = ['TopImkon', 'Top Imkon', 'topimkon.uz'] as const;

export type SiteIdentity = {
  locale: Locale;
  /** Localised one-line description of the service. */
  description: string;
};

/** The publisher entity. One per site, rendered in the locale layout. */
export function buildOrganizationJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': ORGANIZATION_ID,
    name: siteConfig.label,
    alternateName: [...ALTERNATE_NAMES],
    url: siteConfig.url,
    // The real site mark (`src/app/icon.svg`), not an invented asset.
    logo: { '@type': 'ImageObject', url: `${siteConfig.url}/icon.svg` },
    email: siteConfig.email,
  };
}

/** The site entity plus its internal-search action, localised per page. */
export function buildWebsiteJsonLd({ locale, description }: SiteIdentity) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': WEBSITE_ID,
    name: siteConfig.label,
    alternateName: [...ALTERNATE_NAMES],
    url: `${siteConfig.url}/${locale}`,
    description,
    inLanguage: htmlLang[locale],
    publisher: { '@id': ORGANIZATION_ID },
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${siteConfig.url}/${locale}/explore?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  };
}

/** One crumb: the visible label and its absolute URL. */
export type Breadcrumb = { name: string; url: string };

/**
 * `BreadcrumbList` for a page that sits in a hierarchy (the detail page). Google
 * shows the trail in the result, and it states where the page belongs.
 */
export function buildBreadcrumbJsonLd(items: Breadcrumb[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

/** One member of an `ItemList`: the link text and its absolute URL. */
export type ItemListEntry = { name: string; url: string };

/**
 * `ItemList` for a page that presents a set of listings (the Explore results and
 * the Home showcases). It tells Google the page is a collection and gives the
 * members in the order the page shows them — the professional directory signal.
 */
export function buildItemListJsonLd({ name, items }: { name: string; items: ItemListEntry[] }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name,
    numberOfItems: items.length,
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      url: item.url,
    })),
  };
}

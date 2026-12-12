import { describe, expect, it } from 'vitest';

import { htmlLang } from '@/lib/i18n/routing';
import { siteConfig } from '@/lib/site';
import {
  buildBreadcrumbJsonLd,
  buildOrganizationJsonLd,
  buildWebsiteJsonLd,
  ORGANIZATION_ID,
  WEBSITE_ID,
} from '@/lib/seo/structured-data';

const identity = { locale: 'uz', description: 'Stipendiyalar bir joyda.' } as const;

describe('buildOrganizationJsonLd', () => {
  it('publishes the brand name, its alternate spellings and the real contact', () => {
    const jsonLd = buildOrganizationJsonLd();

    expect(jsonLd['@type']).toBe('Organization');
    expect(jsonLd['@id']).toBe(`${siteConfig.url}/#organization`);
    expect(jsonLd.name).toBe('TopImkon.uz');
    expect(jsonLd.alternateName).toContain('TopImkon');
    expect(jsonLd.alternateName).toContain('topimkon.uz');
    expect(jsonLd.url).toBe(siteConfig.url);
    expect(jsonLd.email).toBe(siteConfig.email);
  });

  it('points its logo at an asset that exists in the app', () => {
    expect(buildOrganizationJsonLd().logo.url).toBe(`${siteConfig.url}/icon.svg`);
  });
});

describe('buildWebsiteJsonLd', () => {
  it('links the site to the organization and declares the page language', () => {
    const jsonLd = buildWebsiteJsonLd(identity);

    expect(jsonLd['@type']).toBe('WebSite');
    expect(jsonLd['@id']).toBe(`${siteConfig.url}/#website`);
    expect(jsonLd.publisher['@id']).toBe(ORGANIZATION_ID);
    expect(ORGANIZATION_ID).toBe(`${siteConfig.url}/#organization`);
    expect(WEBSITE_ID).toBe(`${siteConfig.url}/#website`);
    expect(jsonLd.inLanguage).toBe(htmlLang.uz);
    expect(jsonLd.description).toBe(identity.description);
  });

  it('exposes an internal search action for the locale', () => {
    const { potentialAction } = buildWebsiteJsonLd({ ...identity, locale: 'en' });

    expect(potentialAction['@type']).toBe('SearchAction');
    expect(potentialAction.target.urlTemplate).toBe(
      `${siteConfig.url}/en/explore?q={search_term_string}`,
    );
    expect(potentialAction['query-input']).toBe('required name=search_term_string');
  });
});

describe('buildBreadcrumbJsonLd', () => {
  it('numbers the crumbs from one and keeps the order', () => {
    const jsonLd = buildBreadcrumbJsonLd([
      { name: 'Bosh sahifa', url: `${siteConfig.url}/uz` },
      { name: 'İmkoniyatlar', url: `${siteConfig.url}/uz/explore` },
      { name: 'USAID granti', url: `${siteConfig.url}/uz/opportunities/usaid-grant` },
    ]);

    expect(jsonLd['@type']).toBe('BreadcrumbList');
    expect(jsonLd.itemListElement.map((item) => item.position)).toEqual([1, 2, 3]);
    expect(jsonLd.itemListElement[0]!.name).toBe('Bosh sahifa');
    expect(jsonLd.itemListElement[2]!.item).toBe(`${siteConfig.url}/uz/opportunities/usaid-grant`);
  });

  it('returns an empty list for no crumbs', () => {
    expect(buildBreadcrumbJsonLd([]).itemListElement).toEqual([]);
  });
});

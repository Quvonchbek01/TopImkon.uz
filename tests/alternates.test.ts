import { describe, expect, it } from 'vitest';

import {
  alternateLanguages,
  canonicalPath,
  localeUrl,
  pageAlternates,
} from '@/lib/i18n/alternates';
import { routing } from '@/lib/i18n/routing';
import { siteConfig } from '@/lib/site';

describe('localeUrl', () => {
  it('builds the home URL of a locale', () => {
    expect(localeUrl('uz', '')).toBe(`${siteConfig.url}/uz`);
    expect(localeUrl('uz-Cyrl', '/')).toBe(`${siteConfig.url}/uz-Cyrl`);
  });

  it('accepts a path with or without the leading slash', () => {
    expect(localeUrl('ru', '/explore')).toBe(`${siteConfig.url}/ru/explore`);
    expect(localeUrl('ru', 'explore')).toBe(`${siteConfig.url}/ru/explore`);
  });

  it('keeps a nested listing path intact', () => {
    expect(localeUrl('en', '/opportunities/gates-cambridge-2027')).toBe(
      `${siteConfig.url}/en/opportunities/gates-cambridge-2027`,
    );
  });
});

describe('alternateLanguages', () => {
  it('lists every locale plus x-default pointing at the default locale', () => {
    const languages = alternateLanguages('/explore');

    expect(Object.keys(languages)).toEqual([...routing.locales, 'x-default']);
    expect(languages['x-default']).toBe(`${siteConfig.url}/uz/explore`);
    for (const locale of routing.locales) {
      expect(languages[locale]).toBe(`${siteConfig.url}/${locale}/explore`);
    }
  });

  it('includes uz-Cyrl, so Google keeps the whole hreflang cluster', () => {
    expect(alternateLanguages('/about')).toHaveProperty('uz-Cyrl');
  });
});

describe('canonicalPath', () => {
  it('self-references the current locale', () => {
    expect(canonicalPath('en', '/terms')).toBe('/en/terms');
    expect(canonicalPath('uz', '')).toBe('/uz');
  });
});

describe('pageAlternates', () => {
  it('pairs a self-referencing canonical with the language map', () => {
    const alternates = pageAlternates('uz-Cyrl', '/about');

    expect(alternates.canonical).toBe('/uz-Cyrl/about');
    expect(alternates.languages?.['uz-Cyrl']).toBe(`${siteConfig.url}/uz-Cyrl/about`);
    expect(alternates.languages?.['x-default']).toBe(`${siteConfig.url}/uz/about`);
  });
});

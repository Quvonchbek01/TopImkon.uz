import type { Metadata } from 'next';

import { siteConfig } from '@/lib/site';

import { routing, type Locale } from './routing';

/**
 * Canonical URLs and `hreflang` are one cluster per page (ARCHITECTURE.md §14):
 * a page lives at `/{locale}{path}` in every supported locale. Deriving the
 * whole cluster from one `path` keeps the HTML `<head>` and `sitemap.xml`
 * identical, which is what Google requires — it drops the cluster when one
 * member is missing (that is how `uz-Cyrl` was lost) or when a page does not
 * reference itself.
 */

/** `/{locale}{path}` without doubling or dropping the slash. */
function normalizePath(path: string): string {
  if (!path || path === '/') return '';
  return path.startsWith('/') ? path : `/${path}`;
}

/** Absolute URL of one page in one locale; `sitemap.xml` needs absolute URLs. */
export function localeUrl(locale: Locale, path: string): string {
  return `${siteConfig.url}/${locale}${normalizePath(path)}`;
}

/**
 * Path-only canonical (Next.js resolves it against `metadataBase`), so the tag
 * stays stable when the origin changes.
 */
export function canonicalPath(locale: Locale, path: string): string {
  return `/${locale}${normalizePath(path)}`;
}

/**
 * The full `languages` map: every locale plus `x-default`, which points at the
 * default locale (the page a first-time visitor should be sent to).
 */
export function alternateLanguages(path: string): Record<string, string> {
  const languages: Record<string, string> = {};
  for (const locale of routing.locales) languages[locale] = localeUrl(locale, path);
  languages['x-default'] = localeUrl(routing.defaultLocale, path);
  return languages;
}

type Alternates = NonNullable<Metadata['alternates']>;

/** Ready-to-spread `alternates` for a page in one locale. */
export function pageAlternates(locale: Locale, path: string): Alternates {
  return { canonical: canonicalPath(locale, path), languages: alternateLanguages(path) };
}

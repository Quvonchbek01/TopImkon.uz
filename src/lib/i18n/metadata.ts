import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { pageAlternates } from './alternates';
import { requireLocale, type LocaleParams } from './server';

/**
 * Builds the `generateMetadata` export for the plain `pages.<name>` screens.
 * Keeping it in one place avoids fifteen copies of the same three lines.
 *
 * Pass `path` for a page that should declare its own canonical and `hreflang`
 * cluster (use `pageMetadataAt`). Without it the page declares neither, and
 * Google canonicalises the URL to itself — the correct default for the account,
 * auth and admin screens.
 */
export function pageMetadata(namespace: string, robots?: Metadata['robots'], path?: string) {
  return async function generateMetadata({ params }: { params: LocaleParams }): Promise<Metadata> {
    const locale = await requireLocale(params);
    const t = await getTranslations({ locale, namespace });

    return {
      title: t('title'),
      description: t('description'),
      ...(robots ? { robots } : {}),
      ...(path === undefined ? {} : { alternates: pageAlternates(locale, path) }),
    };
  };
}

/**
 * `pageMetadata` for a public screen: it also declares the canonical URL and
 * the `hreflang` cluster, so every language version points at its siblings.
 */
export function pageMetadataAt(namespace: string, path: string, robots?: Metadata['robots']) {
  return pageMetadata(namespace, robots, path);
}

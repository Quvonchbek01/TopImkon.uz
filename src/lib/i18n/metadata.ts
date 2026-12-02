import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import { requireLocale, type LocaleParams } from './server';

/**
 * Builds the `generateMetadata` export for the plain `pages.<name>` screens.
 * Keeping it in one place avoids fifteen copies of the same three lines.
 */
export function pageMetadata(namespace: string, robots?: Metadata['robots']) {
  return async function generateMetadata({ params }: { params: LocaleParams }): Promise<Metadata> {
    const locale = await requireLocale(params);
    const t = await getTranslations({ locale, namespace });

    return {
      title: t('title'),
      description: t('description'),
      ...(robots ? { robots } : {}),
    };
  };
}

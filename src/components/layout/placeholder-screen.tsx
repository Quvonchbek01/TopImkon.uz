import { getTranslations } from 'next-intl/server';

import { requireLocale, type LocaleParams } from '@/lib/i18n/server';

import { PagePlaceholder } from './page-placeholder';

/**
 * One shared renderer for the Stage 1 screens whose real content arrives in a
 * later stage. Every such page is a translated title plus a neutral note, so no
 * screen ever claims more than it does.
 */
export async function PlaceholderScreen({
  params,
  namespace,
}: {
  params: LocaleParams;
  namespace: string;
}) {
  await requireLocale(params);
  const t = await getTranslations(namespace);

  return <PagePlaceholder title={t('title')} description={t('description')} />;
}

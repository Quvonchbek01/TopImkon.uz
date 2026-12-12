import { getTranslations } from 'next-intl/server';

import { SuggestForm } from '@/components/suggest/suggest-form';
import { getSessionUser } from '@/lib/auth/session';
import { pageMetadataAt } from '@/lib/i18n/metadata';
import { requireLocale, type LocaleParams } from '@/lib/i18n/server';

export const generateMetadata = pageMetadataAt('pages.suggest', '/suggest');

/**
 * /suggest (PROJECT_SPEC.md section 10): a signed-in user sends a link to an
 * opportunity. The page stays public so a guest sees what it does and a login
 * button instead of a dead link.
 */
export default async function SuggestPage({ params }: { params: LocaleParams }) {
  const locale = await requireLocale(params);
  const user = await getSessionUser();
  const t = await getTranslations('pages.suggest');

  return (
    <div className="mx-auto w-full max-w-[720px] px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
        {t('title')}
      </h1>
      <p className="mt-2 max-w-[60ch] text-base leading-7 text-muted-foreground">
        {t('description')}
      </p>

      <div className="mt-6">
        <SuggestForm signedIn={Boolean(user)} nextPath={`/${locale}/suggest`} />
      </div>
    </div>
  );
}

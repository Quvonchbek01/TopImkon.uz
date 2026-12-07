import { getTranslations } from 'next-intl/server';

import { OpportunityCard } from '@/components/opportunity/opportunity-card';
import { SavedToolbar } from '@/components/saved/saved-toolbar';
import { Button } from '@/components/ui/button';
import { requireUser } from '@/lib/auth/session';
import { Link } from '@/lib/i18n/navigation';
import { pageMetadata } from '@/lib/i18n/metadata';
import { requireLocale, type LocaleParams } from '@/lib/i18n/server';
import { fetchSavedCards, fetchSavedIds } from '@/lib/saved/data';
import type { SearchHit } from '@/lib/search/types';
import { parseSavedSort } from '@/lib/validation/user-content';

export const generateMetadata = pageMetadata('pages.saved');

type SavedSearchParams = Promise<{ sort?: string | string[] }>;

/**
 * /saved (PROJECT_SPEC.md section 10): the user's saved listings, newest first
 * by deadline or by the time they were saved. Saved ids come from the user's
 * own rows (RLS); the cards come from the same search RPC as Explore, so a
 * closed or held listing never looks open here either.
 */
export default async function SavedPage({
  params,
  searchParams,
}: {
  params: LocaleParams;
  searchParams: SavedSearchParams;
}) {
  const locale = await requireLocale(params);
  const user = await requireUser(locale, `/${locale}/saved`);
  const t = await getTranslations('saved');
  const query = await searchParams;
  const sort = parseSavedSort(typeof query.sort === 'string' ? query.sort : undefined);

  const ids = await fetchSavedIds(user.id);

  let cards: SearchHit[] = [];
  let failed = false;
  if (ids.length > 0) {
    try {
      cards = await fetchSavedCards(ids, sort);
    } catch {
      failed = true;
    }
  }

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
        {t('pageTitle')}
      </h1>
      <p className="mt-2 max-w-2xl text-base leading-7 text-muted-foreground">
        {t('pageSubtitle')}
      </p>

      <div className="mt-8">
        {failed ? (
          <div className="rounded-lg border border-border bg-card p-6">
            <h2 className="text-lg font-bold text-foreground">{t('errorTitle')}</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">{t('errorBody')}</p>
            <Button asChild variant="outline" className="mt-4">
              <Link href="/saved">{t('retry')}</Link>
            </Button>
          </div>
        ) : cards.length === 0 ? (
          <div className="rounded-lg border border-border bg-card p-6">
            <h2 className="text-lg font-bold text-foreground">
              {ids.length > 0 ? t('closedTitle') : t('emptyTitle')}
            </h2>
            <p className="mt-2 max-w-[55ch] text-sm leading-6 text-muted-foreground">
              {ids.length > 0 ? t('closedBody') : t('emptyBody')}
            </p>
            <Button asChild className="mt-4">
              <Link href="/explore">{t('emptyCta')}</Link>
            </Button>
          </div>
        ) : (
          <>
            <SavedToolbar sort={sort} count={cards.length} locale={locale} />
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {cards.map((hit) => (
                <li key={hit.id} className="h-full">
                  <OpportunityCard hit={hit} locale={locale} />
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}

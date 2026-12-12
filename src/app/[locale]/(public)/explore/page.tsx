import { getTranslations } from 'next-intl/server';

import { ExploreClient } from '@/components/explore/explore-client';
import { ExploreQueryProvider } from '@/components/explore/explore-query-provider';
import { TypewriterSearchForm } from '@/components/search/typewriter-search-input';
import { pageMetadataAt } from '@/lib/i18n/metadata';
import { requireLocale, type LocaleParams } from '@/lib/i18n/server';
import { parseSearchParams, buildSearchRpcParams } from '@/lib/search/filters';
import type { SearchResult } from '@/lib/search/types';
import { createSupabaseServerClient } from '@/lib/supabase/server';

/** The page reads the URL and delegates interactivity to the client. */
export const dynamic = 'force-dynamic';

export const generateMetadata = pageMetadataAt('pages.explore', '/explore');

export default async function ExplorePage({
  params,
  searchParams,
}: {
  params: LocaleParams;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const locale = await requireLocale(params);
  const t = await getTranslations('pages.explore');
  const tSearch = await getTranslations('search');

  let initial: SearchResult | null = null;
  let state: 'ok' | 'error' | 'unconfigured' = 'ok';

  const filters = parseSearchParams(await searchParams);

  try {
    const supabase = await createSupabaseServerClient();
    // The first page is rendered into the HTML, so it stays small (twelve
    // cards); the client continues with the normal 20-per-page infinite scroll.
    const rpcParams = buildSearchRpcParams(filters, 12);
    const { data, error } = await supabase.rpc('search_opportunities', { params: rpcParams });

    if (error) {
      state = 'error';
      console.error('[explore] search RPC failed', error.message);
    } else {
      initial = data as unknown as SearchResult;
    }
  } catch (error) {
    state = 'unconfigured';
    console.error('[explore] could not create the Supabase client', error);
  }

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
        {t('title')}
      </h1>
      <p className="mt-2 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg">
        {t('description')}
      </p>

      <TypewriterSearchForm
        id="explore-search"
        action={`/${locale}/explore`}
        placeholders={[tSearch('placeholder'), tSearch('placeholder2'), tSearch('placeholder3')]}
        submitLabel={tSearch('submit')}
        className="mt-6"
      />

      <div className="mt-8">
        {state !== 'ok' || !initial ? (
          <div className="rounded-md border border-border bg-card p-6">
            <h2 className="text-lg font-bold text-foreground">
              {state === 'unconfigured' ? t('setupTitle') : t('loadError')}
            </h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              {state === 'unconfigured' ? t('setupBody') : t('loadErrorBody')}
            </p>
          </div>
        ) : (
          <ExploreQueryProvider>
            <ExploreClient initial={initial} />
          </ExploreQueryProvider>
        )}
      </div>
    </div>
  );
}

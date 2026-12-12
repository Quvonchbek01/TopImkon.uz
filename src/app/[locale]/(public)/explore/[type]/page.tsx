import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';

import { BrowseByType } from '@/components/explore/browse-by-type';
import { ExploreClient } from '@/components/explore/explore-client';
import { ExploreQueryProvider } from '@/components/explore/explore-query-provider';
import { JsonLd } from '@/components/seo/json-ld';
import { TypewriterSearchForm } from '@/components/search/typewriter-search-input';
import { localeUrl, pageAlternates } from '@/lib/i18n/alternates';
import { requireLocale } from '@/lib/i18n/server';
import { exploreTypePath } from '@/lib/opportunity/type-path';
import { isOpportunityType } from '@/lib/opportunity/types';
import { hitTitle } from '@/lib/search/display';
import { buildSearchRpcParams, parseSearchParams } from '@/lib/search/filters';
import type { SearchResult } from '@/lib/search/types';
import { buildBreadcrumbJsonLd, buildItemListJsonLd } from '@/lib/seo/structured-data';
import { createSupabaseServerClient } from '@/lib/supabase/server';

/**
 * Type landing page (Stage 12 SEO): one indexable URL per opportunity type —
 * `/explore/fellowship`. This is the page that can rank for "topimkon
 * fellowship"; a query string (`/explore?type=fellowship`) is the same indexable
 * page as `/explore` to Google, so only a path of its own can appear in search.
 *
 * It reuses the Explore engine (same lifecycle rules, same shared filters) but
 * forces the type from the path, so the server HTML and the client agree.
 */

export const dynamic = 'force-dynamic';

type TypeRouteParams = Promise<{ locale: string; type: string }>;

export async function generateMetadata({ params }: { params: TypeRouteParams }): Promise<Metadata> {
  const locale = await requireLocale(params);
  const { type } = await params;
  if (!isOpportunityType(type)) return {};

  const tExplore = await getTranslations({ locale, namespace: 'pages.explore' });
  const tTypes = await getTranslations({ locale, namespace: 'types' });
  const label = tTypes(type);

  return {
    title: tExplore('typeTitle', { type: label }),
    description: tExplore('typeDescription', { type: label }),
    alternates: pageAlternates(locale, exploreTypePath(type)),
  };
}

export default async function ExploreTypePage({
  params,
  searchParams,
}: {
  params: TypeRouteParams;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const locale = await requireLocale(params);
  const { type } = await params;
  if (!isOpportunityType(type)) notFound();

  const t = await getTranslations('pages.explore');
  const tTypes = await getTranslations('types');
  const tSearch = await getTranslations('search');
  const tNav = await getTranslations('nav');

  const label = tTypes(type);
  const path = exploreTypePath(type);
  const heading = t('typeHeading', { type: label });

  // The type is fixed by the path; a query string may only narrow it further.
  const filters = { ...parseSearchParams(await searchParams), types: [type] };

  let initial: SearchResult | null = null;
  let state: 'ok' | 'error' | 'unconfigured' = 'ok';

  try {
    const supabase = await createSupabaseServerClient();
    // The first page is rendered into the HTML (crawlable); the client continues
    // with the normal 20-per-page infinite scroll.
    const { data, error } = await supabase.rpc('search_opportunities', {
      params: buildSearchRpcParams(filters, 12),
    });

    if (error) {
      state = 'error';
      console.error('[explore:type] search RPC failed', error.message);
    } else {
      initial = data as unknown as SearchResult;
    }
  } catch (error) {
    state = 'unconfigured';
    console.error('[explore:type] could not create the Supabase client', error);
  }

  const listingJsonLd =
    state === 'ok' && initial && initial.rows.length > 0
      ? buildItemListJsonLd({
          name: heading,
          items: initial.rows.map((hit) => ({
            name: hitTitle(hit, locale),
            url: localeUrl(locale, `/opportunities/${hit.slug}`),
          })),
        })
      : null;

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: tNav('home'), url: localeUrl(locale, '') },
    { name: t('title'), url: localeUrl(locale, '/explore') },
    { name: label, url: localeUrl(locale, path) },
  ]);

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6 lg:px-8">
      <JsonLd value={breadcrumbJsonLd} />
      {listingJsonLd ? <JsonLd value={listingJsonLd} /> : null}

      <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
        {heading}
      </h1>
      <p className="mt-2 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg">
        {t('typeDescription', { type: label })}
      </p>

      <TypewriterSearchForm
        id="type-search"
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
            <ExploreClient initial={initial} lockedType={type} />
          </ExploreQueryProvider>
        )}
      </div>

      <BrowseByType />
    </div>
  );
}

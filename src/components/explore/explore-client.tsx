'use client';

import { SlidersHorizontal } from 'lucide-react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useState } from 'react';

import {
  ActiveChips,
  FilterPanel,
  MobileSheet,
  QuickChips,
  SortMenu,
} from '@/components/explore/explore-panels';
import { ExploreResults } from '@/components/explore/explore-results';
import { Button } from '@/components/ui/button';
import type { OpportunityType } from '@/lib/opportunity/types';
import {
  buildSearchRpcParams,
  parseSearchParams,
  serializeSearchFilters,
} from '@/lib/search/filters';
import type { SearchFilters, SearchResult } from '@/lib/search/types';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { useSearchParams } from 'next/navigation';

const PAGE_SIZE = 20;

/**
 * Explore filter + results engine (PROJECT_SPEC.md section 8). The URL is the
 * shareable source of truth: the first render reads it, and every filter change
 * is written back to it. After the first render the change is applied to local
 * state first and the URL is rewritten with `history.replaceState`, so tapping a
 * chip never waits for a server round trip — only the client query refetches.
 * In-app links and back/forward still arrive through the Next.js router.
 */
export function ExploreClient({
  initial,
  lockedType,
}: {
  initial: SearchResult;
  /**
   * A type landing page (`/explore/fellowship`) fixes the type in its path, not
   * in a query key, so it is forced on top of the URL filters and can never be
   * toggled off — the page would otherwise disagree with its own heading.
   */
  lockedType?: OpportunityType;
}) {
  const searchParams = useSearchParams();
  const t = useTranslations();

  const parsedFilters = useMemo(() => parseSearchParams(searchParams), [searchParams]);
  const urlFilters = useMemo(
    () => (lockedType ? { ...parsedFilters, types: [lockedType] } : parsedFilters),
    [parsedFilters, lockedType],
  );
  const urlKey = useMemo(() => serializeSearchFilters(urlFilters), [urlFilters]);

  // Filter changes made on this page are kept as an override pinned to the URL
  // key they came from. Rewriting the URL with `history.replaceState` does not
  // re-render, so the override stays in force; when the Next.js router really
  // navigates (a link, or back/forward) `urlKey` changes and the override is
  // dropped, so the URL wins again. No effect, no setState cascade.
  const [override, setOverride] = useState<{ base: string; filters: SearchFilters } | null>(null);
  const baseFilters = override !== null && override.base === urlKey ? override.filters : urlFilters;
  const filters = useMemo(
    () => (lockedType ? { ...baseFilters, types: [lockedType] } : baseFilters),
    [baseFilters, lockedType],
  );

  const serialized = useMemo(() => serializeSearchFilters(filters), [filters]);
  const [sheetOpen, setSheetOpen] = useState(false);

  // The server-rendered first page only belongs to the URL we loaded with; any
  // other filter key must fetch its own results instead of reusing it.
  const [firstKey] = useState(serialized);

  const query = useInfiniteQuery({
    queryKey: ['explore', serialized],
    initialPageParam: null as SearchResult['next_cursor'],
    queryFn: async ({ pageParam }) => {
      const supabase = createSupabaseBrowserClient();
      const params = buildSearchRpcParams(filters, PAGE_SIZE);
      const { data, error } = await supabase.rpc('search_opportunities', {
        params: pageParam ? { ...params, cursor: pageParam } : params,
      });
      if (error) throw error;
      return data as SearchResult;
    },
    getNextPageParam: (lastPage) => lastPage.next_cursor ?? undefined,
    staleTime: 60_000,
    // Keep the current results on screen while the new filter loads, so the grid
    // never flashes empty on every toggle.
    placeholderData: (previous) => previous,
    initialData: serialized === firstKey ? { pages: [initial], pageParams: [null] } : undefined,
  });

  const rows = useMemo(() => query.data?.pages.flatMap((page) => page.rows) ?? [], [query.data]);
  const total = query.data?.pages[0]?.total ?? 0;

  const { hasNextPage, isFetchingNextPage, fetchNextPage } = query;

  // Infinite scroll: fetch the next page near the bottom.
  useEffect(() => {
    const onScroll = () => {
      if (
        hasNextPage &&
        !isFetchingNextPage &&
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 600
      ) {
        fetchNextPage();
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  function applyFilters(next: SearchFilters) {
    const cleaned = { ...next, cursor: null };
    setOverride({ base: urlKey, filters: cleaned });
    // Rewrite the URL without a server render; a fresh load of the URL still
    // reproduces the same search. On a type landing page the type lives in the
    // path (`/explore/fellowship`), so it is left out of the query string.
    const queryString = serializeSearchFilters(lockedType ? { ...cleaned, types: [] } : cleaned);
    const base = `${window.location.pathname}${queryString ? `?${queryString}` : ''}`;
    window.history.replaceState(null, '', base);
  }

  const activeCount = activeFilterCount(filters);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2 min-w-0">
        {/* On a landing page the type is fixed by the heading, so the six type
            shortcuts are replaced by the hub at the bottom of the page. */}
        <QuickChips filters={filters} onChange={applyFilters} showTypes={!lockedType} />
        <SortMenu filters={filters} onChange={applyFilters} />
      </div>

      <div className="flex flex-wrap items-center gap-2 min-w-0" aria-live="polite">
        <ActiveChips
          filters={filters}
          onChange={applyFilters}
          hiddenTypes={lockedType ? [lockedType] : undefined}
        />
      </div>

      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-muted-foreground" role="status">
          {t('pages.explore.resultsCount', { count: total })}
        </p>

        <Button
          variant="outline"
          size="sm"
          className="lg:hidden"
          onClick={() => setSheetOpen(true)}
          aria-expanded={sheetOpen}
        >
          <SlidersHorizontal aria-hidden="true" className="size-4" />
          {activeCount > 0 ? t('filters.openWithCount', { count: activeCount }) : t('filters.open')}
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[260px_1fr]">
        <aside className="hidden lg:block">
          <FilterPanel filters={filters} onChange={applyFilters} />
        </aside>

        <ExploreResults
          rows={rows}
          isLoading={query.isLoading}
          isFetchingNextPage={query.isFetchingNextPage}
          isError={query.isError}
          hasLoaded={query.isFetched}
          onRetry={() => query.refetch()}
        />
      </div>

      {sheetOpen ? (
        <MobileSheet
          filters={filters}
          total={total}
          onChange={applyFilters}
          onClose={() => setSheetOpen(false)}
        />
      ) : null}
    </div>
  );
}

function activeFilterCount(filters: SearchFilters): number {
  return (
    filters.types.length +
    filters.education_levels.length +
    filters.fields.length +
    filters.countries.length +
    filters.regions.length +
    filters.funding.length +
    (filters.application_fee ? 1 : 0) +
    (filters.deadline ? 1 : 0) +
    (filters.language_test ? 1 : 0) +
    filters.modes.length +
    (filters.include_closed ? 1 : 0) +
    (filters.eligible_only ? 1 : 0) +
    (filters.verified_only ? 1 : 0)
  );
}

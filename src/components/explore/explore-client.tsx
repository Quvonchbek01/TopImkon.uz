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
import { useRouter } from '@/lib/i18n/navigation';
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
 * Explore filter + results engine (PROJECT_SPEC.md section 8). The URL query
 * string is the single source of truth: every filter change rewrites it, and
 * the infinite query keys off it. The mobile bottom sheet and the desktop
 * sidebar share one panel; quick chips and active chips sit above the grid.
 */
export function ExploreClient({ initial }: { initial: SearchResult }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const t = useTranslations();

  const filters = useMemo(() => parseSearchParams(searchParams), [searchParams]);
  const serialized = useMemo(() => serializeSearchFilters(filters), [filters]);

  const [sheetOpen, setSheetOpen] = useState(false);

  // The URL drives the sheet: closing happens on the toggle itself, and the
  // "Show N results" button in the sheet also closes it. No effect needed.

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
    initialData: { pages: [initial], pageParams: [null] },
  });

  const rows = useMemo(() => query.data?.pages.flatMap((page) => page.rows) ?? [], [query.data]);
  const total = query.data?.pages[0]?.total ?? 0;

  // Infinite scroll: fetch the next page near the bottom.
  useEffect(() => {
    const onScroll = () => {
      if (
        query.hasNextPage &&
        !query.isFetchingNextPage &&
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 600
      ) {
        query.fetchNextPage();
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [query]);

  function applyFilters(next: SearchFilters) {
    router.replace(`/explore?${serializeSearchFilters(next)}`, { scroll: false });
  }

  const activeCount = activeFilterCount(filters);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <QuickChips filters={filters} onChange={applyFilters} />
        <SortMenu filters={filters} onChange={applyFilters} />
      </div>

      <ActiveChips filters={filters} onChange={applyFilters} />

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

      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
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
    (filters.deadline ? 1 : 0) +
    (filters.language_test ? 1 : 0) +
    filters.modes.length +
    (filters.include_closed ? 1 : 0) +
    (filters.eligible_only ? 1 : 0) +
    (filters.verified_only ? 1 : 0)
  );
}

'use client';

import { useTranslations } from 'next-intl';

import { OpportunityCard } from '@/components/opportunity/opportunity-card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import type { SearchHit } from '@/lib/search/types';

type ExploreResultsProps = {
  rows: SearchHit[];
  isLoading: boolean;
  isFetchingNextPage: boolean;
  isError: boolean;
  hasLoaded: boolean;
  onRetry: () => void;
};

/**
 * The results grid with its loading, empty and error states (DESIGN.md 6.11).
 * Infinite scroll is driven by the parent via the scroll observer; this
 * component stays presentational.
 */
export function ExploreResults({
  rows,
  isLoading,
  isFetchingNextPage,
  isError,
  hasLoaded,
  onRetry,
}: ExploreResultsProps) {
  const t = useTranslations();

  if (isError && rows.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-card p-8 text-center">
        <h2 className="text-lg font-bold text-foreground">{t('pages.explore.loadError')}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{t('pages.explore.loadErrorBody')}</p>
        <Button className="mt-4" onClick={onRetry}>
          {t('explore.retry')}
        </Button>
      </div>
    );
  }

  if (hasLoaded && rows.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-card p-8 text-center">
        <div aria-hidden="true" className="mx-auto size-12 rounded-full bg-brand-100" />
        <h2 className="mt-4 text-lg font-bold text-foreground">{t('pages.explore.emptyTitle')}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{t('pages.explore.emptyBody')}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {isLoading ? (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((index) => (
            <li key={index}>
              <Skeleton className="h-72 rounded-lg" />
            </li>
          ))}
        </ul>
      ) : null}

      {rows.length > 0 ? (
        <>
          {/* The cards use h3, so the list needs its own h2 for a valid outline. */}
          <h2 className="sr-only">{t('pages.explore.title')}</h2>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {rows.map((hit) => (
              <li key={hit.id} className="h-full">
                <OpportunityCard hit={hit} />
              </li>
            ))}
          </ul>
        </>
      ) : null}

      {isFetchingNextPage ? (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((index) => (
            <li key={index}>
              <Skeleton className="h-72 rounded-lg" />
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

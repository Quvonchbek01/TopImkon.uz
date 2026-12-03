import { ArrowRight, MapPin, Sparkles, Star } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { Badge } from '@/components/ui/badge';
import { Link } from '@/lib/i18n/navigation';
import { fieldTags, locationLabel } from '@/lib/search/display';
import type { SearchHit } from '@/lib/search/types';

/**
 * Server-rendered card for the Home strips (Stage 11 performance). It shows what
 * a reader needs to choose a listing — funding, title, organization, place and
 * type — and nothing interactive, so the Home route ships no JavaScript for its
 * twelve cards. Explore keeps the full `OpportunityCard` (save button and
 * eligibility badge).
 */

type HomeListingCardProps = {
  hit: SearchHit;
  locale: string;
};

export async function HomeListingCard({ hit, locale }: HomeListingCardProps) {
  const t = await getTranslations();
  const resolvedLocale = locale as 'uz' | 'ru' | 'en';

  const title = hit.translations[resolvedLocale]?.title ?? hit.translations.en?.title ?? hit.slug;
  const summary =
    hit.translations[resolvedLocale]?.short_summary ?? hit.translations.en?.short_summary ?? null;
  const organization = hit.organization?.name ?? null;
  const location = locationLabel(hit, t('pages.explore.remoteLabel'));
  const field = fieldTags(hit.fields_of_study, 1).shown[0] ?? null;

  return (
    <Link
      href={`/opportunities/${hit.slug}`}
      // Twelve prefetches on a phone would compete with the first paint.
      prefetch={false}
      className="group flex h-full flex-col gap-3 rounded-lg border border-border bg-card p-5 shadow-card transition-[box-shadow,transform] duration-150 ease-out hover:-translate-y-0.5 hover:shadow-raised focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      <div className="flex items-center gap-2">
        <Badge variant={hit.funding_type === 'fully_funded' ? 'teal' : 'neutral'}>
          {hit.funding_type === 'fully_funded' ? (
            <Sparkles aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
          ) : null}
          {t(`funding.${hit.funding_type}`)}
        </Badge>
        {hit.is_featured ? (
          <Star aria-hidden="true" className="size-4 text-sunflower-800" strokeWidth={1.75} />
        ) : null}
        {hit.is_demo ? (
          <Badge variant="outline" size="sm">
            {t('pages.explore.demoBadge')}
          </Badge>
        ) : null}
      </div>

      <div>
        <p className="truncate text-sm font-semibold text-muted-foreground">
          {organization ?? t('pages.explore.organizationUnknown')}
        </p>
        <h3 className="mt-1 line-clamp-2 text-lg font-bold leading-7 text-foreground">{title}</h3>
      </div>

      {summary ? (
        <p className="line-clamp-2 text-sm leading-6 text-muted-foreground">{summary}</p>
      ) : null}

      <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-sm text-muted-foreground">
        <span>{t(`types.${hit.type}`)}</span>
        {location ? (
          <span className="inline-flex items-center gap-1">
            <MapPin aria-hidden="true" className="size-4" strokeWidth={1.75} />
            {location}
          </span>
        ) : null}
        <span>{t(`deadline.${hit.deadline_type === 'rolling' ? 'rolling' : 'noDeadline'}`)}</span>
        {field ? <Badge variant="outline">{t(`fieldsOfStudy.${field}`)}</Badge> : null}
      </div>

      <span className="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-teal-700">
        {t('pages.home.viewListing')}
        <ArrowRight aria-hidden="true" className="size-4" strokeWidth={1.75} />
      </span>
    </Link>
  );
}

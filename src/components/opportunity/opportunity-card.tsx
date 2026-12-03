'use client';

import {
  BadgeCheck,
  CalendarClock,
  CheckCircle2,
  CircleDollarSign,
  CircleHelp,
  GraduationCap,
  MapPin,
  XCircle,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { Badge } from '@/components/ui/badge';
import { badgeFor } from '@/lib/eligibility/badge';
import { todayInTimeZone } from '@/lib/date';
import { Link } from '@/lib/i18n/navigation';
import { typeTone } from '@/lib/opportunity/type-color';
import { isOpportunityType } from '@/lib/opportunity/types';
import { deadlineInfo, deadlineTone, fieldTags, locationLabel } from '@/lib/search/display';
import type { SearchHit } from '@/lib/search/types';
import { useCurrentUserProfile } from '@/lib/profile/use-current-user-profile';
import { useSavedIds } from '@/lib/saved/use-saved-ids';
import { cn } from '@/lib/utils';

import { SaveButton } from './save-button';

type OpportunityCardProps = {
  hit: SearchHit;
  /** Optional locale override for server-rendered cards (e.g. Home). */
  locale?: string;
};

function fallbackInitial(name: string): string {
  return name.trim().charAt(0).toUpperCase() || '?';
}

/**
 * OpportunityCard exactly as DESIGN.md 6.2: organization logo + name, title,
 * meta row, tags and the footer deadline badge. The save button and the
 * eligibility badge arrive in Stages 8 and 7 respectively; there is no match
 * badge in MVP.
 */
export function OpportunityCard({ hit, locale }: OpportunityCardProps) {
  const activeLocale = useLocale();
  const t = useTranslations();
  const profile = useCurrentUserProfile();
  const { saved } = useSavedIds();

  const resolvedLocale = (locale ?? activeLocale) as 'uz' | 'ru' | 'en';
  const title = hit.translations[resolvedLocale]?.title ?? hit.translations.en?.title ?? hit.slug;
  const summary =
    hit.translations[resolvedLocale]?.short_summary ?? hit.translations.en?.short_summary ?? null;

  const organization = hit.organization?.name ?? null;
  const location = locationLabel(hit, t('pages.explore.remoteLabel'));
  const tags = fieldTags(hit.fields_of_study);
  const deadline = deadlineInfo(hit, todayInTimeZone());
  const eligibility = badgeFor(profile, hit, todayInTimeZone());

  return (
    <Link
      href={`/opportunities/${hit.slug}`}
      className={cn(
        'group block h-full rounded-lg border border-border bg-card p-5 shadow-card',
        'transition-[box-shadow,transform] duration-150 ease-out hover:-translate-y-0.5 hover:shadow-raised',
        'focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
        deadline.kind === 'closed' && 'opacity-70 saturate-50',
      )}
    >
      <article className="flex h-full flex-col gap-3">
        {/* Row 1: logo + organization name, save button on the right. */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            {hit.organization?.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={hit.organization.logo_url}
                alt=""
                width={40}
                height={40}
                className="size-10 shrink-0 rounded-xl border border-border bg-surface object-cover"
              />
            ) : (
              <span
                aria-hidden="true"
                className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-peach-100 text-base font-extrabold text-orange-700"
              >
                {fallbackInitial(organization ?? hit.slug)}
              </span>
            )}

            <p className="min-w-0 truncate text-sm font-semibold text-muted-foreground">
              {organization ?? t('pages.explore.organizationUnknown')}
            </p>

            {hit.is_verified ? (
              <span
                className="inline-flex items-center gap-1 text-teal-700"
                title={t('pages.explore.verifiedLabel')}
              >
                <BadgeCheck
                  aria-label={t('pages.explore.verifiedLabel')}
                  className="size-4 shrink-0"
                  strokeWidth={2}
                />
              </span>
            ) : null}
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {hit.is_demo ? (
              <Badge variant="outline" size="sm">
                {t('pages.explore.demoBadge')}
              </Badge>
            ) : null}
            <SaveButton
              opportunityId={hit.id}
              initialSaved={saved.has(hit.id)}
              variant="icon"
              insideLink
            />
          </div>
        </div>

        {/* Title: H3, max two lines. */}
        <h3 className="line-clamp-2 text-lg font-bold leading-7 text-foreground">{title}</h3>

        {/* Meta row: location, funding, level. */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
          {location ? (
            <span className="inline-flex items-center gap-1">
              <MapPin aria-hidden="true" className="size-4" strokeWidth={1.75} />
              {location}
            </span>
          ) : null}

          <span className="inline-flex items-center gap-1">
            <CircleDollarSign aria-hidden="true" className="size-4" strokeWidth={1.75} />
            {t(`funding.${hit.funding_type}`)}
          </span>

          {hit.education_levels.length > 0 ? (
            <span className="inline-flex items-center gap-1">
              <GraduationCap aria-hidden="true" className="size-4" strokeWidth={1.75} />
              {t(`educationLevels.${hit.education_levels[0]}`)}
            </span>
          ) : null}
        </div>

        {/* Tags: type + first field with overflow. */}
        <div className="flex flex-wrap items-center gap-2">
          {isOpportunityType(hit.type) ? (
            <Badge variant={typeTone(hit.type)}>{t(`types.${hit.type}`)}</Badge>
          ) : null}

          {tags.shown.map((field) => (
            <Badge key={field} variant="outline">
              {t(`fieldsOfStudy.${field}`)}
            </Badge>
          ))}

          {tags.overflow > 0 ? (
            <Badge variant="outline" size="sm">
              +{tags.overflow}
            </Badge>
          ) : null}
        </div>

        {summary ? (
          <p className="line-clamp-2 text-sm leading-6 text-muted-foreground">{summary}</p>
        ) : null}

        {/* Footer: deadline badge on the left, eligibility badge on the right. */}
        <div className="mt-auto flex items-center justify-between gap-2 pt-1">
          <DeadlineBadge deadline={deadline} />
          {eligibility ? <EligibilityBadge status={eligibility.status} /> : null}
        </div>
      </article>
    </Link>
  );
}

function EligibilityBadge({ status }: { status: 'eligible' | 'likely' | 'not_eligible' }) {
  const t = useTranslations('eligibility');
  const variant = status === 'eligible' ? 'teal' : status === 'likely' ? 'sunflower' : 'berry';
  const Icon = status === 'eligible' ? CheckCircle2 : status === 'likely' ? CircleHelp : XCircle;
  return (
    <Badge variant={variant}>
      <Icon aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
      {t(`badge.${status}`)}
    </Badge>
  );
}

type DeadlineProps = {
  deadline: ReturnType<typeof deadlineInfo>;
};

function DeadlineBadge({ deadline }: DeadlineProps) {
  const t = useTranslations('deadline');

  if (deadline.kind === 'closed') {
    return (
      <Badge variant="closed">
        <CalendarClock aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
        {t('closed')}
      </Badge>
    );
  }

  if (deadline.kind === 'rolling' || deadline.kind === 'yearly') {
    return (
      <Badge variant="neutral">
        <CalendarClock aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
        {deadline.kind === 'rolling' ? t('rolling') : t('yearly')}
      </Badge>
    );
  }

  if (deadline.kind === 'none') {
    return (
      <Badge variant="outline">
        <CalendarClock aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
        {t('noDeadline')}
      </Badge>
    );
  }

  const tone = deadlineTone(deadline.days ?? 0);
  const label =
    deadline.kind === 'closes_today'
      ? t('closesToday')
      : deadline.kind === 'closes_in'
        ? t('closesIn', { count: deadline.days ?? 0 })
        : t('closesOn', { date: deadline.date ?? '' });

  return (
    <Badge variant={tone}>
      <CalendarClock aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
      {label}
    </Badge>
  );
}

import { BadgeCheck, CalendarClock, Globe2, MapPin } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { Locale } from '@/lib/i18n/routing';
import { daysUntil, deadlineTone, todayInTimeZone, type DeadlineTone } from '@/lib/opportunity/deadline';
import type { OpportunityListItem } from '@/lib/opportunity/search';
import { typeTone } from '@/lib/opportunity/type-color';
import { cn } from '@/lib/utils';

const DEADLINE_VARIANT: Record<DeadlineTone, 'urgent' | 'soon' | 'warning' | 'far' | 'closed'> = {
  urgent: 'urgent',
  soon: 'soon',
  warning: 'warning',
  far: 'far',
  closed: 'closed',
};

/** `YYYY-MM-DD` from the database, rendered as a calendar date. */
function formatDeadline(date: string, locale: Locale) {
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${date}T00:00:00Z`));
}

export function OpportunityCard({
  item,
  locale,
  today = new Date(),
}: {
  item: OpportunityListItem;
  locale: Locale;
  today?: Date;
}) {
  const t = useTranslations('pages.explore');
  const tTypes = useTranslations('types');
  const tFunding = useTranslations('funding');
  const tLevels = useTranslations('levels');

  const deadline = item.deadlineDate ? new Date(`${item.deadlineDate}T00:00:00Z`) : null;
  const daysLeft = deadline ? daysUntil(deadline, todayInTimeZone(today)) : null;
  const tone = deadlineTone(daysLeft);
  const deadlineDate = item.deadlineDate;
  const deadlineText =
    daysLeft === null
      ? null
      : daysLeft < 0
        ? t('closedLabel')
        : daysLeft === 0
          ? t('closesToday')
          : t('closesInDays', { days: daysLeft });

  const location = item.isRemote
    ? t('remoteLabel')
    : item.isHybrid
      ? `${t('hybridLabel')} · ${item.city ?? item.country ?? ''}`.trim()
      : [item.city, item.country].filter(Boolean).join(', ');

  return (
    <Card className="flex h-full flex-col transition-shadow hover:shadow-md">
      <CardHeader className="gap-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span
              aria-hidden="true"
              className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-border bg-peach-100 text-sm font-extrabold text-tag-orange-fg"
            >
              {item.organizationName?.trim().charAt(0).toUpperCase() ?? '?'}
            </span>
            <p className="flex min-w-0 items-center gap-1.5 text-sm font-semibold text-muted-foreground">
              <span className="truncate">{item.organizationName ?? t('organizationUnknown')}</span>
              {item.isVerified ? (
                <span className="inline-flex shrink-0 items-center text-teal-700">
                  <BadgeCheck aria-hidden="true" className="size-4" strokeWidth={1.75} />
                  <span className="sr-only">{t('verifiedLabel')}</span>
                </span>
              ) : null}
            </p>
          </div>

          {item.isDemo ? (
            <Badge variant="outline" size="sm" className="shrink-0">
              {t('demoBadge')}
            </Badge>
          ) : null}
        </div>

        <CardTitle className="text-pretty">{item.title}</CardTitle>

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={typeTone(item.type)}>{tTypes(item.type)}</Badge>
          {item.fundingType !== 'unknown' ? (
            <Badge variant="neutral">{tFunding(item.fundingType)}</Badge>
          ) : null}
          {item.educationLevels[0] ? (
            <span className="text-xs font-semibold text-muted-foreground">
              {tLevels(item.educationLevels[0])}
              {item.educationLevels.length > 1 ? ` +${item.educationLevels.length - 1}` : ''}
            </span>
          ) : null}
        </div>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col gap-4">
        {item.shortSummary ? (
          <p className="line-clamp-3 text-sm leading-6 text-muted-foreground">
            {item.shortSummary}
          </p>
        ) : null}

        <div className="mt-auto flex flex-wrap items-end justify-between gap-x-4 gap-y-2 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            {item.isRemote ? (
              <Globe2 aria-hidden="true" className="size-4" strokeWidth={1.75} />
            ) : (
              <MapPin aria-hidden="true" className="size-4" strokeWidth={1.75} />
            )}
            <span className={cn(!location && 'sr-only')}>{location || t('locationUnknown')}</span>
          </span>

          <span className="inline-flex items-center gap-1.5">
            <CalendarClock aria-hidden="true" className="size-4" strokeWidth={1.75} />
            <span className="sr-only">{t('deadlineLabel')}</span>
            {tone && deadlineText ? (
              <Badge variant={DEADLINE_VARIANT[tone]} size="sm" title={deadlineDate ?? undefined}>
                {deadlineText}
              </Badge>
            ) : (
              <Badge variant="outline" size="sm">
                {item.deadlineType === 'rolling' ? t('rollingLabel') : t('unknownDeadline')}
              </Badge>
            )}
          </span>
        </div>

        {deadlineDate && tone !== 'closed' ? (
          <p className="text-xs text-muted-foreground">{formatDeadline(deadlineDate, locale)}</p>
        ) : null}
      </CardContent>
    </Card>
  );
}

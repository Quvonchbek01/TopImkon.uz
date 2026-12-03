import { getTranslations } from 'next-intl/server';

import { todayInTimeZone } from '@/lib/date';
import { deadlineInfo, deadlineTone } from '@/lib/search/display';

type DeadlineDisplayProps = {
  deadlineType: string;
  deadlineDate: string | null;
  typicalMonth: number | null;
  locale: string;
};

/** Text colour per urgency step, using the themed deadline tokens (DESIGN.md 2.4). */
const TONE_CLASS = {
  urgent: 'text-deadline-urgent-fg',
  soon: 'text-deadline-soon-fg',
  warning: 'text-deadline-warning-fg',
  far: 'text-deadline-far-fg',
} as const;

/**
 * The deadline countdown (DESIGN.md 6.8): a large number + unit coloured by the
 * urgency rules, the exact date below, and words for rolling, unknown and
 * yearly listings. Closed listings never look live.
 */
export async function DeadlineDisplay({
  deadlineType,
  deadlineDate,
  typicalMonth,
  locale,
}: DeadlineDisplayProps) {
  const t = await getTranslations({ locale, namespace: 'facts' });

  const formatDate = (date: string) =>
    new Intl.DateTimeFormat(locale, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(new Date(`${date}T12:00:00Z`));

  const info = deadlineInfo(
    { deadline_type: deadlineType, deadline_date: deadlineDate },
    todayInTimeZone(),
  );

  if (info.kind === 'rolling') {
    return <p className="text-xl font-extrabold text-brown-500">{t('rolling')}</p>;
  }

  if (info.kind === 'yearly') {
    const month = typicalMonth
      ? new Intl.DateTimeFormat(locale, { month: 'long', timeZone: 'UTC' }).format(
          new Date(Date.UTC(2026, typicalMonth - 1, 15)),
        )
      : null;

    return (
      <p className="text-xl font-extrabold text-brown-500">
        {month ? t('yearly', { month }) : t('yearlyUnknown')}
      </p>
    );
  }

  if (info.kind === 'none') {
    return <p className="text-xl font-extrabold text-brown-500">{t('noDeadline')}</p>;
  }

  const exact = info.date ? formatDate(info.date) : '';

  if (info.kind === 'closed') {
    return (
      <div>
        <p className="text-2xl font-extrabold text-brown-500">{t('closed')}</p>
        <p className="mt-1 text-sm text-muted-foreground">{t('closedOn', { date: exact })}</p>
      </div>
    );
  }

  const days = info.days ?? 0;
  const tone = TONE_CLASS[deadlineTone(days)];

  return (
    <div>
      {days === 0 ? (
        <p className={`text-2xl font-extrabold ${tone}`}>{t('today')}</p>
      ) : (
        <p className={`flex items-baseline gap-2 ${tone}`}>
          <span className="tabular-nums text-4xl font-extrabold">{days}</span>
          <span className="text-lg font-bold">
            {days === 1 ? t('day') : t('days', { count: days })}
          </span>
        </p>
      )}
      <p className="mt-1 text-sm text-muted-foreground">{exact}</p>
    </div>
  );
}

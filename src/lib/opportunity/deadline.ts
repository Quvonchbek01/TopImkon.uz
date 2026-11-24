/**
 * Deadline urgency rules. Source: DESIGN.md section 2.4 (under 3 days ->
 * berry, 3-14 days -> orange, 15-30 days -> sunflower, over 30 days -> brown).
 *
 * Pure functions: the card badge and the detail page countdown both use them.
 * Deadlines are calendar dates in Asia/Tashkent and the deadline day itself is
 * inclusive (PROJECT_SPEC.md section 7), so "today" must be resolved there.
 */

export const DEADLINE_TIME_ZONE = 'Asia/Tashkent';

export const DEADLINE_TONES = ['closed', 'urgent', 'soon', 'warning', 'far'] as const;

export type DeadlineTone = (typeof DEADLINE_TONES)[number];

export const URGENT_THRESHOLD_DAYS = 3;
export const SOON_THRESHOLD_DAYS = 14;
export const WARNING_THRESHOLD_DAYS = 30;

/** Today's calendar date in `timeZone`, returned as UTC midnight. */
export function todayInTimeZone(now: Date, timeZone = DEADLINE_TIME_ZONE): Date {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);

  const get = (type: 'year' | 'month' | 'day') =>
    Number(parts.find((part) => part.type === type)?.value ?? '0');

  return new Date(Date.UTC(get('year'), get('month') - 1, get('day')));
}

/** Whole days between today and the deadline. Negative means it has passed. */
export function daysUntil(deadline: Date, today: Date): number {
  const MS_PER_DAY = 24 * 60 * 60 * 1000;
  const deadlineStart = Date.UTC(
    deadline.getUTCFullYear(),
    deadline.getUTCMonth(),
    deadline.getUTCDate(),
  );
  const todayStart = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  return Math.round((deadlineStart - todayStart) / MS_PER_DAY);
}

/** `null` means "no fixed deadline" (rolling, recurring or unknown). */
export function deadlineTone(daysLeft: number | null): DeadlineTone | null {
  if (daysLeft === null) return null;
  if (daysLeft < 0) return 'closed';
  if (daysLeft < URGENT_THRESHOLD_DAYS) return 'urgent';
  if (daysLeft <= SOON_THRESHOLD_DAYS) return 'soon';
  if (daysLeft <= WARNING_THRESHOLD_DAYS) return 'warning';
  return 'far';
}

/** `YYYY-MM-DD` in UTC, used for calendar dates that have no time part. */
export function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 24 * 60 * 60 * 1000);
}

/**
 * Calendar helpers. Listing deadlines are calendar dates in Asia/Tashkent and
 * the deadline day itself is inclusive (PROJECT_SPEC.md sections 4.8 and 7).
 */
export const APP_TIME_ZONE = 'Asia/Tashkent';

/** Today's date in the app time zone as `YYYY-MM-DD`. */
export function todayInTimeZone(now: Date = new Date(), timeZone = APP_TIME_ZONE): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);

  const get = (type: 'year' | 'month' | 'day') =>
    parts.find((part) => part.type === type)?.value ?? '00';

  return `${get('year')}-${get('month')}-${get('day')}`;
}

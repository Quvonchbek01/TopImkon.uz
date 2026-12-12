import type { SearchHit } from './types';

/**
 * Pure display helpers for Explore and Home (DESIGN.md 2.4, 6.2, 6.8).
 * Kept free of message lookups so they are unit-testable; components map the
 * result to next-intl strings.
 */

export type DeadlineKind =
  'closes_today' | 'closes_in' | 'closes_on' | 'closed' | 'rolling' | 'yearly' | 'none';

export type DeadlineInfo = {
  kind: DeadlineKind;
  /** Days until the deadline (0 = today). Present for fixed deadlines. */
  days?: number;
  /** The fixed deadline as `YYYY-MM-DD`. */
  date?: string;
};

/** Whole calendar days between two `YYYY-MM-DD` strings (deadline minus today). */
export function daysUntil(date: string, today: string): number {
  const deadline = new Date(`${date}T00:00:00Z`).getTime();
  const current = new Date(`${today}T00:00:00Z`).getTime();
  return Math.round((deadline - current) / 86_400_000);
}

/**
 * The card's deadline line (DESIGN.md 6.8) and lifecycle (PROJECT_SPEC.md 4.8).
 * A passed fixed deadline is "Closed" whether or not it is still in the
 * seven-day grace window; archived rows never reach the card.
 */
export function deadlineInfo(
  hit: Pick<SearchHit, 'deadline_type' | 'deadline_date'>,
  today: string,
): DeadlineInfo {
  if (hit.deadline_type === 'rolling') return { kind: 'rolling' };
  if (hit.deadline_type === 'yearly_recurring') return { kind: 'yearly' };
  if (hit.deadline_type === 'unknown' || !hit.deadline_date) return { kind: 'none' };

  const days = daysUntil(hit.deadline_date, today);
  if (days < 0) return { kind: 'closed', days, date: hit.deadline_date };
  if (days === 0) return { kind: 'closes_today', days: 0, date: hit.deadline_date };
  if (days <= 7) return { kind: 'closes_in', days, date: hit.deadline_date };
  return { kind: 'closes_on', days, date: hit.deadline_date };
}

/** Urgency badge tone from DESIGN.md 2.4. */
export function deadlineTone(days: number): 'urgent' | 'soon' | 'warning' | 'far' {
  if (days <= 3) return 'urgent';
  if (days <= 14) return 'soon';
  if (days <= 30) return 'warning';
  return 'far';
}

/** City + country, or the caller-supplied "Remote" label. */
export function locationLabel(
  hit: Pick<SearchHit, 'is_remote' | 'is_hybrid' | 'city' | 'country'>,
  remoteLabel: string,
): string {
  if (hit.is_remote) return remoteLabel;
  return [hit.city, hit.country].filter(Boolean).join(', ') || '';
}

/**
 * Field tags shown on the card: one plus a "+N" overflow, and "any_field" is
 * never shown as a tag (DESIGN.md 6.2).
 */
export function fieldTags(fields: string[], max = 1): { shown: string[]; overflow: number } {
  const withoutAny = fields.filter((field) => field !== 'any_field');
  return { shown: withoutAny.slice(0, max), overflow: Math.max(0, withoutAny.length - max) };
}

export function isRemoteOnly(hit: Pick<SearchHit, 'is_remote' | 'is_hybrid'>): boolean {
  return hit.is_remote && !hit.is_hybrid;
}

/**
 * The listing title in a locale, with the same fallback chain the cards use:
 * Uzbek Cyrillic reads Uzbek Latin before English. The slug is the last resort,
 * so a title is never empty — it feeds the JSON-LD `ItemList` on Explore/Home.
 */
export function hitTitle(hit: Pick<SearchHit, 'slug' | 'translations'>, locale: string): string {
  const translations = hit.translations;
  const chain =
    locale === 'uz-Cyrl'
      ? [translations['uz-Cyrl'], translations.uz, translations.en]
      : [translations[locale as 'uz' | 'ru' | 'en'], translations.en];
  return chain.find((entry) => entry?.title)?.title ?? hit.slug;
}

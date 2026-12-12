import { OPPORTUNITY_TYPES, type OpportunityType } from './types';

/**
 * A type landing page is path-based (`/explore/fellowship`) on purpose.
 *
 * A query string is not a separate URL for Google: `/explore?type=fellowship`
 * and `/explore` share one indexable page, so a type could never rank on its
 * own. Giving every type its own crawlable path is how large directories let
 * "topimkon fellowship" land on a page that is already filtered to fellowships.
 */
export function exploreTypePath(type: OpportunityType): string {
  return `/explore/${type}`;
}

/** Every type landing page path, in taxonomy order (hub links and sitemap). */
export function exploreTypePaths(): string[] {
  return OPPORTUNITY_TYPES.map(exploreTypePath);
}

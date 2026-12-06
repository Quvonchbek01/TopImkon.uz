import { type OpportunityType } from './types';

/**
 * Tag colours per type group (DESIGN.md section 2.5). Each family owns one hue
 * so the feed reads as a colourful, scannable mosaic instead of one flat blue.
 * Green is allowed again (owner, 2026-12-06); teal stays reserved for the
 * "verified" mark and berry for errors, but both may appear as tag surfaces.
 */
export type TypeTone =
  | 'blue'
  | 'indigo'
  | 'violet'
  | 'cyan'
  | 'amber'
  | 'rose'
  | 'green'
  | 'teal'
  | 'berry'
  | 'neutral';

export const TYPE_TONE: Record<OpportunityType, TypeTone> = {
  internship: 'indigo',
  job_entry: 'cyan',
  scholarship_bachelor: 'blue',
  scholarship_master: 'violet',
  scholarship_phd: 'indigo',
  grant: 'amber',
  summer_school: 'cyan',
  course: 'green',
  exchange: 'teal',
  volunteering: 'green',
  research_program: 'violet',
  fellowship: 'amber',
  competition: 'rose',
  conference: 'neutral',
};

/** Static classes (never build Tailwind class names dynamically). */
export const TONE_SURFACE: Record<TypeTone, string> = {
  blue: 'bg-tag-blue-bg text-tag-blue-fg',
  indigo: 'bg-tag-indigo-bg text-tag-indigo-fg',
  violet: 'bg-tag-violet-bg text-tag-violet-fg',
  cyan: 'bg-tag-cyan-bg text-tag-cyan-fg',
  amber: 'bg-tag-amber-bg text-tag-amber-fg',
  rose: 'bg-tag-rose-bg text-tag-rose-fg',
  green: 'bg-tag-green-bg text-tag-green-fg',
  teal: 'bg-tag-teal-bg text-tag-teal-fg',
  berry: 'bg-tag-berry-bg text-tag-berry-fg',
  neutral: 'bg-tag-neutral-bg text-tag-neutral-fg',
};

export function typeTone(type: OpportunityType): TypeTone {
  return TYPE_TONE[type];
}

/**
 * Pale, per-hue chip classes: the chip sets its text colour and `.chip-tone`
 * mixes a soft background/border from it. Used by filter chips and shortcuts
 * so they read as many light colours, not one flat fill.
 */
export const TONE_CHIP: Record<TypeTone, string> = {
  blue: 'chip-tone text-tag-blue-fg',
  indigo: 'chip-tone text-tag-indigo-fg',
  violet: 'chip-tone text-tag-violet-fg',
  cyan: 'chip-tone text-tag-cyan-fg',
  amber: 'chip-tone text-tag-amber-fg',
  rose: 'chip-tone text-tag-rose-fg',
  green: 'chip-tone text-tag-green-fg',
  teal: 'chip-tone text-tag-teal-fg',
  berry: 'chip-tone text-tag-berry-fg',
  neutral: 'chip-tone text-tag-neutral-fg',
};

export function typeSurfaceClass(type: OpportunityType): string {
  return TONE_SURFACE[TYPE_TONE[type]];
}

export function typeChipClass(type: OpportunityType): string {
  return TONE_CHIP[TYPE_TONE[type]];
}

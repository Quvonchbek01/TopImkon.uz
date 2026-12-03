import { z } from 'zod';

import { httpUrlSchema } from './taxonomy';

/**
 * User-generated forms from PROJECT_SPEC.md sections 9 and 10 (Stage 8):
 * report (on the detail page) and suggest (on /suggest). Shared by the client
 * form and the server action, so the browser and the server agree, and by the
 * message-key test.
 */

export const REPORT_REASONS = ['expired', 'wrong_info', 'scam'] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

/** The database accepts 2000 characters for both free-text fields. */
export const NOTE_MAX = 2000;

/** The save button only needs a valid listing id. */
export const saveInputSchema = z.object({ opportunityId: z.string().uuid() }).strict();

export const reportInputSchema = z
  .object({
    opportunityId: z.string().uuid(),
    reason: z.enum(REPORT_REASONS),
    details: z.string().trim().max(NOTE_MAX).optional(),
  })
  .strict();

export type ReportInput = z.infer<typeof reportInputSchema>;

export const suggestInputSchema = z
  .object({
    url: httpUrlSchema,
    note: z.string().trim().max(NOTE_MAX).optional(),
  })
  .strict();

export type SuggestInput = z.infer<typeof suggestInputSchema>;

/** A saved-items deadline sort direction for /saved. */
export const SAVED_SORTS = ['deadline', 'saved'] as const;
export type SavedSort = (typeof SAVED_SORTS)[number];

export function parseSavedSort(value: unknown): SavedSort {
  return value === 'saved' ? 'saved' : 'deadline';
}

/**
 * The `created_at` window used by the database limit, mirrored in the UI so a
 * user sees "you can try again tomorrow" before the insert fails.
 */
export const DAILY_LIMIT = 5;

/** Empty optional notes are stored as NULL, not as an empty string. */
export function emptyToNull(value: string | undefined): string | null {
  const trimmed = value?.trim() ?? '';
  return trimmed.length > 0 ? trimmed : null;
}

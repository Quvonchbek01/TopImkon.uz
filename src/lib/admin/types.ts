/**
 * Client-safe admin action results (Stage 9/10). A `'use server'` module may
 * only export async functions, so the shared types live here.
 */

export type AdminActionResult =
  | { ok: true }
  | {
      ok: false;
      error:
        | 'forbidden'
        | 'invalid'
        | 'duplicate'
        | 'save'
        | 'too_large'
        | 'empty'
        | 'unclosed_quote'
        | 'missing_columns';
      /** Form field that failed, e.g. `deadline_date`. */
      path?: string;
      /** Short code from `LISTING_ERROR_MESSAGES`. */
      code?: string;
    };

/** Result of validating an imported CSV on the server. */
export type ImportCheckResult =
  | {
      ok: true;
      total: number;
      valid: number;
      /** Slug -> true when a listing with that slug already exists. */
      duplicates: Record<string, boolean>;
    }
  | {
      ok: false;
      error: 'forbidden' | 'too_large' | 'empty' | 'unclosed_quote' | 'missing_columns';
      missing?: string[];
    };

/** Outcomes a staff member can choose for a report. */
export type QueueOutcome = 'dismissed' | 'hidden' | 'archived';

/** State shown by the listing form after a save attempt. */
export type SaveState = {
  status: 'idle' | 'saved' | 'error';
  error?: 'invalid' | 'duplicate' | 'forbidden' | 'save';
  path?: string;
  code?: string;
  slug?: string;
};

export const initialSaveState: SaveState = { status: 'idle' };

/**
 * Client-safe admin action results (Stage 9). A `'use server'` module may only
 * export async functions, so the shared types live here.
 */

export type AdminActionResult =
  | { ok: true }
  | {
      ok: false;
      error: 'forbidden' | 'invalid' | 'duplicate' | 'save';
      /** Form field that failed, e.g. `deadline_date`. */
      path?: string;
      /** Short code from `LISTING_ERROR_MESSAGES`. */
      code?: string;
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

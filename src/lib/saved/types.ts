/**
 * Client-safe saved-item types (Stage 8). Kept out of `actions.ts` because a
 * `'use server'` module may only export async functions.
 */
export type SaveResult = { ok: true; saved: boolean } | { ok: false; error: 'auth' | 'save' };

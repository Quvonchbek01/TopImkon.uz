/**
 * Client-safe types for the report and suggest forms (Stage 8). Kept out of
 * `actions.ts` because a `'use server'` module may only export async functions.
 */

export type SubmitState = {
  status: 'idle' | 'success' | 'error';
  /** A key under `userContent.errors`, never raw text. */
  error?: 'auth' | 'invalid' | 'dailyLimit' | 'failed';
};

export const initialSubmitState: SubmitState = { status: 'idle' };

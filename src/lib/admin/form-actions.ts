'use server';

import { saveListingAction } from './listing-actions';
import type { SaveState } from './types';

/**
 * Adapter between `useActionState` and the admin server actions: the form's
 * action is bound first, so the signature becomes `(previous, formData)`.
 * A failed save keeps the editor's text on screen and reports a short code.
 */
export async function adminSubmitAction(
  target: (formData: FormData) => Promise<unknown>,
  _previous: SaveState,
  formData: FormData,
): Promise<SaveState> {
  const result = await target(formData);

  // Actions that return nothing (or a plain ok) mean "done, reload to refresh".
  if (result === undefined || result === null) {
    return { status: 'idle' };
  }

  const typed = result as {
    ok?: boolean;
    error?: string;
    path?: string;
    code?: string;
  };

  if (typed.ok) {
    return { status: 'saved', slug: String(formData.get('slug') ?? '') };
  }

  const error =
    typed.error === 'invalid'
      ? 'invalid'
      : typed.error === 'duplicate'
        ? 'duplicate'
        : typed.error === 'forbidden'
          ? 'forbidden'
          : 'save';

  return { status: 'error', error, path: typed.path, code: typed.code };
}

/** Convenience export so pages can pass the listing action without importing two modules. */
export { saveListingAction };

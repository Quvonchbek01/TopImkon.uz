'use server';

import { revalidatePath } from 'next/cache';

import { getSessionUser } from '@/lib/auth/session';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { saveInputSchema } from '@/lib/validation/user-content';

import type { SaveResult } from './types';

/**
 * Saved items (PROJECT_SPEC.md section 10). Writes go through the user's own
 * session: RLS allows a user to insert and delete only their own rows, and the
 * database trigger keeps `saves_count` in sync.
 */

export async function setSavedAction(opportunityId: string, saved: boolean): Promise<SaveResult> {
  const parsed = saveInputSchema.safeParse({ opportunityId });
  if (!parsed.success) return { ok: false, error: 'save' };

  const user = await getSessionUser();
  if (!user) return { ok: false, error: 'auth' };

  const supabase = await createSupabaseServerClient();
  const id = parsed.data.opportunityId;

  if (saved) {
    // Plain insert: an upsert additionally needs the UPDATE grant, which users
    // deliberately do not have on this table (RLS: select, insert, delete).
    const { error } = await supabase
      .from('saved_opportunities')
      .insert({ user_id: user.id, opportunity_id: id });
    // 23505 = already saved (a double click); that is still success.
    if (error && error.code !== '23505') {
      console.error('[saved] insert failed', error.message);
      return { ok: false, error: 'save' };
    }
  } else {
    const { error } = await supabase
      .from('saved_opportunities')
      .delete()
      .eq('user_id', user.id)
      .eq('opportunity_id', id);
    if (error) {
      console.error('[saved] delete failed', error.message);
      return { ok: false, error: 'save' };
    }
  }

  revalidatePath('/saved', 'page');
  return { ok: true, saved };
}

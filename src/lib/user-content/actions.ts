'use server';

import { revalidatePath } from 'next/cache';

import { getSessionUser } from '@/lib/auth/session';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { emptyToNull, reportInputSchema, suggestInputSchema } from '@/lib/validation/user-content';

import type { SubmitState } from './types';

/**
 * User reports and suggestions (PROJECT_SPEC.md section 9, Stage 8). Both need
 * a signed-in user; the database enforces five per user per 24 hours and this
 * action turns that rule into a friendly message key.
 */

/** The trigger raises a check_violation with "Daily limit" in the message. */
function isDailyLimit(message: string | undefined): boolean {
  return Boolean(message && /daily limit/i.test(message));
}

export async function reportOpportunityAction(formData: FormData): Promise<SubmitState> {
  const locale = String(formData.get('locale') ?? '');
  const parsed = reportInputSchema.safeParse({
    opportunityId: String(formData.get('opportunityId') ?? ''),
    reason: String(formData.get('reason') ?? ''),
    details: String(formData.get('details') ?? ''),
  });

  if (!parsed.success) return { status: 'error', error: 'invalid' };

  const user = await getSessionUser();
  if (!user) return { status: 'error', error: 'auth' };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from('reports').insert({
    opportunity_id: parsed.data.opportunityId,
    user_id: user.id,
    reason: parsed.data.reason,
    details: emptyToNull(parsed.data.details),
  });

  if (error) {
    console.error('[report] insert failed', error.message);
    return { status: 'error', error: isDailyLimit(error.message) ? 'dailyLimit' : 'failed' };
  }

  revalidatePath(`/${locale}/opportunities/${String(formData.get('slug') ?? '')}`);
  return { status: 'success' };
}

export async function suggestOpportunityAction(formData: FormData): Promise<SubmitState> {
  const parsed = suggestInputSchema.safeParse({
    url: String(formData.get('url') ?? ''),
    note: String(formData.get('note') ?? ''),
  });

  if (!parsed.success) return { status: 'error', error: 'invalid' };

  const user = await getSessionUser();
  if (!user) return { status: 'error', error: 'auth' };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from('suggestions').insert({
    user_id: user.id,
    url: parsed.data.url,
    note: emptyToNull(parsed.data.note),
  });

  if (error) {
    console.error('[suggest] insert failed', error.message);
    return { status: 'error', error: isDailyLimit(error.message) ? 'dailyLimit' : 'failed' };
  }

  return { status: 'success' };
}

'use server';

import { revalidatePath } from 'next/cache';

import { getStaff } from '@/lib/admin/access';
import { writeAudit } from '@/lib/admin/audit';
import { createSupabaseServerClient } from '@/lib/supabase/server';

import type { AdminActionResult, QueueOutcome } from './types';

/**
 * Reports and suggestions queues (PROJECT_SPEC.md section 11, Stage 9).
 *
 * Report actions: dismiss (no change to the listing), hide (draft it) and
 * archive. Suggestions: reject, or convert to a draft listing that the editor
 * then completes on the normal listing form.
 */

export async function resolveReportAction(
  reportId: string,
  outcome: QueueOutcome,
): Promise<AdminActionResult> {
  const staff = await getStaff();
  if (!staff) return { ok: false, error: 'forbidden' };

  const supabase = await createSupabaseServerClient();
  const { data: report, error: readError } = await supabase
    .from('reports')
    .select('id, opportunity_id')
    .eq('id', reportId)
    .single();

  if (readError || !report) return { ok: false, error: 'save' };

  const { error } = await supabase.from('reports').update({ status: outcome }).eq('id', reportId);
  if (error) {
    console.error('[admin] report update', error.message);
    return { ok: false, error: 'save' };
  }

  if (outcome !== 'dismissed' && report.opportunity_id) {
    const nextStatus = outcome === 'hidden' ? 'draft' : 'archived';
    const { error: listingError } = await supabase
      .from('opportunities')
      .update({ status: nextStatus })
      .eq('id', report.opportunity_id);
    if (listingError) console.error('[admin] report listing', listingError.message);
  }

  await writeAudit({
    actor: staff.id,
    action: `report.${outcome}`,
    entity: 'report',
    entityId: reportId,
    diff: { opportunity_id: report.opportunity_id },
  });

  revalidatePath('/explore', 'page');
  return { ok: true };
}

/** Restores a listing that has been on hold (or hidden) back to published. */
export async function restoreListingAction(id: string): Promise<AdminActionResult> {
  const staff = await getStaff();
  if (!staff) return { ok: false, error: 'forbidden' };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from('opportunities')
    .update({ status: 'published' })
    .eq('id', id);
  if (error) return { ok: false, error: 'save' };

  await writeAudit({
    actor: staff.id,
    action: 'listing.restore',
    entity: 'opportunity',
    entityId: id,
  });
  revalidatePath('/explore', 'page');
  return { ok: true };
}

export async function rejectSuggestionAction(id: string): Promise<AdminActionResult> {
  const staff = await getStaff();
  if (!staff) return { ok: false, error: 'forbidden' };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from('suggestions').update({ status: 'rejected' }).eq('id', id);
  if (error) return { ok: false, error: 'save' };

  await writeAudit({
    actor: staff.id,
    action: 'suggestion.reject',
    entity: 'suggestion',
    entityId: id,
  });
  return { ok: true };
}

/**
 * Converts a suggestion into a minimal draft listing. Anything the reviewer
 * still needs to fill in stays clearly empty (the draft never looks published);
 * the reviewer opens it in the listing form next.
 */
export async function convertSuggestionAction(id: string): Promise<AdminActionResult> {
  const staff = await getStaff();
  if (!staff) return { ok: false, error: 'forbidden' };

  const supabase = await createSupabaseServerClient();
  const { data: suggestion, error: readError } = await supabase
    .from('suggestions')
    .select('id, url, note, status')
    .eq('id', id)
    .single();

  if (readError || !suggestion) return { ok: false, error: 'save' };
  if (suggestion.status !== 'new') return { ok: false, error: 'save' };

  // Draft with the suggested link as its source; a name the reviewer replaces.
  const baseSlug = `suggested-${suggestion.id.slice(0, 8)}`;
  const { data: organization } = await supabase
    .from('organizations')
    .insert({ name: `Suggested source ${suggestion.id.slice(0, 8)}` })
    .select('id')
    .single();

  if (!organization) return { ok: false, error: 'save' };

  const { data: listing, error: insertError } = await supabase
    .from('opportunities')
    .insert({
      slug: baseSlug,
      organization_id: organization.id,
      type: 'course',
      country: 'UZ',
      region: 'central_asia',
      funding_type: 'unknown',
      deadline_type: 'unknown',
      application_url: suggestion.url,
      source_url: suggestion.url,
      status: 'draft',
    })
    .select('id')
    .single();

  if (insertError || !listing) {
    console.error('[admin] suggestion conversion', insertError?.message);
    return { ok: false, error: 'save' };
  }

  await supabase.from('suggestions').update({ status: 'converted' }).eq('id', id);

  await writeAudit({
    actor: staff.id,
    action: 'suggestion.convert',
    entity: 'suggestion',
    entityId: id,
    diff: { opportunity_id: listing.id },
  });

  return { ok: true };
}

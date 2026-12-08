'use server';

import { revalidatePath } from 'next/cache';

import { getStaff } from '@/lib/admin/access';
import { writeAudit } from '@/lib/admin/audit';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import {
  firstListingError,
  listingFormSchema,
  parseListingForm,
  parseTranslationForm,
  type ListingFormData,
} from '@/lib/validation/admin-listing';

import type { AdminActionResult } from './types';

/**
 * Admin listing writes (PROJECT_SPEC.md section 11, Stage 9). Each action
 * re-checks the role on the server, validates the whole form with Zod, writes
 * with the staff member's session (RLS backs it up) and appends to the audit
 * log. Public pages are revalidated after a change so publish is visible at once.
 */

const LOCALES = ['uz', 'uz_cyrl', 'ru', 'en'] as const;

function buildListing(form: FormData) {
  const translations = LOCALES.map((locale) => parseTranslationForm(form, locale)).filter(
    (translation) => translation.title.length > 0,
  );

  const parsed = listingFormSchema.safeParse({
    ...parseListingForm(form),
    translations,
  });

  return parsed;
}

function listingColumns(data: ListingFormData) {
  return {
    slug: data.slug,
    type: data.type,
    country: data.country,
    region: data.region,
    city: data.city,
    is_remote: data.is_remote,
    is_hybrid: data.is_hybrid,
    funding_type: data.funding_type,
    funding_details: data.funding_details,
    stipend_amount: data.stipend_amount,
    currency: data.currency,
    deadline_type: data.deadline_type,
    deadline_date: data.deadline_date,
    typical_month: data.typical_month,
    start_date: data.start_date,
    duration_months: data.duration_months,
    education_levels: data.education_levels,
    fields_of_study: data.fields_of_study,
    nationality_rule: data.nationality_rule,
    nationality_countries: data.nationality_countries,
    min_gpa: data.min_gpa,
    gpa_scale: data.gpa_scale,
    age_min: data.age_min,
    age_max: data.age_max,
    required_documents: data.required_documents,
    application_url: data.application_url,
    source_url: data.source_url,
    status: data.status,
  };
}

/** Finds the organization by name or creates it (case-insensitive). */
async function resolveOrganization(name: string): Promise<string | null> {
  const supabase = await createSupabaseServerClient();

  const { data: existing } = await supabase
    .from('organizations')
    .select('id')
    .ilike('name', name)
    .maybeSingle();
  if (existing) return existing.id;

  const { data: created, error } = await supabase
    .from('organizations')
    .insert({ name })
    .select('id')
    .single();
  if (error || !created) {
    console.error('[admin] organization', error?.message);
    return null;
  }
  return created.id;
}

async function saveTranslations(opportunityId: string, data: ListingFormData) {
  const supabase = await createSupabaseServerClient();
  for (const translation of data.translations) {
    const { error } = await supabase.from('opportunity_translations').upsert(
      {
        opportunity_id: opportunityId,
        locale: translation.locale,
        title: translation.title,
        short_summary: translation.short_summary,
        description_md: translation.description_md,
        benefits: translation.benefits,
        how_to_apply: translation.how_to_apply,
      },
      { onConflict: 'opportunity_id,locale' },
    );
    if (error) {
      console.error('[admin] translation', error.message);
      return false;
    }
  }
  return true;
}

export async function saveListingAction(formData: FormData): Promise<AdminActionResult> {
  const locale = String(formData.get('locale') ?? 'uz');
  const staff = await getStaff();
  if (!staff) return { ok: false, error: 'forbidden' };

  const parsed = buildListing(formData);
  if (!parsed.success) {
    const { path, code } = firstListingError(parsed.error);
    return { ok: false, error: 'invalid', path, code };
  }

  const id = String(formData.get('id') ?? '');
  const organizationId = await resolveOrganization(parsed.data.organization_name);
  if (!organizationId) return { ok: false, error: 'save' };

  const supabase = await createSupabaseServerClient();
  const columns = listingColumns(parsed.data);

  let opportunityId = id;
  if (id) {
    const { data, error } = await supabase
      .from('opportunities')
      .update(columns)
      .eq('id', id)
      .select('id, is_verified, last_verified_at')
      .single();
    if (error || !data) {
      console.error('[admin] listing update', error?.message);
      return { ok: false, error: error?.code === '23505' ? 'duplicate' : 'save' };
    }
    opportunityId = data.id;
  } else {
    const { data, error } = await supabase
      .from('opportunities')
      .insert({ ...columns, organization_id: organizationId })
      .select('id')
      .single();
    if (error || !data) {
      console.error('[admin] listing insert', error?.message);
      return { ok: false, error: error?.code === '23505' ? 'duplicate' : 'save' };
    }
    opportunityId = data.id;
  }

  const savedTranslations = await saveTranslations(opportunityId, parsed.data);
  if (!savedTranslations) return { ok: false, error: 'save' };
  await writeAudit({
    actor: staff.id,
    action: id ? 'listing.update' : 'listing.create',
    entity: 'opportunity',
    entityId: opportunityId,
    diff: { status: parsed.data.status, slug: parsed.data.slug },
  });

  revalidatePath(`/${locale}/admin`);
  revalidatePath(`/${locale}/admin/listings`);
  revalidatePath(`/${locale}/explore`);
  revalidatePath(`/${locale}`, 'layout');

  return { ok: true };
}

/** One-click status change from the listings table. */
export async function setListingStatusAction(
  id: string,
  status: 'draft' | 'published' | 'archived',
): Promise<AdminActionResult> {
  const staff = await getStaff();
  if (!staff) return { ok: false, error: 'forbidden' };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from('opportunities').update({ status }).eq('id', id);
  if (error) {
    console.error('[admin] status', error.message);
    return { ok: false, error: 'save' };
  }

  await writeAudit({
    actor: staff.id,
    action: `listing.${status}`,
    entity: 'opportunity',
    entityId: id,
  });
  revalidatePath('/explore', 'page');
  return { ok: true };
}

/** Verify toggle: on sets `last_verified_at` to now, off clears both. */
export async function toggleVerifiedAction(
  id: string,
  verified: boolean,
): Promise<AdminActionResult> {
  const staff = await getStaff();
  if (!staff) return { ok: false, error: 'forbidden' };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from('opportunities')
    .update({
      is_verified: verified,
      last_verified_at: verified ? new Date().toISOString() : null,
    })
    .eq('id', id);
  if (error) return { ok: false, error: 'save' };

  await writeAudit({
    actor: staff.id,
    action: verified ? 'listing.verify' : 'listing.unverify',
    entity: 'opportunity',
    entityId: id,
  });
  revalidatePath('/explore', 'page');
  return { ok: true };
}

export async function toggleFeaturedAction(
  id: string,
  featured: boolean,
): Promise<AdminActionResult> {
  const staff = await getStaff();
  if (!staff) return { ok: false, error: 'forbidden' };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from('opportunities')
    .update({ is_featured: featured })
    .eq('id', id);
  if (error) return { ok: false, error: 'save' };

  await writeAudit({
    actor: staff.id,
    action: featured ? 'listing.feature' : 'listing.unfeature',
    entity: 'opportunity',
    entityId: id,
  });
  return { ok: true };
}

/** Re-verification shortcut used by the dashboard list. */
export async function markVerifiedAction(id: string): Promise<AdminActionResult> {
  return toggleVerifiedAction(id, true);
}

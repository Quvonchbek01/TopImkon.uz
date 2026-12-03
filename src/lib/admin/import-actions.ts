'use server';

import { revalidatePath } from 'next/cache';

import { getStaff } from './access';
import { writeAudit } from './audit';
import { parseCsv } from '@/lib/import/csv';
import { checkHeader, parseImportFile, type RowListing } from '@/lib/import/parse';
import { createSupabaseServerClient } from '@/lib/supabase/server';

import type { ImportCheckResult } from './types';

/**
 * CSV import (PROJECT_SPEC.md section 6, Stage 10). The browser parses the file
 * for the live preview; the server re-reads the same text before committing, so
 * a modified client cannot slip invalid rows in. Committed rows always start as
 * drafts, and a failure in the middle rolls everything back.
 */

const MAX_BYTES = 3 * 1024 * 1024;

/** Slugs that already exist in the catalogue. */
async function existingSlugs(slugs: string[]): Promise<Set<string>> {
  const found = new Set<string>();
  const unique = [...new Set(slugs)];
  if (unique.length === 0) return found;

  const supabase = await createSupabaseServerClient();
  for (let start = 0; start < unique.length; start += 200) {
    const chunk = unique.slice(start, start + 200);
    const { data, error } = await supabase.from('opportunities').select('slug').in('slug', chunk);
    if (error) {
      console.error('[import] duplicate check', error.message);
      continue;
    }
    for (const row of data ?? []) found.add(row.slug);
  }
  return found;
}

export type DuplicateCheck = Record<string, boolean>;

/** Called by the preview with the rows it considers valid. */
export async function checkDuplicatesAction(slugs: string[]): Promise<DuplicateCheck> {
  const staff = await getStaff();
  if (!staff) return {};

  const clean = [...new Set(slugs.filter((slug) => typeof slug === 'string'))];
  const existing = await existingSlugs(clean);
  const result: DuplicateCheck = {};
  for (const slug of clean) result[slug] = existing.has(slug);
  return result;
}

/** Re-validates an uploaded file on the server (same rules as the preview). */
export async function checkImportAction(text: string): Promise<ImportCheckResult> {
  const staff = await getStaff();
  if (!staff) return { ok: false, error: 'forbidden' };
  if (text.length > MAX_BYTES) return { ok: false, error: 'too_large' };

  const parsed = parseCsv(text);
  if (!parsed.ok) return { ok: false, error: parsed.error };

  const header = checkHeader(parsed.header);
  if (header.missing.length > 0) {
    return { ok: false, error: 'missing_columns', missing: header.missing };
  }

  const summary = parseImportFile(parsed.header, parsed.rows);
  const valid = summary.rows.flatMap((row) => (row.data ? [row.data.slug] : []));
  const existing = await existingSlugs(valid);
  const duplicates: Record<string, boolean> = {};
  for (const slug of valid) duplicates[slug] = existing.has(slug);

  return {
    ok: true,
    total: summary.total,
    valid: valid.filter((slug) => !existing.has(slug)).length,
    duplicates,
  };
}

export type CommitResult =
  | { ok: true; imported: number; skipped: number }
  | {
      ok: false;
      error:
        | 'forbidden'
        | 'too_large'
        | 'empty'
        | 'unclosed_quote'
        | 'missing_columns'
        | 'duplicate'
        | 'save';
    };

/** Parses and validates the text the same way the preview did. */
function read(text: string) {
  const parsed = parseCsv(text);
  if (!parsed.ok) return { ok: false as const, error: parsed.error };

  const header = checkHeader(parsed.header);
  if (header.missing.length > 0) return { ok: false as const, error: 'missing_columns' as const };

  const summary = parseImportFile(parsed.header, parsed.rows);
  const valid: RowListing[] = summary.rows.flatMap((row) => (row.data ? [row.data] : []));
  if (summary.total === 0 || valid.length === 0)
    return { ok: false as const, error: 'empty' as const };

  return { ok: true as const, valid };
}

export async function commitImportAction(text: string): Promise<CommitResult> {
  const staff = await getStaff();
  if (!staff) return { ok: false, error: 'forbidden' };
  if (text.length > MAX_BYTES) return { ok: false, error: 'too_large' };

  const checked = read(text);
  if (!checked.ok) return { ok: false, error: checked.error };

  const existing = await existingSlugs(checked.valid.map((row) => row.slug));
  const toInsert = checked.valid.filter((row) => !existing.has(row.slug));
  const skipped = checked.valid.length - toInsert.length;
  if (toInsert.length === 0) return { ok: true, imported: 0, skipped };

  const supabase = await createSupabaseServerClient();

  // Organizations: reuse an existing name (any case) or create it once.
  const organizationIds = new Map<string, string>();
  const createdOrganizations: string[] = [];
  for (const name of [...new Set(toInsert.map((row) => row.organization))]) {
    const { data: found } = await supabase
      .from('organizations')
      .select('id')
      .ilike('name', name)
      .maybeSingle();
    if (found) {
      organizationIds.set(name, found.id);
      continue;
    }

    const { data: created, error } = await supabase
      .from('organizations')
      .insert({ name })
      .select('id')
      .single();
    if (error || !created) {
      console.error('[import] organization', error?.message);
      if (createdOrganizations.length > 0) {
        await supabase.from('organizations').delete().in('id', createdOrganizations);
      }
      return { ok: false, error: 'save' };
    }
    createdOrganizations.push(created.id);
    organizationIds.set(name, created.id);
  }

  const rows = toInsert.map((row) => ({
    slug: row.slug,
    organization_id: organizationIds.get(row.organization)!,
    type: row.type,
    country: row.country,
    region: row.region,
    city: row.city,
    is_remote: row.is_remote,
    funding_type: row.funding_type,
    deadline_type: row.deadline_type,
    deadline_date: row.deadline_date,
    duration_months: row.duration_months,
    education_levels: row.education_levels,
    fields_of_study: row.fields_of_study,
    application_url: row.application_url,
    source_url: row.source_url,
    status: 'draft' as const,
  }));

  const insertedIds: string[] = [];
  const rollback = async () => {
    if (insertedIds.length > 0) {
      await supabase.from('opportunity_translations').delete().in('opportunity_id', insertedIds);
      await supabase.from('opportunities').delete().in('id', insertedIds);
    }
    if (createdOrganizations.length > 0) {
      await supabase.from('organizations').delete().in('id', createdOrganizations);
    }
  };

  for (let start = 0; start < rows.length; start += 100) {
    const batch = rows.slice(start, start + 100);
    const { data, error } = await supabase.from('opportunities').insert(batch).select('id, slug');

    if (error || !data) {
      console.error('[import] insert', error?.message);
      await rollback();
      return { ok: false, error: error?.code === '23505' ? 'duplicate' : 'save' };
    }

    const translations = data.flatMap((item) => {
      insertedIds.push(item.id);
      const source = toInsert.find((row) => row.slug === item.slug);
      if (!source) return [];
      return source.translations.map((translation) => ({
        opportunity_id: item.id,
        locale: translation.locale,
        title: translation.title,
        short_summary: translation.short_summary,
      }));
    });

    if (translations.length > 0) {
      const { error: translationError } = await supabase
        .from('opportunity_translations')
        .insert(translations);
      if (translationError) {
        console.error('[import] translation', translationError.message);
        await rollback();
        return { ok: false, error: 'save' };
      }
    }
  }

  await writeAudit({
    actor: staff.id,
    action: 'listing.import',
    entity: 'opportunity',
    entityId: null,
    diff: { imported: insertedIds.length, skipped },
  });

  revalidatePath('/admin/listings');
  return { ok: true, imported: insertedIds.length, skipped };
}

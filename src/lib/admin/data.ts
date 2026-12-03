/**
 * Read queries behind the admin panel (PROJECT_SPEC.md section 11, Stage 9).
 * They run with the staff member's session, so the staff RLS policies are the
 * second line of defence behind `requireStaff()`. A missing configuration or a
 * failed query never throws: the page shows zeroes instead of an error screen.
 */

import type { Tables } from '@/lib/database.types';
import { todayInTimeZone } from '@/lib/date';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export type DashboardCounts = {
  published: number;
  drafts: number;
  held: number;
  archived: number;
  openReports: number;
  newSuggestions: number;
};

export type ReportRow = Tables<'reports'> & {
  opportunities: {
    slug: string;
    type: string;
    status: string;
    opportunity_translations: { locale: string; title: string }[];
  } | null;
};

export type DashboardData = {
  counts: DashboardCounts;
  closingSoon: Tables<'opportunities'>[];
  needsReverification: Tables<'opportunities'>[];
  openReports: ReportRow[];
  newSuggestions: Tables<'suggestions'>[];
};

/** A client or `null` when Supabase is not configured or unreachable. */
async function client() {
  try {
    return await createSupabaseServerClient();
  } catch (error) {
    console.error('[admin] Supabase client unavailable', error);
    return null;
  }
}

async function countByStatus(
  table: 'opportunities' | 'reports' | 'suggestions',
  column: string,
  value: string,
): Promise<number> {
  const supabase = await client();
  if (!supabase) return 0;

  const { count, error } = await supabase
    .from(table)
    .select('*', { count: 'exact', head: true })
    .eq(column, value);
  if (error) console.error(`[admin] count ${table}.${column} failed`, error.message);
  return count ?? 0;
}

export async function fetchDashboard(): Promise<DashboardData> {
  const supabase = await client();
  const today = todayInTimeZone();
  const in30Days = new Date(Date.parse(`${today}T00:00:00Z`) + 30 * 86_400_000)
    .toISOString()
    .slice(0, 10);
  const staleBefore = new Date(Date.now() - 90 * 86_400_000).toISOString();

  const [published, drafts, held, archived, openReportsCount, newSuggestionsCount] =
    await Promise.all([
      countByStatus('opportunities', 'status', 'published'),
      countByStatus('opportunities', 'status', 'draft'),
      countByStatus('opportunities', 'status', 'reported_hold'),
      countByStatus('opportunities', 'status', 'archived'),
      countByStatus('reports', 'status', 'open'),
      countByStatus('suggestions', 'status', 'new'),
    ]);

  const empty = { data: [] as Tables<'opportunities'>[], error: null };
  if (!supabase) {
    return {
      counts: {
        published,
        drafts,
        held,
        archived,
        openReports: openReportsCount,
        newSuggestions: newSuggestionsCount,
      },
      closingSoon: [],
      needsReverification: [],
      openReports: [],
      newSuggestions: [],
    };
  }

  const closingSoon = await supabase
    .from('opportunities')
    .select('*')
    .eq('status', 'published')
    .eq('deadline_type', 'fixed')
    .gte('deadline_date', today)
    .lte('deadline_date', in30Days)
    .order('deadline_date', { ascending: true })
    .limit(8);

  const needsReverification = await supabase
    .from('opportunities')
    .select('*')
    .eq('status', 'published')
    .eq('is_verified', true)
    .not('last_verified_at', 'is', null)
    .lt('last_verified_at', staleBefore)
    .order('last_verified_at', { ascending: true })
    .limit(8);

  const openReports = await supabase
    .from('reports')
    .select('*, opportunities(slug, type, status, opportunity_translations(locale, title))')
    .eq('status', 'open')
    .order('created_at', { ascending: false })
    .limit(10);

  const newSuggestions = await supabase
    .from('suggestions')
    .select('*')
    .eq('status', 'new')
    .order('created_at', { ascending: false })
    .limit(10);

  if (closingSoon.error) console.error('[admin] closing soon', closingSoon.error.message);
  if (needsReverification.error) {
    console.error('[admin] re-verification', needsReverification.error.message);
  }
  if (openReports.error) console.error('[admin] open reports', openReports.error.message);
  if (newSuggestions.error) console.error('[admin] suggestions', newSuggestions.error.message);

  return {
    counts: {
      published,
      drafts,
      held,
      archived,
      openReports: openReportsCount,
      newSuggestions: newSuggestionsCount,
    },
    closingSoon: closingSoon.data ?? empty.data,
    needsReverification: needsReverification.data ?? empty.data,
    openReports: (openReports.data ?? []) as unknown as ReportRow[],
    newSuggestions: newSuggestions.data ?? [],
  };
}

export type ListingFilter = 'all' | 'draft' | 'published' | 'reported_hold' | 'archived';

export type ListingRow = Tables<'opportunities'> & {
  organizations: { name: string } | null;
  opportunity_translations: { locale: string; title: string }[];
};

export async function fetchListings(filter: ListingFilter, query: string): Promise<ListingRow[]> {
  const supabase = await client();
  if (!supabase) return [];

  let request = supabase
    .from('opportunities')
    .select('*, organizations(name), opportunity_translations(locale, title)')
    .order('updated_at', { ascending: false })
    .limit(100);

  if (filter !== 'all') request = request.eq('status', filter);
  if (query.trim()) request = request.ilike('slug', `%${query.trim()}%`);

  const { data, error } = await request;
  if (error) console.error('[admin] listings', error.message);
  return (data ?? []) as unknown as ListingRow[];
}

export type ListingDetail = Tables<'opportunities'> & {
  organizations: { name: string } | null;
  opportunity_translations: Tables<'opportunity_translations'>[];
};

export async function fetchListing(id: string): Promise<ListingDetail | null> {
  const supabase = await client();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from('opportunities')
    .select('*, organizations(name), opportunity_translations(*)')
    .eq('id', id)
    .maybeSingle();

  if (error) console.error('[admin] listing', error.message);
  return data as unknown as ListingDetail | null;
}

export async function fetchReports(status: 'open' | 'reviewing' | 'all'): Promise<ReportRow[]> {
  const supabase = await client();
  if (!supabase) return [];

  let request = supabase
    .from('reports')
    .select('*, opportunities(slug, type, status, opportunity_translations(locale, title))')
    .order('created_at', { ascending: false })
    .limit(100);

  if (status !== 'all') request = request.eq('status', status);

  const { data, error } = await request;
  if (error) console.error('[admin] reports', error.message);
  return (data ?? []) as unknown as ReportRow[];
}

export async function fetchSuggestions(status: 'new' | 'all'): Promise<Tables<'suggestions'>[]> {
  const supabase = await client();
  if (!supabase) return [];

  let request = supabase
    .from('suggestions')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);

  if (status !== 'all') request = request.eq('status', status);

  const { data, error } = await request;
  if (error) console.error('[admin] suggestions', error.message);
  return data ?? [];
}

export type AuditLogRow = {
  id: number;
  actor: string | null;
  action: string;
  entity: string;
  entity_id: string | null;
  diff: Record<string, unknown> | null;
  created_at: string;
};

/** The audit table is service-role only; this runs on an admin page behind requireStaff(). */
export async function fetchAuditLog(limit = 50): Promise<AuditLogRow[]> {
  try {
    const { createSupabaseAdminClient } = await import('@/lib/supabase/admin');
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin
      .from('audit_log')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);
    if (error) console.error('[admin] audit', error.message);
    return (data ?? []) as AuditLogRow[];
  } catch (error) {
    console.error('[admin] audit unavailable', error);
    return [];
  }
}

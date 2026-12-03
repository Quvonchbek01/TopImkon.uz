'use server';

/**
 * Records one approximate page view (Stage 7, PROJECT_SPEC.md section 10).
 * Calls the `record_opportunity_view` RPC, which is SECURITY DEFINER and
 * increments `views_count` atomically for published rows only. The client
 * fires it at most once per session per listing; nothing is returned.
 */
export async function recordOpportunityView(id: string): Promise<void> {
  if (typeof id !== 'string' || !/^[0-9a-fA-F-]{36}$/.test(id)) return;

  try {
    const { createSupabaseServerClient } = await import('@/lib/supabase/server');
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.rpc('record_opportunity_view', { p_id: id });
    if (error) console.error('[detail] view count failed', error.message);
  } catch (error) {
    console.error('[detail] view count skipped', error);
  }
}

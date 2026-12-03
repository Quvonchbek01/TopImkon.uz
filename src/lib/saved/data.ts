import type { Json } from '@/lib/database.types';
import type { SearchHit, SearchResult } from '@/lib/search/types';
import { createSupabaseServerClient } from '@/lib/supabase/server';

import type { SavedSort } from '@/lib/validation/user-content';

/**
 * The /saved page data (PROJECT_SPEC.md section 10): every saved listing with
 * the same card shape Explore uses. Asking the search RPC for this user's saved
 * ids keeps the lifecycle rules identical (closed and held rows drop out), and
 * the query runs once for the deadline order.
 */

export const SAVED_PAGE_SIZE = 60;

export async function fetchSavedIds(userId: string): Promise<string[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from('saved_opportunities')
    .select('opportunity_id')
    .eq('user_id', userId);

  if (error) {
    console.error('[saved] could not read saved ids', error.message);
    return [];
  }

  return (data ?? []).map((row) => row.opportunity_id);
}

/**
 * Builds the cards for the saved ids. `deadline` order is the RPC's deadline
 * sort; `saved` order restores the newest-saved-first sequence from the ids.
 */
export async function fetchSavedCards(ids: string[], sort: SavedSort): Promise<SearchHit[]> {
  if (ids.length === 0) return [];

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc('search_opportunities', {
    params: { ids, sort: 'deadline', limit: SAVED_PAGE_SIZE } as Json,
  });

  if (error) {
    console.error('[saved] search RPC failed', error.message);
    throw new Error('saved_cards_failed');
  }

  const rows = (data as unknown as SearchResult).rows;

  if (sort === 'saved') {
    const order = new Map(ids.map((id, index) => [id, index]));
    return [...rows].sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
  }

  return rows;
}

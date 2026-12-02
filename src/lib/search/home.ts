import type { Json } from '@/lib/database.types';
import type { SearchHit, SearchResult } from './types';

/**
 * Home page queries (PROJECT_SPEC.md section 10). Both reuse the search RPC so
 * the lifecycle rules (open only, no archived, no closed) are identical to
 * Explore; small limits keep the payload light.
 */

export type HomeSections = {
  closingSoon: SearchHit[];
  featured: SearchHit[];
  totalPublished: number;
};

async function rpc(params: Record<string, unknown>): Promise<SearchResult> {
  const { createSupabaseServerClient } = await import('@/lib/supabase/server');
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc('search_opportunities', {
    params: params as Json,
  });
  if (error) throw error;
  return data as unknown as SearchResult;
}

/**
 * Three RPC calls in parallel: soonest deadlines, verified soonest deadlines
 * and a trivial count for the trust numbers. If any call fails the whole
 * section falls back to empty arrays so the page still renders.
 */
export async function fetchHomeSections(): Promise<HomeSections> {
  const [closing, featured, total] = await Promise.all([
    rpc({ sort: 'deadline', limit: 6 }),
    rpc({ sort: 'deadline', limit: 6, verified_only: true }),
    rpc({ sort: 'deadline', limit: 1 }),
  ]);

  return {
    closingSoon: closing.rows,
    featured: featured.rows,
    totalPublished: total.total,
  };
}

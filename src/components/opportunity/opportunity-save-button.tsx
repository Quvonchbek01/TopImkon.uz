import { SaveButton } from '@/components/opportunity/save-button';
import { getSessionUser } from '@/lib/auth/session';
import { createSupabaseServerClient } from '@/lib/supabase/server';

/**
 * The detail page's save button. The visitor's saved row is read on the server
 * (RLS: only their own rows) and streamed inside a Suspense boundary, so the
 * rest of the page does not wait for this query.
 */
export async function OpportunitySaveButton({ opportunityId }: { opportunityId: string }) {
  const user = await getSessionUser();

  let saved: boolean | null = null;
  if (user) {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase
      .from('saved_opportunities')
      .select('opportunity_id')
      .eq('user_id', user.id)
      .eq('opportunity_id', opportunityId)
      .maybeSingle();
    saved = Boolean(data);
  }

  return <SaveButton opportunityId={opportunityId} initialSaved={saved} />;
}

import { NextResponse } from 'next/server';

import { createSupabaseServerClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

/**
 * Export the signed-in user's own rows as JSON (PROJECT_SPEC.md section 9).
 * Row Level Security limits every query to auth.uid(); the service role is not
 * used here.
 */
export async function GET() {
  const supabase = await createSupabaseServerClient();
  const { data: auth } = await supabase.auth.getUser();

  if (!auth.user) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const [profile, saved, reports, suggestions] = await Promise.all([
    supabase.from('profiles').select('*').eq('user_id', auth.user.id).maybeSingle(),
    supabase.from('saved_opportunities').select('*').eq('user_id', auth.user.id),
    supabase.from('reports').select('*').eq('user_id', auth.user.id),
    supabase.from('suggestions').select('*').eq('user_id', auth.user.id),
  ]);

  const payload = {
    exported_at: new Date().toISOString(),
    user: { id: auth.user.id, email: auth.user.email ?? null },
    profile: profile.data ?? null,
    saved_opportunities: saved.data ?? [],
    reports: reports.data ?? [],
    suggestions: suggestions.data ?? [],
  };

  return new NextResponse(JSON.stringify(payload, null, 2), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': 'attachment; filename="topimkon-export.json"',
      'Cache-Control': 'no-store',
    },
  });
}

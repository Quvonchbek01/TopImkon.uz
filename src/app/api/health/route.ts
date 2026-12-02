import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

import { readSupabaseEnv } from '@/lib/supabase/env';

export const dynamic = 'force-dynamic';

/**
 * Health endpoint for uptime monitors and the Supabase keep-alive ping
 * (ARCHITECTURE.md section 9). It runs a trivial RLS-protected query and never
 * returns secrets or error details.
 */
export async function GET() {
  try {
    const { url, anonKey } = readSupabaseEnv();
    const supabase = createClient(url, anonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { error } = await supabase.from('organizations').select('id').limit(1);

    if (error) {
      return NextResponse.json(
        { status: 'error', db: 'error' },
        { status: 503, headers: { 'Cache-Control': 'no-store' } },
      );
    }

    return NextResponse.json(
      { status: 'ok', db: 'ok', time: new Date().toISOString() },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch {
    return NextResponse.json(
      { status: 'error', db: 'unconfigured' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}

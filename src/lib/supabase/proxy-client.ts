import { createServerClient } from '@supabase/ssr';
import type { NextRequest, NextResponse } from 'next/server';

import type { SupabaseClient } from '@supabase/supabase-js';

/**
 * Creates a Supabase client for the proxy (middleware) that can read the
 * request cookies and write refreshed ones onto the outgoing response.
 */
export function createProxySupabaseClient(
  request: NextRequest,
  response: NextResponse,
  url: string,
  anonKey: string,
): SupabaseClient {
  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });
}

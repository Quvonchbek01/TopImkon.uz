import { createServerClient } from '@supabase/ssr';
import createMiddleware from 'next-intl/middleware';
import { NextResponse, type NextRequest } from 'next/server';

import { routing, type Locale } from './lib/i18n/routing';

const intl = createMiddleware(routing);

const PROTECTED_SECTIONS = new Set(['saved', 'profile', 'onboarding', 'suggest']);
const AUTH_PAGES = new Set(['login', 'signup', 'reset']);

/**
 * Locale routing plus Supabase session refresh (Next.js 16 calls this file
 * `proxy.ts`). Keep it tiny: no data fetching beyond refreshing the session and
 * no business logic.
 */
export default async function proxy(request: NextRequest) {
  const response = intl(request);

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return response;

  const supabase = createServerClient(url, anonKey, {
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

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const segments = request.nextUrl.pathname.split('/').filter(Boolean);
  const locale = segments[0];
  if (!locale || !routing.locales.includes(locale as Locale)) {
    return response;
  }

  const section = segments[1];
  const page = segments[2];

  if (!user && section && PROTECTED_SECTIONS.has(section)) {
    const login = new URL(`/${locale}/auth/login`, request.url);
    login.searchParams.set('next', `${request.nextUrl.pathname}${request.nextUrl.search}`);
    return NextResponse.redirect(login);
  }

  if (user && section === 'auth' && page && AUTH_PAGES.has(page)) {
    return NextResponse.redirect(new URL(`/${locale}/profile`, request.url));
  }

  return response;
}

export const config = {
  // Run on everything except API routes, Next.js internals and static files.
  matcher: ['/((?!api|_next|_vercel|.*\\..*).*)'],
};

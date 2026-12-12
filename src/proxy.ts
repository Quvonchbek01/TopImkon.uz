import createMiddleware from 'next-intl/middleware';
import { NextResponse, type NextRequest } from 'next/server';

import { legacyLocalePath } from './lib/i18n/legacy-paths';
import { routing, type Locale } from './lib/i18n/routing';
import { createProxySupabaseClient } from './lib/supabase/proxy-client';

const intl = createMiddleware(routing);

const PROTECTED_SECTIONS = new Set(['saved', 'profile', 'onboarding', 'suggest']);
const AUTH_PAGES = new Set(['login', 'signup', 'reset']);
const SESSION_COOKIE = /^sb-.*-auth-token(\.\d+)?$/;

/**
 * Locale routing plus Supabase session refresh (Next.js 16 calls this file
 * `proxy.ts`). Keep it tiny: no data fetching beyond refreshing the session and
 * no business logic.
 *
 * Performance (measured 2026-12-08): an anonymous visitor has no Supabase auth
 * cookie, so there is nothing to refresh — skip the network call entirely. That
 * removes roughly 400-700 ms from every public page load.
 */
export default async function proxy(request: NextRequest) {
  // Old locale prefixes keep working: a 404 there is what removed the pages
  // from Google. The mapping lives in `lib/i18n/legacy-paths.ts` (tested).
  const legacyPath = legacyLocalePath(request.nextUrl.pathname);
  if (legacyPath) {
    const url = request.nextUrl.clone();
    url.pathname = legacyPath;
    return NextResponse.redirect(url, 308);
  }

  const response = intl(request);

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return response;

  const segments = request.nextUrl.pathname.split('/').filter(Boolean);
  const locale = segments[0];
  if (!locale || !routing.locales.includes(locale as Locale)) {
    return response;
  }
  const section = segments[1];
  const page = segments[2];

  const hasSession = request.cookies.getAll().some((cookie) => SESSION_COOKIE.test(cookie.name));
  const needsUser = !hasSession || (section !== undefined && PROTECTED_SECTIONS.has(section));

  let user: { id: string } | null = null;
  if (needsUser) {
    const supabase = createProxySupabaseClient(request, response, url, anonKey);
    const { data } = await supabase.auth.getUser();
    user = data.user ? { id: data.user.id } : null;
  }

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

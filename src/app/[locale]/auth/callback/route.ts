import { NextResponse } from 'next/server';

import { safeNextPath } from '@/lib/auth/schemas';
import { routing, type Locale } from '@/lib/i18n/routing';
import { createSupabaseServerClient } from '@/lib/supabase/server';

/** OAuth / magic-link callback: exchange the code, then continue. */
export async function GET(request: Request, { params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;

  if (!routing.locales.includes(locale as Locale)) {
    return NextResponse.redirect(new URL('/uz', request.url));
  }

  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const next = safeNextPath(url.searchParams.get('next'), locale, `/${locale}/onboarding`);

  if (code) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      return NextResponse.redirect(new URL(`/${locale}/auth/login?error=generic`, request.url));
    }
  }

  return NextResponse.redirect(new URL(next, request.url));
}

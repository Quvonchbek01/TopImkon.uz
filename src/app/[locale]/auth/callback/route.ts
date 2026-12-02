import type { EmailOtpType } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

import { safeNextPath } from '@/lib/auth/schemas';
import { routing, type Locale } from '@/lib/i18n/routing';
import { createSupabaseServerClient } from '@/lib/supabase/server';

const EMAIL_OTP_TYPES: ReadonlySet<string> = new Set<EmailOtpType>([
  'signup',
  'invite',
  'magiclink',
  'recovery',
  'email_change',
  'email',
]);

function isEmailOtpType(value: string | null): value is EmailOtpType {
  return value !== null && EMAIL_OTP_TYPES.has(value);
}

/**
 * Auth callback for OAuth, email confirmation and password recovery.
 *
 * Supabase sends two link shapes and both are accepted here:
 * - `?code=...` (the PKCE flow the app uses by default),
 * - `?token_hash=...&type=...` (custom email templates built on `{{ .TokenHash }}`;
 *   this shape also works when the link is opened in another browser).
 * An `error`/`error_code` query means the link expired or was refused: the
 * visitor lands on the login page with a readable message.
 */
export async function GET(request: Request, { params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;

  if (!routing.locales.includes(locale as Locale)) {
    return NextResponse.redirect(new URL('/uz', request.url));
  }

  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const tokenHash = url.searchParams.get('token_hash');
  const type = url.searchParams.get('type');
  const next = safeNextPath(url.searchParams.get('next'), locale, `/${locale}/onboarding`);
  const loginError = new URL(`/${locale}/auth/login?error=generic`, request.url);

  if (url.searchParams.get('error') || url.searchParams.get('error_code')) {
    return NextResponse.redirect(loginError);
  }

  if (code) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    return NextResponse.redirect(error ? loginError : new URL(next, request.url));
  }

  if (tokenHash && isEmailOtpType(type)) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    return NextResponse.redirect(error ? loginError : new URL(next, request.url));
  }

  // No credential in the URL: never pretend the sign-in worked.
  return NextResponse.redirect(loginError);
}

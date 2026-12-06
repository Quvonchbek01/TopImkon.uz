'use server';

import { redirect } from 'next/navigation';

import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { siteConfig } from '@/lib/site';

import {
  loginSchema,
  resetSchema,
  safeNextPath,
  signupSchema,
  type AuthErrorCode,
} from './schemas';

export type AuthState = {
  error?: AuthErrorCode;
  notice?: 'check_email' | 'reset_sent';
};
function authError(message: string | undefined): AuthErrorCode {
  const text = message?.toLowerCase() ?? '';
  if (text.includes('invalid login credentials')) return 'invalid_credentials';
  if (text.includes('email not confirmed')) return 'email_not_confirmed';
  if (text.includes('already registered') || text.includes('already exists')) return 'email_taken';
  return 'generic';
}

export async function signInAction(_state: AuthState, formData: FormData): Promise<AuthState> {
  const locale = String(formData.get('locale') ?? 'uz');
  const parsed = loginSchema.safeParse({
    email: formData.get('email'),
    password: formData.get('password'),
  });
  if (!parsed.success) return { error: 'invalid_input' };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { error: authError(error.message) };

  redirect(safeNextPath(String(formData.get('next') ?? ''), locale, `/${locale}`));
}

export async function signUpAction(_state: AuthState, formData: FormData): Promise<AuthState> {
  const locale = String(formData.get('locale') ?? 'uz');
  const parsed = signupSchema.safeParse({
    full_name: formData.get('full_name'),
    email: formData.get('email'),
    password: formData.get('password'),
  });
  if (!parsed.success) return { error: 'invalid_input' };

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.full_name },
      emailRedirectTo: `${siteConfig.url}/${locale}/auth/callback`,
    },
  });

  if (error) return { error: authError(error.message) };

  if (data.session) {
    redirect(`/${locale}/onboarding`);
  }

  return { notice: 'check_email' };
}

export async function resetPasswordAction(
  _state: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const locale = String(formData.get('locale') ?? 'uz');
  const parsed = resetSchema.safeParse({ email: formData.get('email') });
  if (!parsed.success) return { error: 'invalid_input' };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${siteConfig.url}/${locale}/auth/callback?next=${encodeURIComponent(
      `/${locale}/auth/update-password`,
    )}`,
  });

  if (error) return { error: authError(error.message) };

  // Do not reveal whether the address exists.
  return { notice: 'reset_sent' };
}

export async function googleAction(formData: FormData): Promise<void> {
  const locale = String(formData.get('locale') ?? 'uz');
  const next = safeNextPath(String(formData.get('next') ?? ''), locale);
  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${siteConfig.url}/${locale}/auth/callback?next=${encodeURIComponent(next)}`,
    },
  });

  if (error || !data.url) {
    redirect(`/${locale}/auth/login?error=google`);
  }

  redirect(data.url);
}

export async function signOutAction(formData: FormData): Promise<void> {
  const locale = String(formData.get('locale') ?? 'uz');
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect(`/${locale}`);
}

export async function updatePasswordAction(
  _state: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const locale = String(formData.get('locale') ?? 'uz');
  const password = String(formData.get('password') ?? '');

  if (password.length < 8 || password.length > 72) return { error: 'invalid_input' };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: 'generic' };

  redirect(`/${locale}/profile`);
}

export async function deleteAccountAction(formData: FormData): Promise<void> {
  const locale = String(formData.get('locale') ?? 'uz');
  const confirmation = String(formData.get('confirmation') ?? '');

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect(`/${locale}/auth/login`);

  if (confirmation !== 'DELETE') {
    redirect(`/${locale}/profile?delete=confirm`);
  }

  const admin = createSupabaseAdminClient();
  try {
    const { error } = await admin.auth.admin.deleteUser(data.user.id);
    if (error) {
      redirect(`/${locale}/profile?delete=error`);
    }
  } catch {
    redirect(`/${locale}/profile?delete=error`);
  }

  await supabase.auth.signOut();
  redirect(`/${locale}`);
}

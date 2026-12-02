import { redirect } from 'next/navigation';

import { createSupabaseServerClient } from '@/lib/supabase/server';

/** The signed-in user, or null when there is no session or Supabase is off. */
export async function getSessionUser() {
  try {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase.auth.getUser();
    return data.user;
  } catch {
    return null;
  }
}

/** Redirect a guest to login and remember where they wanted to go. */
export async function requireUser(locale: string, next?: string) {
  const user = await getSessionUser();
  if (user) return user;

  const target = next ?? `/${locale}/profile`;
  redirect(`/${locale}/auth/login?next=${encodeURIComponent(target)}`);
}

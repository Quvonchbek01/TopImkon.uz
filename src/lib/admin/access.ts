import { redirect } from 'next/navigation';

import { createSupabaseServerClient } from '@/lib/supabase/server';

import { isStaffRole, type StaffRole } from './roles';

/**
 * Admin panel access (PROJECT_SPEC.md section 11, Stage 9).
 *
 * Every admin page calls `requireStaff()` before rendering, and every admin
 * server action calls it again before touching data: hiding a link is not
 * security; the check must run on the server for each request. The role lives
 * in `admin_roles` and is read through the `staff_role()` function, which is
 * service-role-only and returns the caller's own role or NULL.
 */

export type Staff = { id: string; email: string | null; role: StaffRole };

/**
 * The signed-in staff member, or `null`. A guest or an ordinary user gets
 * `null`; the caller decides where to send them.
 */
export async function getStaff(): Promise<Staff | null> {
  let supabase;
  try {
    supabase = await createSupabaseServerClient();
  } catch {
    return null;
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase.rpc('staff_role');
  if (error || !isStaffRole(data)) return null;

  return { id: user.id, email: user.email ?? null, role: data };
}

/**
 * Page guard: redirects a guest to login (returning to the same admin URL) and
 * sends a signed-in non-staff user to their own profile with a message.
 */
export async function requireStaff(locale: string, from: string): Promise<Staff> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/${locale}/auth/login?next=${encodeURIComponent(`/${locale}${from}`)}`);
  }

  const staff = await getStaff();
  if (!staff) redirect(`/${locale}/profile?forbidden=1`);

  return staff;
}

/** Editors see the listings; only admins see the operator tools. */
export function isAdmin(staff: Staff): boolean {
  return staff.role === 'admin';
}

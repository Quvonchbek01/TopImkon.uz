/**
 * The operator role (PROJECT_SPEC.md section 11). The database stores it as text
 * in `admin_roles`; this union keeps the app honest.
 */
export type StaffRole = 'admin' | 'editor';

export function isStaffRole(value: unknown): value is StaffRole {
  return value === 'admin' || value === 'editor';
}

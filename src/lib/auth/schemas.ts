import { z } from 'zod';

export const emailSchema = z.string().trim().email('Enter a valid email').max(200);
export const passwordSchema = z
  .string()
  .min(8, 'Use at least 8 characters')
  .max(72, 'Use at most 72 characters');

export const loginSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
});

export const signupSchema = z.object({
  full_name: z.string().trim().min(1, 'Enter your name').max(120),
  email: emailSchema,
  password: passwordSchema,
});

export const resetSchema = z.object({
  email: emailSchema,
});

export type AuthErrorCode =
  | 'invalid_input'
  | 'invalid_credentials'
  | 'email_not_confirmed'
  | 'email_taken'
  | 'google_failed'
  | 'generic';

/** Only allow a same-locale, internal path after login. */
export function safeNextPath(
  value: string | null | undefined,
  locale: string,
  fallback = `/${locale}/profile`,
): string {
  if (!value) return fallback;
  if (!value.startsWith(`/${locale}/`)) return fallback;
  if (value.startsWith('//')) return fallback;
  if (
    value.startsWith(`/${locale}/auth/`) &&
    !value.startsWith(`/${locale}/auth/update-password`)
  ) {
    return fallback;
  }
  return value;
}

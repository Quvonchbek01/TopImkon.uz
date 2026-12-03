/**
 * Sentry (client) — Stage 11, ARCHITECTURE.md section 13.
 *
 * Loaded only when `NEXT_PUBLIC_SENTRY_DSN` is set and `@sentry/nextjs` exists;
 * the dynamic import keeps the package out of the client bundle when monitoring
 * is off. No personal data is attached.
 */
export async function register() {
  if (typeof window === 'undefined') return;

  const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN?.trim() ?? '';
  if (!dsn) return;

  const Sentry = await import('@sentry/nextjs').catch(() => null);
  if (!Sentry) return;

  Sentry.init({
    dsn,
    environment: process.env.NODE_ENV ?? 'development',
    tracesSampleRate: Number(process.env.NEXT_PUBLIC_SENTRY_TRACES_SAMPLE_RATE ?? '0'),
  });
}

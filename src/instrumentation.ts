import { statSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Sentry (server) — Stage 11, ARCHITECTURE.md section 13.
 *
 * Nothing is imported unless `NEXT_PUBLIC_SENTRY_DSN` is set and the package is
 * installed, so the default build has no monitoring dependency at all. No
 * personal data is attached (no cookies, no user id, no request bodies).
 */

function sentryInstalled(): boolean {
  try {
    statSync(join(process.cwd(), 'node_modules', '@sentry', 'nextjs'));
    return true;
  } catch {
    return false;
  }
}

export async function register() {
  const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN?.trim() ?? '';
  if (!dsn || !sentryInstalled()) return;

  const Sentry = await import('@sentry/nextjs').catch(() => null);
  if (!Sentry) return;

  Sentry.init({
    dsn,
    environment: process.env.NODE_ENV ?? 'development',
    tracesSampleRate: Number(process.env.SENTRY_TRACES_SAMPLE_RATE ?? '0'),
  });
}

/**
 * Reports server errors (server actions, route handlers, renders) to Sentry
 * when it is configured. Without a DSN this is a no-op.
 */
export async function onRequestError(error: unknown) {
  const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN?.trim() ?? '';
  if (!dsn || !sentryInstalled()) return;

  const Sentry = await import('@sentry/nextjs').catch(() => null);
  if (!Sentry) return;

  Sentry.captureException(error);
}

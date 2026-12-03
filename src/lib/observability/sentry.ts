/**
 * Sentry configuration (ARCHITECTURE.md section 13, Stage 11). Everything here
 * is driven by environment variables, so the app runs without an account:
 * - `NEXT_PUBLIC_SENTRY_DSN` enables reporting (client and server);
 * - `SENTRY_TRACES_SAMPLE_RATE` sets the performance sample (default 0).
 * No personal data is sent: no cookies, no user identity, no request bodies.
 */

export type SentryConfig = {
  dsn: string;
  enabled: boolean;
  tracesSampleRate: number;
  environment: string;
};

function readSampleRate(): number {
  const raw = Number(process.env.SENTRY_TRACES_SAMPLE_RATE ?? '0');
  return Number.isFinite(raw) && raw >= 0 && raw <= 1 ? raw : 0;
}

/** The config used by the client, server and edge runtimes. */
export function readSentryConfig(): SentryConfig {
  const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN?.trim() ?? '';
  return {
    dsn,
    enabled: dsn.length > 0,
    tracesSampleRate: readSampleRate(),
    environment: process.env.NODE_ENV ?? 'development',
  };
}

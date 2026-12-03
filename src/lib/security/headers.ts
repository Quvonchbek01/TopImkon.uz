/**
 * Security headers (ARCHITECTURE.md section 12, Stage 11).
 *
 * One enforced policy, scoped to what the app actually uses:
 * - scripts only from this origin (plus inline, which Next.js needs for its
 *   bootstrap and the theme script; a nonce policy is deferred because it makes
 *   every page dynamic and disables caching — see the decisions log);
 * - images from https and data/blob (organization logos, icons);
 * - connections to this origin plus Supabase (configured project or local stack);
 * - no framing, no plugins, no off-site form posts, no off-site <base>.
 *
 * A second policy is deliberately NOT sent in report-only mode: it would only
 * report the inline scripts above on every page and add console noise.
 */

export type SecurityHeader = { key: string; value: string };

/**
 * The Supabase origin, so `connect-src` allows the API even when the project is
 * not on `https://*.supabase.co` (local stack during a production build check,
 * or a self-hosted instance). Empty when Supabase is not configured.
 */
function supabaseOrigins(): string {
  const raw = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  if (!raw) return '';

  try {
    const url = new URL(raw);
    const ws = `${url.protocol === 'https:' ? 'wss:' : 'ws:'}//${url.host}`;
    return `${url.origin} ${ws}`;
  } catch {
    return '';
  }
}

function policy(): string {
  return [
    `default-src 'self'`,
    `script-src 'self' 'unsafe-inline' 'unsafe-eval'`,
    `style-src 'self' 'unsafe-inline'`,
    `img-src 'self' data: blob: https:`,
    `font-src 'self' data:`,
    `connect-src 'self' https: wss: ${supabaseOrigins()}`.replace(/\s+/g, ' ').trim(),
    `frame-ancestors 'none'`,
    `object-src 'none'`,
    `base-uri 'self'`,
    `form-action 'self'`,
    `manifest-src 'self'`,
  ].join('; ');
}

/** The headers for every response; `production` adds HSTS. */
export function securityHeaders(production: boolean): SecurityHeader[] {
  const headers: SecurityHeader[] = [
    { key: 'Content-Security-Policy', value: policy() },
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    { key: 'X-Frame-Options', value: 'DENY' },
    { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
    { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  ];

  if (production) {
    headers.push({
      key: 'Strict-Transport-Security',
      value: 'max-age=63072000; includeSubDomains; preload',
    });
  }

  return headers;
}

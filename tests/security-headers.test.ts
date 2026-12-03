import { describe, expect, it } from 'vitest';

import { securityHeaders } from '@/lib/security/headers';

/**
 * Security headers (Stage 11, ARCHITECTURE.md section 12). The enforced policy
 * must block framing, plugins and off-site form posts; every required header is
 * always sent, and HSTS only ships in production.
 */

function value(headers: { key: string; value: string }[], key: string): string {
  return headers.find((header) => header.key === key)?.value ?? '';
}

describe('securityHeaders', () => {
  const production = securityHeaders(true);

  it('sends the required baseline headers in production', () => {
    expect(value(production, 'X-Content-Type-Options')).toBe('nosniff');
    expect(value(production, 'X-Frame-Options')).toBe('DENY');
    expect(value(production, 'Referrer-Policy')).toBe('strict-origin-when-cross-origin');
    expect(value(production, 'Content-Security-Policy')).toBeTruthy();
  });

  it('blocks framing, plugins, off-site forms and base changes', () => {
    const csp = value(production, 'Content-Security-Policy');
    expect(csp).toContain(`frame-ancestors 'none'`);
    expect(csp).toContain(`object-src 'none'`);
    expect(csp).toContain(`base-uri 'self'`);
    expect(csp).toContain(`form-action 'self'`);
  });

  it('allows the Supabase API and WebSocket from the browser', () => {
    const csp = value(production, 'Content-Security-Policy');
    expect(csp).toContain('https:');
    expect(csp).toContain('wss:');
  });

  it('ships HSTS only in production', () => {
    expect(value(production, 'Strict-Transport-Security')).toContain('max-age=');
    expect(value(securityHeaders(false), 'Strict-Transport-Security')).toBe('');
  });
});

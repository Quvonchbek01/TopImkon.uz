import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

import { securityHeaders } from './src/lib/security/headers';

const withNextIntl = createNextIntlPlugin('./src/lib/i18n/request.ts');

/**
 * Sentry is optional and env-switched (ARCHITECTURE.md section 13). The plugin
 * is only loaded when `@sentry/nextjs` is installed and a DSN is configured;
 * without both, the app builds and runs with the plain Next.js config.
 */
const hasSentryDsn = Boolean(process.env.NEXT_PUBLIC_SENTRY_DSN);
function withSentry(config: NextConfig): NextConfig {
  if (!hasSentryDsn) return config;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { withSentryConfig } = require('@sentry/nextjs') as {
      withSentryConfig: (config: NextConfig, options: Record<string, unknown>) => NextConfig;
    };
    return withSentryConfig(config, {
      silent: !process.env.CI,
      authToken: process.env.SENTRY_AUTH_TOKEN,
      telemetry: false,
    });
  } catch {
    console.warn('[sentry] NEXT_PUBLIC_SENTRY_DSN is set but @sentry/nextjs is not installed.');
    return config;
  }
}

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Allows opening the dev server from a phone on the local network (HMR and
  // dev assets). Production builds ignore this option.
  allowedDevOrigins: ['10.130.185.15', '10.130.185.*'],
  // Typed routes arrive with the real navigation in a later stage.
  typedRoutes: false,
  images: {
    // Organization logos are the only remote images; both schemes are allowed
    // because admins can paste either, and `next/image` still optimizes them.
    remotePatterns: [
      { protocol: 'https', hostname: '**' },
      { protocol: 'http', hostname: '**' },
    ],
    formats: ['image/webp'],
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: securityHeaders(process.env.NODE_ENV === 'production'),
      },
    ];
  },
};

export default withSentry(withNextIntl(nextConfig));

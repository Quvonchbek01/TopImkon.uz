import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/lib/i18n/request.ts');

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Allows opening the dev server from a phone on the local network (HMR and
  // dev assets). Production builds ignore this option.
  allowedDevOrigins: ['10.130.185.15', '10.130.185.*'],
  // Typed routes arrive with the real navigation in a later stage.
  typedRoutes: false,
};

export default withNextIntl(nextConfig);

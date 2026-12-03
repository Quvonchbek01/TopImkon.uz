import type { MetadataRoute } from 'next';

import { siteConfig } from '@/lib/site';

/**
 * robots.txt (Stage 11). Public pages are open; account, admin, API and the
 * private areas are disallowed. The sitemap lists every language.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/api/',
          '/*/admin',
          '/*/admin/',
          '/*/auth/',
          '/*/profile',
          '/*/onboarding',
          '/*/saved',
          '/*/dev/',
          '/*/suggest',
        ],
      },
    ],
    sitemap: `${siteConfig.url}/sitemap.xml`,
    host: siteConfig.url,
  };
}

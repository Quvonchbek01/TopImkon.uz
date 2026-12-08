import type { MetadataRoute } from 'next';

import { routing } from '@/lib/i18n/routing';
import { siteConfig } from '@/lib/site';
import { createSupabaseServerClient } from '@/lib/supabase/server';

/** Published listings change with every admin action; read them per request. */
export const dynamic = 'force-dynamic';

/**
 * sitemap.xml (ARCHITECTURE.md section 11, Stage 11): the public pages plus
 * every open listing, in all three languages, with hreflang alternates.
 * Archived and held listings are never listed (they are `noindex`).
 */

const STATIC_PAGES = ['', '/explore', '/about', '/contact', '/privacy', '/terms'];

function alternates(path: string) {
  const base = siteConfig.url;
  return {
    languages: {
      uz: `${base}/uz${path}`,
      ru: `${base}/ru${path}`,
      en: `${base}/en${path}`,
      'x-default': `${base}/uz${path}`,
    },
  };
}

async function openListings(): Promise<{ slug: string; updated_at: string }[]> {
  try {
    // Only OPEN listings belong here: a closed listing is shown behind an
    // "Include closed" filter and an archived one is `noindex`, so neither may
    // invite Google. Mirrors the lifecycle rule in PROJECT_SPEC.md section 4.
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('opportunities')
      .select('slug, updated_at')
      .eq('status', 'published')
      .or('deadline_date.is.null,deadline_date.gte.' + new Date().toISOString().slice(0, 10))
      .order('updated_at', { ascending: false })
      .limit(5000);
    if (error) {
      console.error('[sitemap] listings', error.message);
      return [];
    }
    return data ?? [];
  } catch (error) {
    console.error('[sitemap] unavailable', error);
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteConfig.url;
  const entries: MetadataRoute.Sitemap = [];

  for (const path of STATIC_PAGES) {
    for (const locale of routing.locales) {
      entries.push({
        url: `${base}/${locale}${path}`,
        changeFrequency: path === '' || path === '/explore' ? 'daily' : 'monthly',
        priority: path === '' ? 1 : path === '/explore' ? 0.9 : 0.5,
        alternates: alternates(path),
      });
    }
  }

  const listings = await openListings();
  for (const listing of listings) {
    const path = `/opportunities/${listing.slug}`;
    for (const locale of routing.locales) {
      entries.push({
        url: `${base}/${locale}${path}`,
        lastModified: new Date(listing.updated_at),
        changeFrequency: 'weekly',
        priority: 0.8,
        alternates: alternates(path),
      });
    }
  }

  return entries;
}

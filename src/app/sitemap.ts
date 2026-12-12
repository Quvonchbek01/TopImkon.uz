import type { MetadataRoute } from 'next';

import { alternateLanguages, localeUrl } from '@/lib/i18n/alternates';
import { routing } from '@/lib/i18n/routing';
import { exploreTypePaths } from '@/lib/opportunity/type-path';
import { createSupabaseServerClient } from '@/lib/supabase/server';

/** Published listings change with every admin action; read them per request. */
export const dynamic = 'force-dynamic';

/**
 * sitemap.xml (ARCHITECTURE.md section 11, Stage 11): the public pages plus
 * every open listing, in every UI language, with the shared hreflang cluster
 * (`lib/i18n/alternates.ts`) — the sitemap and the HTML <head> must agree.
 * Archived and held listings are never listed (they are `noindex`).
 */

const STATIC_PAGES = ['', '/explore', '/about', '/contact', '/privacy', '/terms'];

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
  const entries: MetadataRoute.Sitemap = [];

  for (const path of STATIC_PAGES) {
    for (const locale of routing.locales) {
      entries.push({
        url: localeUrl(locale, path),
        changeFrequency: path === '' || path === '/explore' ? 'daily' : 'monthly',
        priority: path === '' ? 1 : path === '/explore' ? 0.9 : 0.5,
        alternates: { languages: alternateLanguages(path) },
      });
    }
  }

  // Type landing pages (`/explore/fellowship`): the indexable URLs that can rank
  // for a type query, in every UI language.
  for (const path of exploreTypePaths()) {
    for (const locale of routing.locales) {
      entries.push({
        url: localeUrl(locale, path),
        changeFrequency: 'daily',
        priority: 0.8,
        alternates: { languages: alternateLanguages(path) },
      });
    }
  }

  const listings = await openListings();
  for (const listing of listings) {
    const path = `/opportunities/${listing.slug}`;
    for (const locale of routing.locales) {
      entries.push({
        url: localeUrl(locale, path),
        lastModified: new Date(listing.updated_at),
        changeFrequency: 'weekly',
        priority: 0.8,
        alternates: { languages: alternateLanguages(path) },
      });
    }
  }

  return entries;
}

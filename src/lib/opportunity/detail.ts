import type { Json } from '@/lib/database.types';
import type { SearchHit, SearchResult } from '@/lib/search/types';

/**
 * Detail page queries (PROJECT_SPEC.md section 10). The listing is read
 * directly (RLS allows published and archived rows); "similar" listings reuse
 * the search RPC so lifecycle rules match Explore.
 */

export type DetailTranslation = {
  title: string;
  short_summary: string | null;
  description_md: string | null;
  benefits: string | null;
  how_to_apply: string | null;
};

export type DetailData = {
  id: string;
  slug: string;
  type: string;
  country: string | null;
  region: string | null;
  city: string | null;
  is_remote: boolean;
  is_hybrid: boolean;
  funding_type: string;
  funding_details: string | null;
  stipend_amount: number | null;
  currency: string | null;
  deadline_type: string;
  deadline_date: string | null;
  typical_month: number | null;
  start_date: string | null;
  duration_months: number | null;
  education_levels: string[];
  fields_of_study: string[];
  nationality_rule: string;
  nationality_countries: string[];
  min_gpa: number | null;
  gpa_scale: number | null;
  age_min: number | null;
  age_max: number | null;
  language_requirements: Json;
  required_documents: string[];
  application_url: string;
  source_url: string;
  is_verified: boolean;
  is_featured: boolean;
  is_demo: boolean;
  status: string;
  views_count: number;
  saves_count: number;
  uzbekistan_eligible: boolean;
  created_at: string;
  organization: { name: string; logo_url: string | null; website: string | null };
  translations: Partial<Record<'uz' | 'ru' | 'en', DetailTranslation>>;
};

export async function fetchDetail(slug: string): Promise<DetailData | null> {
  const { createSupabaseServerClient } = await import('@/lib/supabase/server');
  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase
    .from('opportunities')
    .select(
      'id, slug, type, country, region, city, is_remote, is_hybrid, funding_type, funding_details, stipend_amount, currency, deadline_type, deadline_date, typical_month, start_date, duration_months, education_levels, fields_of_study, nationality_rule, nationality_countries, min_gpa, gpa_scale, age_min, age_max, language_requirements, required_documents, application_url, source_url, is_verified, is_featured, is_demo, status, views_count, saves_count, uzbekistan_eligible, created_at, organizations(name, logo_url, website), opportunity_translations(locale, title, short_summary, description_md, benefits, how_to_apply)',
    )
    .eq('slug', slug)
    .single();

  if (error || !data) return null;

  const row = data as unknown as {
    organizations:
      | { name: string; logo_url: string | null; website: string | null }
      | { name: string; logo_url: string | null; website: string | null }[]
      | null;
    opportunity_translations: {
      locale: string;
      title: string;
      short_summary: string | null;
      description_md: string | null;
      benefits: string | null;
      how_to_apply: string | null;
    }[];
  };

  const organization = Array.isArray(row.organizations) ? row.organizations[0] : row.organizations;
  const translations: DetailData['translations'] = {};
  for (const translation of row.opportunity_translations ?? []) {
    const locale = translation.locale as 'uz' | 'ru' | 'en';
    if (locale === 'uz' || locale === 'ru' || locale === 'en') {
      translations[locale] = {
        title: translation.title,
        short_summary: translation.short_summary,
        description_md: translation.description_md,
        benefits: translation.benefits,
        how_to_apply: translation.how_to_apply,
      };
    }
  }

  return {
    ...data,
    organization: organization ?? { name: 'Unknown', logo_url: null, website: null },
    translations,
  } as unknown as DetailData;
}

/**
 * Similar open listings via the search RPC: same type, soonest deadline first.
 * The current listing is dropped, so we ask for one extra row.
 */
export async function fetchSimilar(slug: string, type: string, limit = 3): Promise<SearchHit[]> {
  const { createSupabaseServerClient } = await import('@/lib/supabase/server');
  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase.rpc('search_opportunities', {
    params: {
      types: [type],
      sort: 'deadline',
      limit: limit + 1,
    } as Json,
  });
  if (error) return [];

  const rows = (data as unknown as SearchResult).rows;
  return rows.filter((row) => row.slug !== slug).slice(0, limit);
}

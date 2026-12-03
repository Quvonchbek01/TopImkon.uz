'use server';

import { getTranslations } from 'next-intl/server';

import { getStaff } from '@/lib/admin/access';
import { writeAudit } from '@/lib/admin/audit';
import { todayInTimeZone } from '@/lib/date';
import { siteConfig } from '@/lib/site';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { buildPost, type PostListing, type PostLocale } from '@/lib/telegram/post';
import { MAX_POSTS } from './telegram-limits';

/**
 * Telegram post generator (PROJECT_SPEC.md section 11, Stage 10): select 1-5
 * listings, choose a language, and get the ready text. The copy is a pure
 * function; this action only loads the rows (staff session), translates the
 * labels and the funding name, and returns one text per listing.
 */

export type Candidate = PostListing & {
  id: string;
  typeLabel: string;
};

export type GeneratedPost = {
  id: string;
  slug: string;
  text: string;
};

export type GenerateResult =
  { ok: true; posts: GeneratedPost[] } | { ok: false; error: 'forbidden' | 'invalid' | 'save' };

const ROW_SELECT =
  'id, slug, type, deadline_date, deadline_type, funding_type, duration_months, is_remote, organizations(name), opportunity_translations(locale, title)';

/** Candidate listings for the picker: published, soonest deadline first. */
export async function fetchPostCandidates(): Promise<Candidate[]> {
  const staff = await getStaff();
  if (!staff) return [];

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from('opportunities')
    .select(ROW_SELECT)
    .eq('status', 'published')
    .order('deadline_date', { ascending: true, nullsFirst: false })
    .limit(150);

  if (error) {
    console.error('[telegram] candidates', error.message);
    return [];
  }

  const t = await getTranslations({ locale: 'uz', namespace: 'telegram' });
  const tTypes = await getTranslations({ locale: 'uz', namespace: 'types' });

  return (data ?? []).map((row) => {
    const translations = row.opportunity_translations ?? [];
    const title =
      translations.find((translation) => translation.locale === 'uz')?.title ??
      translations.find((translation) => translation.locale === 'en')?.title ??
      translations[0]?.title ??
      row.slug;

    return {
      id: row.id,
      slug: row.slug,
      type: row.type,
      title,
      organization: organizationName(row.organizations),
      deadlineDate: row.deadline_date,
      deadlineType: row.deadline_type,
      funding: '',
      location: row.is_remote ? t('remote') : '',
      durationMonths: row.duration_months,
      typeLabel: tTypes(row.type),
    };
  });
}

function organizationName(value: unknown): string {
  if (Array.isArray(value)) return (value[0] as { name?: string } | undefined)?.name ?? '';
  return (value as { name?: string } | null)?.name ?? '';
}

export async function generatePostsAction(
  ids: string[],
  locale: PostLocale,
): Promise<GenerateResult> {
  const staff = await getStaff();
  if (!staff) return { ok: false, error: 'forbidden' };

  const unique = [...new Set(ids)].filter((id) => typeof id === 'string' && id.length > 0);
  if (unique.length === 0 || unique.length > MAX_POSTS) return { ok: false, error: 'invalid' };
  if (!['uz', 'ru', 'en'].includes(locale)) return { ok: false, error: 'invalid' };

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from('opportunities')
    .select(ROW_SELECT)
    .in('id', unique)
    .eq('status', 'published');

  if (error) {
    console.error('[telegram] rows', error.message);
    return { ok: false, error: 'save' };
  }

  const t = await getTranslations({ locale, namespace: 'telegram' });
  const tFunding = await getTranslations({ locale, namespace: 'funding' });
  const today = todayInTimeZone();

  const posts: GeneratedPost[] = [];
  for (const id of unique) {
    const row = (data ?? []).find((item) => item.id === id);
    if (!row) continue;

    const translations = row.opportunity_translations ?? [];
    const pick =
      translations.find((translation) => translation.locale === locale) ??
      translations.find((translation) => translation.locale === 'uz') ??
      translations.find((translation) => translation.locale === 'en') ??
      translations[0];

    const listing: PostListing = {
      slug: row.slug,
      type: row.type,
      title: pick?.title ?? row.slug,
      organization: organizationName(row.organizations),
      deadlineDate: row.deadline_date,
      deadlineType: row.deadline_type,
      funding: tFunding(row.funding_type),
      location: row.is_remote ? t('remote') : t('locationUnknown'),
      durationMonths: row.duration_months,
    };

    posts.push({
      id: row.id,
      slug: row.slug,
      text: buildPost(listing, {
        locale,
        siteUrl: siteConfig.url,
        today,
        labels: {
          heading: t('heading'),
          deadlineLabel: t('labels.deadline'),
          fundingLabel: t('labels.funding'),
          locationLabel: t('labels.location'),
          rolling: t('labels.rolling'),
          noDeadline: t('labels.noDeadline'),
          closed: t('labels.closed'),
          duration: (months) => t('labels.duration', { count: months }),
          moreLabel: t('labels.more'),
        },
      }),
    });
  }

  await writeAudit({
    actor: staff.id,
    action: 'listing.telegram_post',
    entity: 'opportunity',
    entityId: posts[0]?.id ?? null,
    diff: { count: posts.length, locale },
  });

  return { ok: true, posts };
}

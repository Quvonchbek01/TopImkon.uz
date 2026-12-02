import { getTranslations } from 'next-intl/server';

import { Badge } from '@/components/ui/badge';
import { todayInTimeZone } from '@/lib/date';
import { Link } from '@/lib/i18n/navigation';
import { pageMetadata } from '@/lib/i18n/metadata';
import { requireLocale, type LocaleParams } from '@/lib/i18n/server';
import { typeTone } from '@/lib/opportunity/type-color';
import { isOpportunityType } from '@/lib/opportunity/types';
import { createSupabaseServerClient } from '@/lib/supabase/server';

/** The temporary Stage 3 list reads live rows on every request. */
export const dynamic = 'force-dynamic';

export const generateMetadata = pageMetadata('pages.explore');

type TranslationRow = {
  locale: string;
  title: string;
  short_summary: string | null;
};

type OrganizationRow = { name: string } | { name: string }[] | null;

type ExploreRow = {
  id: string;
  slug: string;
  type: string;
  country: string | null;
  city: string | null;
  is_remote: boolean;
  deadline_type: string;
  deadline_date: string | null;
  is_demo: boolean;
  organizations: OrganizationRow;
  opportunity_translations: TranslationRow[];
};

function organizationName(organization: OrganizationRow): string | null {
  if (!organization) return null;
  if (Array.isArray(organization)) return organization[0]?.name ?? null;
  return organization.name;
}

function pickTranslation(
  translations: TranslationRow[],
  locale: string,
): TranslationRow | undefined {
  return (
    translations.find((translation) => translation.locale === locale) ??
    translations.find((translation) => translation.locale === 'en') ??
    translations[0]
  );
}

/**
 * Stage 3 temporary list: published demo listings that are still open
 * (deadline absent or today or later, in Asia/Tashkent). Closed and archived
 * rows are excluded. Stage 6 replaces this with the real Explore UI.
 */
export default async function ExplorePage({ params }: { params: LocaleParams }) {
  const locale = await requireLocale(params);
  const t = await getTranslations('pages.explore');
  const tTypes = await getTranslations('types');

  const today = todayInTimeZone();
  let rows: ExploreRow[] = [];
  let state: 'ok' | 'error' | 'unconfigured' = 'ok';

  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('opportunities')
      .select(
        'id, slug, type, country, city, is_remote, deadline_type, deadline_date, is_demo, organizations(name), opportunity_translations(locale, title, short_summary)',
      )
      .eq('status', 'published')
      .or(`deadline_date.is.null,deadline_date.gte.${today}`)
      .order('deadline_date', { ascending: true, nullsFirst: false })
      .limit(60);

    if (error) {
      state = 'error';
      console.error('[explore] listing query failed', error.message);
    } else {
      // Nested selects are not narrowed by the generated types; the shape is
      // fixed by the select string above.
      rows = (data ?? []) as unknown as ExploreRow[];
    }
  } catch (error) {
    state = 'unconfigured';
    console.error('[explore] could not create the Supabase client', error);
  }

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
      <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
        {t('title')}
      </h1>
      <p className="mt-3 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg">
        {t('description')}
      </p>

      {state !== 'ok' ? (
        <div className="mt-8 rounded-md border border-border bg-card p-6">
          <h2 className="text-lg font-bold text-foreground">
            {state === 'unconfigured' ? t('setupTitle') : t('loadError')}
          </h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            {state === 'unconfigured' ? t('setupBody') : t('loadErrorBody')}
          </p>
        </div>
      ) : rows.length === 0 ? (
        <div className="mt-8 rounded-md border border-border bg-card p-6">
          <h2 className="text-lg font-bold text-foreground">{t('emptyTitle')}</h2>
          <p className="mt-2 text-sm text-muted-foreground">{t('emptyBody')}</p>
        </div>
      ) : (
        <>
          <p className="mt-6 text-sm font-semibold text-muted-foreground" role="status">
            {t('resultsCount', { count: rows.length })}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">{t('demoNote')}</p>

          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {rows.map((row) => {
              const translation = pickTranslation(row.opportunity_translations, locale);
              const title = translation?.title ?? row.slug;
              const organization = organizationName(row.organizations);
              const location = row.is_remote
                ? t('remoteLabel')
                : [row.city, row.country].filter(Boolean).join(', ') || t('locationUnknown');

              let deadline = t('unknownDeadline');
              if (row.deadline_type === 'rolling') deadline = t('rollingLabel');
              else if (row.deadline_type === 'yearly_recurring') deadline = t('yearlyLabel');
              else if (row.deadline_date) {
                deadline = new Intl.DateTimeFormat(locale, {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                  timeZone: 'UTC',
                }).format(new Date(`${row.deadline_date}T00:00:00Z`));
              }

              return (
                <li key={row.id} className="h-full">
                  <Link
                    href={`/opportunities/${row.slug}`}
                    className="block h-full rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                  >
                    <article className="flex h-full flex-col gap-3 rounded-lg border border-border bg-card p-5 shadow-card transition-shadow hover:shadow-raised">
                      <div className="flex flex-wrap items-center gap-2">
                        {isOpportunityType(row.type) ? (
                          <Badge variant={typeTone(row.type)}>{tTypes(row.type)}</Badge>
                        ) : null}
                        {row.is_demo ? (
                          <Badge variant="outline" size="sm">
                            {t('demoBadge')}
                          </Badge>
                        ) : null}
                      </div>

                      <h2 className="text-lg font-bold leading-7 text-foreground">{title}</h2>

                      <p className="text-sm font-semibold text-muted-foreground">
                        {organization ?? t('organizationUnknown')}
                      </p>

                      {translation?.short_summary ? (
                        <p className="line-clamp-3 text-sm leading-6 text-muted-foreground">
                          {translation.short_summary}
                        </p>
                      ) : null}

                      <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                        <span>{location}</span>
                        <span>
                          <span className="sr-only">{t('deadlineLabel')}: </span>
                          {deadline}
                        </span>
                      </div>
                    </article>
                  </Link>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}

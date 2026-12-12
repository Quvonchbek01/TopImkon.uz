import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import {
  BadgeCheck,
  CalendarClock,
  CircleDollarSign,
  ExternalLink,
  GraduationCap,
  Link2,
  MapPin,
} from 'lucide-react';
import { cache } from 'react';

import { Suspense } from 'react';

import { DeadlineDisplay } from '@/components/opportunity/deadline-display';
import { EligibilityChecklist } from '@/components/opportunity/eligibility-checklist';
import { Markdown } from '@/components/opportunity/markdown';
import { OpportunityCard } from '@/components/opportunity/opportunity-card';
import { OpportunitySavedSkeleton } from '@/components/opportunity/opportunity-actions-skeleton';
import { OpportunitySaveButton } from '@/components/opportunity/opportunity-save-button';
import { ReportButton } from '@/components/opportunity/report-button';
import { ShareButton } from '@/components/opportunity/share-button';
import { ViewTracker } from '@/components/opportunity/view-tracker';
import { JsonLd } from '@/components/seo/json-ld';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { getSessionUser } from '@/lib/auth/session';
import { todayInTimeZone } from '@/lib/date';
import { alternateLanguages, canonicalPath, localeUrl } from '@/lib/i18n/alternates';
import { Link } from '@/lib/i18n/navigation';
import { requireLocale } from '@/lib/i18n/server';
import { fetchDetail, fetchSimilar } from '@/lib/opportunity/detail';
import { buildJsonLd, pickTranslation } from '@/lib/opportunity/seo';
import { typeTone } from '@/lib/opportunity/type-color';
import { isOpportunityType } from '@/lib/opportunity/types';
import { deadlineInfo } from '@/lib/search/display';
import { buildBreadcrumbJsonLd } from '@/lib/seo/structured-data';

type OpportunityParams = Promise<{ locale: string; slug: string }>;

/** One request may render metadata and the page; fetch the row once. */
const getDetail = cache(fetchDetail);

async function load(params: OpportunityParams) {
  const { slug } = await params;
  const locale = await requireLocale(params);
  const detail = await getDetail(slug);
  return { locale, detail };
}

function isDisplayable(status: string): boolean {
  return status === 'published' || status === 'archived';
}

export async function generateMetadata({
  params,
}: {
  params: OpportunityParams;
}): Promise<Metadata> {
  const { locale, detail } = await load(params);
  const t = await getTranslations({ locale, namespace: 'pages.opportunity' });

  if (!detail || !isDisplayable(detail.status)) {
    return { title: t('notFound') };
  }

  const translation = pickTranslation(detail.translations, locale);
  if (!translation) return { title: t('notFound') };

  const path = `/opportunities/${detail.slug}`;
  const canonical = canonicalPath(locale, path);
  const languages = alternateLanguages(path);

  return {
    title: translation.title,
    description: translation.short_summary ?? undefined,
    alternates: { canonical, languages },
    // Archived listings stay reachable but must not be indexed (PROJECT_SPEC 4.8).
    robots: detail.status === 'archived' ? { index: false, follow: true } : undefined,
    openGraph: {
      type: 'website',
      title: translation.title,
      description: translation.short_summary ?? undefined,
      url: canonical,
      siteName: 'TopImkon',
    },
    twitter: {
      card: 'summary_large_image',
      title: translation.title,
      description: translation.short_summary ?? undefined,
    },
  };
}

export default async function OpportunityPage({ params }: { params: OpportunityParams }) {
  const { locale, detail } = await load(params);
  if (!detail || !isDisplayable(detail.status)) {
    notFound();
  }

  const t = await getTranslations({ locale, namespace: 'pages.opportunity' });
  const tTypes = await getTranslations({ locale, namespace: 'types' });
  const tFunding = await getTranslations({ locale, namespace: 'funding' });
  const tFacts = await getTranslations({ locale, namespace: 'facts' });
  const tDocs = await getTranslations({ locale, namespace: 'documents' });
  const tLevels = await getTranslations({ locale, namespace: 'educationLevels' });
  const tExplore = await getTranslations({ locale, namespace: 'pages.explore' });
  const tNav = await getTranslations({ locale, namespace: 'nav' });

  const translation = pickTranslation(detail.translations, locale) ?? {
    title: detail.slug,
    short_summary: null,
    description_md: null,
    benefits: null,
    how_to_apply: null,
  };

  const isArchived = detail.status === 'archived';
  const deadline = deadlineInfo(detail, todayInTimeZone());
  const isClosed = !isArchived && deadline.kind === 'closed';
  const open = !isArchived && !isClosed;

  const closedLabel = deadline.date
    ? new Intl.DateTimeFormat(locale, {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
      }).format(new Date(`${deadline.date}T12:00:00Z`))
    : '';

  const similar = await fetchSimilar(detail.slug, detail.type, 3);

  const user = await getSessionUser();
  const nextPath = `/${locale}/opportunities/${detail.slug}`;

  const location = [detail.city, detail.country].filter(Boolean).join(', ');
  const jsonLd = buildJsonLd({ detail, translation, locale, open });

  /** Home › Explore › this listing: the trail Google prints in the result. */
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: tNav('home'), url: localeUrl(locale, '') },
    { name: tNav('explore'), url: localeUrl(locale, '/explore') },
    { name: translation.title, url: localeUrl(locale, `/opportunities/${detail.slug}`) },
  ]);

  return (
    <div className="mx-auto w-full max-w-[840px] px-4 py-8 pb-40 sm:px-6 lg:px-8 lg:py-12 lg:pb-16">
      <ViewTracker id={detail.id} />

      <JsonLd value={jsonLd} />
      <JsonLd value={breadcrumbJsonLd} />

      <Link
        href="/explore"
        className="inline-flex items-center gap-1 rounded-sm text-sm font-semibold text-brand-500 hover:text-brand-700"
      >
        {t('backToExplore')}
      </Link>

      {isArchived || isClosed ? (
        <div
          role="status"
          className="mt-4 rounded-md border border-border bg-muted px-4 py-3 text-sm font-semibold text-muted-foreground"
        >
          {isArchived ? t('archivedBanner') : t('closedBanner', { date: closedLabel })}
        </div>
      ) : null}

      {/* Organization line with verified and demo marks. */}
      <div className="mt-6 flex items-start gap-3">
        {detail.organization.logo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={detail.organization.logo_url}
            alt={detail.organization.name}
            width={44}
            height={44}
            className="size-11 shrink-0 rounded-xl border border-border bg-surface object-cover"
          />
        ) : (
          <span
            aria-hidden="true"
            className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-lg font-extrabold text-brand-700"
          >
            {(detail.organization.name.trim().charAt(0) || '?').toUpperCase()}
          </span>
        )}
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-muted-foreground">
            {detail.organization.name}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            {isOpportunityType(detail.type) ? (
              <Badge variant={typeTone(detail.type)}>{tTypes(detail.type)}</Badge>
            ) : null}
            {detail.is_verified ? (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700">
                <BadgeCheck aria-hidden="true" className="size-4" strokeWidth={2} />
                {tExplore('verifiedLabel')}
              </span>
            ) : null}
            {detail.is_demo ? (
              <Badge variant="outline" size="sm">
                {tExplore('demoBadge')}
              </Badge>
            ) : null}
          </div>
        </div>
      </div>

      <h1 className="mt-5 text-2xl font-extrabold leading-tight tracking-tight text-foreground sm:text-3xl">
        {translation.title}
      </h1>
      {translation.short_summary ? (
        <p className="mt-3 max-w-[70ch] text-base leading-7 text-muted-foreground">
          {translation.short_summary}
        </p>
      ) : null}

      {/* Key facts. */}
      <section
        aria-labelledby="key-facts"
        className="mt-6 rounded-lg border border-border bg-card p-5"
      >
        <h2 id="key-facts" className="sr-only">
          {t('title')}
        </h2>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
              {tFacts('deadlineLabel')}
            </p>
            <div className="mt-1">
              <DeadlineDisplay
                deadlineType={detail.deadline_type}
                deadlineDate={detail.deadline_date}
                typicalMonth={detail.typical_month}
                locale={locale}
              />
            </div>
          </div>

          <Fact
            icon={<CircleDollarSign aria-hidden="true" className="size-4" strokeWidth={1.75} />}
            label={tFacts('fundingLabel')}
            value={tFunding(detail.funding_type)}
          />
          <Fact
            icon={<MapPin aria-hidden="true" className="size-4" strokeWidth={1.75} />}
            label={tFacts('locationLabel')}
            value={detail.is_remote ? tFacts('remote') : location || tFacts('locationUnknown')}
          />
          <Fact
            icon={<GraduationCap aria-hidden="true" className="size-4" strokeWidth={1.75} />}
            label={tFacts('levelLabel')}
            value={
              detail.education_levels.length > 0
                ? detail.education_levels.map((level) => tLevels(level)).join(', ')
                : tFacts('anyLevel')
            }
          />
          {detail.duration_months ? (
            <Fact
              icon={<CalendarClock aria-hidden="true" className="size-4" strokeWidth={1.75} />}
              label={tFacts('durationLabel')}
              value={`${detail.duration_months} ${tFacts('durationUnit')}`}
            />
          ) : null}
        </div>
      </section>

      {/* Actions (desktop). */}
      {open ? (
        <div className="mt-5 hidden lg:block">
          <div className="flex flex-wrap items-center gap-3">
            <Button asChild size="lg">
              <a href={detail.application_url} target="_blank" rel="noopener noreferrer nofollow">
                {t('applyCta')}
                <ExternalLink aria-hidden="true" className="size-5" />
              </a>
            </Button>
            <ShareButton title={translation.title} />
            <Suspense fallback={<OpportunitySavedSkeleton />}>
              <OpportunitySaveButton opportunityId={detail.id} />
            </Suspense>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">{t('applyHint')}</p>
        </div>
      ) : null}

      {/* Eligibility checklist; archived rows have no live application. */}
      {!isArchived ? (
        <div className="mt-8">
          <EligibilityChecklist opportunity={detail} />
        </div>
      ) : null}

      {translation.description_md ? (
        <section className="mt-10">
          <h2 className="text-xl font-extrabold text-foreground">{t('about')}</h2>
          <div className="max-w-[70ch]">
            <Markdown source={translation.description_md} />
          </div>
        </section>
      ) : null}

      {translation.benefits ? (
        <section className="mt-8">
          <h2 className="text-xl font-extrabold text-foreground">{t('benefits')}</h2>
          <div className="max-w-[70ch]">
            <Markdown source={translation.benefits} />
          </div>
        </section>
      ) : null}

      {translation.how_to_apply ? (
        <section className="mt-8">
          <h2 className="text-xl font-extrabold text-foreground">{t('howToApply')}</h2>
          <div className="max-w-[70ch]">
            <Markdown source={translation.how_to_apply} />
          </div>
        </section>
      ) : null}

      {/* Documents checklist. */}
      <section className="mt-10">
        <h2 className="text-xl font-extrabold text-foreground">{t('documentsTitle')}</h2>
        {detail.required_documents.length > 0 ? (
          <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {detail.required_documents.map((doc) => (
              <li
                key={doc}
                className="flex items-center gap-2 rounded-md border border-border bg-card px-3 py-2 text-sm font-semibold text-foreground"
              >
                <CheckSquare />
                {tDocs(doc)}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">{t('documentsEmpty')}</p>
        )}
      </section>

      {/* Official source. Every listing links to it (PROJECT_SPEC.md section 5). */}
      <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border pt-5">
        <a
          href={detail.source_url}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="inline-flex items-center gap-1 rounded-sm text-sm font-semibold text-brand-500 underline underline-offset-4 hover:text-brand-700"
        >
          <Link2 aria-hidden="true" className="size-4" />
          {t('sourceLink')}
        </a>
        {detail.views_count > 0 ? (
          <span className="text-xs text-muted-foreground">
            {t('viewsCount', { count: detail.views_count })}
          </span>
        ) : null}
        {open ? (
          <span className="sm:ml-auto">
            <ReportButton
              opportunityId={detail.id}
              signedIn={Boolean(user)}
              nextPath={nextPath}
              slug={detail.slug}
            />
          </span>
        ) : null}
      </div>

      {similar.length > 0 ? (
        <section className="mt-12">
          <h2 className="text-xl font-extrabold text-foreground">{t('similar')}</h2>
          <ul className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {similar.map((hit) => (
              <li key={hit.id} className="h-full">
                <OpportunityCard hit={hit} locale={locale} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* Sticky mobile action bar, above the bottom tabs. */}
      {open ? (
        <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-40 border-t border-border bg-card/95 px-4 py-3 backdrop-blur lg:hidden">
          <div className="mx-auto flex max-w-[840px] items-center gap-2">
            <Button asChild size="lg" className="flex-1">
              <a href={detail.application_url} target="_blank" rel="noopener noreferrer nofollow">
                {t('applyCta')}
                <ExternalLink aria-hidden="true" className="size-5" />
              </a>
            </Button>
            <ShareButton title={translation.title} compact />
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Fact({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-1 flex items-center gap-1.5 text-base font-semibold text-foreground">
        <span className="text-muted-foreground">{icon}</span>
        {value}
      </p>
    </div>
  );
}

function CheckSquare() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      className="size-4 shrink-0 text-teal-700"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
    >
      <rect x={2.5} y={2.5} width={15} height={15} rx={3} />
      <path d="M6 10.5l2.5 2.5L14 7.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

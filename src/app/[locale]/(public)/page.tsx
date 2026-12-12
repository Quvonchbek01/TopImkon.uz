import type { Metadata } from 'next';
import { ArrowRight, Clock3 } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { HomeListingCard } from '@/components/home/home-listing-card';
import { TypewriterSearchForm } from '@/components/search/typewriter-search-input';
import { JsonLd } from '@/components/seo/json-ld';
import { Button } from '@/components/ui/button';
import { SpotlightCard } from '@/components/ui/spotlight-card';
import { Link } from '@/lib/i18n/navigation';
import { localeUrl, pageAlternates } from '@/lib/i18n/alternates';
import { requireLocale, type LocaleParams } from '@/lib/i18n/server';
import { exploreTypePath } from '@/lib/opportunity/type-path';
import { hitTitle } from '@/lib/search/display';
import { fetchHomeSections } from '@/lib/search/home';
import { buildItemListJsonLd } from '@/lib/seo/structured-data';
import { typeChipClass } from '@/lib/opportunity/type-color';
import type { OpportunityType } from '@/lib/opportunity/types';

/** Hero shortcuts: six of the fourteen types, the most searched ones. */
const shortcuts: OpportunityType[] = [
  'scholarship_master',
  'internship',
  'exchange',
  'summer_school',
  'competition',
  'fellowship',
];

const steps = [
  { titleKey: 'step1Title', bodyKey: 'step1Body' },
  { titleKey: 'step2Title', bodyKey: 'step2Body' },
  { titleKey: 'step3Title', bodyKey: 'step3Body' },
] as const;

/**
 * Splits the hero title around a highlighted phrase. The server-rendered text
 * stays whole (fluid, translatable); only the matched phrase is wrapped in the
 * accent span. If the phrase is absent the title renders unchanged, so a bad
 * translation can never drop words.
 */
function splitHighlight(title: string, highlight: string): [string, string, string] | null {
  if (!highlight) return null;
  const index = title.indexOf(highlight);
  if (index < 0) return null;
  return [title.slice(0, index), highlight, title.slice(index + highlight.length)];
}

/**
 * Home screen (Stage 6): hero search, type shortcuts, the closing-soon strip,
 * featured listings, "How it works" and trust numbers. Listings come from the
 * search RPC so lifecycle and sorting rules match Explore.
 */
export const dynamic = 'force-dynamic';

/**
 * The home page owns the canonical URL and the `hreflang` cluster of
 * `/{locale}`; the title, the description and `robots` come from the locale
 * layout (metadata is merged field by field).
 */
export async function generateMetadata({ params }: { params: LocaleParams }): Promise<Metadata> {
  const locale = await requireLocale(params);
  return { alternates: pageAlternates(locale, '') };
}

export default async function HomePage({ params }: { params: LocaleParams }) {
  const locale = await requireLocale(params);
  const t = await getTranslations('pages.home');
  const tTypes = await getTranslations('types');
  const tSearch = await getTranslations('search');

  let sections: Awaited<ReturnType<typeof fetchHomeSections>> | null = null;
  try {
    sections = await fetchHomeSections();
  } catch (error) {
    console.error('[home] could not load sections', error);
  }

  const closingSoon = sections?.closingSoon ?? [];
  const featured = sections?.featured ?? [];

  const titleParts = splitHighlight(t('title'), t('titleHighlight'));

  // Real database counts; the message values are the last-known snapshot and
  // only used if the sections query failed, so the cards never read "0".
  const totalListings = sections ? String(sections.totalPublished) : t('trust1Value');
  const countryCount = sections ? String(sections.countryCount) : t('trust2Value');

  const trustItems = [
    { value: totalListings, label: t('trust1Label') },
    { value: countryCount, label: t('trust2Label') },
    { value: t('trust3Value'), label: t('trust3Label') },
  ];

  // "11 ta imkoniyat turi · 3 tilda" — the type count is live, the "3 tilda"
  // suffix is a fixed site fact, so the note can never overstate coverage.
  const coverageNote = t('coverageNote', {
    count: sections ? sections.typeCount : 14,
  });

  // Two ItemLists, one per visible strip: Google reads each as a collection.
  const closingSoonJsonLd =
    closingSoon.length > 0
      ? buildItemListJsonLd({
          name: t('closingSoonTitle'),
          items: closingSoon.map((hit) => ({
            name: hitTitle(hit, locale),
            url: localeUrl(locale, `/opportunities/${hit.slug}`),
          })),
        })
      : null;
  const featuredJsonLd =
    featured.length > 0
      ? buildItemListJsonLd({
          name: t('featuredTitle'),
          items: featured.map((hit) => ({
            name: hitTitle(hit, locale),
            url: localeUrl(locale, `/opportunities/${hit.slug}`),
          })),
        })
      : null;

  return (
    <>
      {closingSoonJsonLd ? <JsonLd value={closingSoonJsonLd} /> : null}
      {featuredJsonLd ? <JsonLd value={featuredJsonLd} /> : null}
      {/* Hero band: transparent so the night backdrop shows through. The copy is
          the original site copy; only the visual treatment changed. */}
      <section className="relative">
        <div className="mx-auto w-full max-w-[1200px] px-4 pb-12 pt-12 sm:px-6 lg:px-8 lg:pb-20 lg:pt-24">
          <div className="intro max-w-3xl">
            <h1 className="max-w-[18ch] text-4xl font-semibold leading-[1.05] tracking-[-0.03em] text-foreground sm:text-6xl lg:text-7xl">
              {titleParts ? (
                <>
                  {titleParts[0]}
                  <span className="title-accent">{titleParts[1]}</span>
                  {titleParts[2]}
                </>
              ) : (
                t('title')
              )}
            </h1>

            <p className="mt-4 max-w-[52ch] text-base leading-7 text-muted-foreground sm:text-lg">
              {t('subtitle')}
            </p>

            <TypewriterSearchForm
              id="hero-search"
              action={`/${locale}/explore`}
              placeholders={[
                t('searchPlaceholder'),
                t('searchPlaceholder2'),
                t('searchPlaceholder3'),
              ]}
              submitLabel={tSearch('submit')}
              className="mt-7 max-w-2xl"
            />

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Button asChild size="lg">
                <Link href="/explore">
                  {t('exploreCta')}
                  <ArrowRight aria-hidden="true" className="size-5" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href="/auth/signup">{t('signupCta')}</Link>
              </Button>
            </div>
          </div>

          <h2 className="mt-10 text-xs font-bold uppercase tracking-wide text-muted-foreground">
            {t('shortcutsTitle')}
          </h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {shortcuts.map((type) => (
              <li key={type}>
                <Link
                  href={exploreTypePath(type)}
                  className={`inline-flex h-10 items-center rounded-full border px-4 text-sm font-semibold transition-transform hover:-translate-y-0.5 ${typeChipClass(type)}`}
                >
                  {tTypes(type)}
                </Link>
              </li>
            ))}
          </ul>

          {/* Real counts, not a fixed claim: "N types" folds in as a quiet
              footnote instead of occupying a big "at a glance" tile. */}
          <p className="mt-3 text-xs text-muted-foreground">{coverageNote}</p>
        </div>
      </section>

      {/* Closing soon strip. */}
      {closingSoon.length > 0 ? (
        <section className="reveal pt-12 lg:pt-16">
          <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                <Clock3 aria-hidden="true" className="size-6 text-brand-700" />
                {t('closingSoonTitle')}
              </h2>
              <Button asChild variant="ghost" size="sm" className="text-brand-500">
                <Link href="/explore?sort=deadline">
                  {t('seeAll')}
                  <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
              </Button>
            </div>
            <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {closingSoon.map((hit) => (
                <li key={hit.id} className="h-full">
                  <HomeListingCard hit={hit} locale={locale} />
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      {/* Featured. */}
      {featured.length > 0 ? (
        <section className="reveal pt-12 lg:pt-16">
          <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-8">
            <h2 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
              {t('featuredTitle')}
            </h2>
            <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((hit) => (
                <li key={hit.id} className="h-full">
                  <HomeListingCard hit={hit} locale={locale} />
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      {/* How it works. */}
      <section className="reveal bg-brand-50">
        <div className="mx-auto w-full max-w-[1200px] px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <h2 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            {t('howTitle')}
          </h2>
          <p className="mt-2 max-w-[60ch] text-muted-foreground">{t('howSubtitle')}</p>

          <ol className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6">
            {steps.map((step, index) => (
              <li
                key={step.titleKey}
                className={
                  index === 0 ? 'sm:col-span-2 lg:col-span-3 lg:row-span-2' : 'lg:col-span-3'
                }
              >
                <SpotlightCard className="flex h-full flex-col rounded-lg border border-border bg-card p-5 shadow-card">
                  <span className="tabular-nums flex size-10 items-center justify-center rounded-full bg-primary text-lg font-extrabold text-primary-foreground">
                    {index + 1}
                  </span>
                  <h3 className="mt-4 text-lg font-bold leading-7 text-foreground">
                    {t(step.titleKey)}
                  </h3>
                  <p className="mt-1 text-sm leading-6 text-muted-foreground">{t(step.bodyKey)}</p>
                </SpotlightCard>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Trust numbers: real counts (listings, countries) plus the free promise. */}
      <section className="reveal pt-12 lg:pt-16">
        <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            {t('trustTitle')}
          </h2>
          <p className="mt-2 max-w-[60ch] text-muted-foreground">{t('trustSubtitle')}</p>
          <dl className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {trustItems.map((item, index) => (
              <SpotlightCard
                key={item.label}
                className={
                  index === 0
                    ? 'flex flex-col rounded-lg border border-border bg-card p-6 sm:col-span-2 lg:col-span-2'
                    : 'flex flex-col rounded-lg border border-border bg-card p-6'
                }
              >
                <dt className="order-2 mt-1 text-sm text-muted-foreground">{item.label}</dt>
                <dd className="tabular-nums text-3xl font-extrabold text-foreground">
                  {item.value}
                </dd>
              </SpotlightCard>
            ))}
          </dl>
        </div>
      </section>
    </>
  );
}

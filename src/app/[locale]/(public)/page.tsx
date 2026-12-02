import { ArrowRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { SearchForm } from '@/components/search/search-form';
import { Button } from '@/components/ui/button';
import { Link } from '@/lib/i18n/navigation';
import { requireLocale, type LocaleParams } from '@/lib/i18n/server';
import { typeSurfaceClass } from '@/lib/opportunity/type-color';
import type { OpportunityType } from '@/lib/opportunity/types';

/** The locale layout already provides the home title and description. */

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

const trust = [
  { valueKey: 'trust1Value', labelKey: 'trust1Label' },
  { valueKey: 'trust2Value', labelKey: 'trust2Label' },
  { valueKey: 'trust3Value', labelKey: 'trust3Label' },
] as const;

/**
 * Home screen (Stage 1). The closing-soon strip and featured listings are added
 * in Stage 6 when the Explore data layer exists; this page stays honest until
 * then and does not show fake cards.
 */
export default async function HomePage({ params }: { params: LocaleParams }) {
  const locale = await requireLocale(params);
  const t = await getTranslations('pages.home');
  const tTypes = await getTranslations('types');

  return (
    <>
      {/* Hero band: orange-500 with fixed espresso text and a large search field. */}
      <section className="bg-orange-500">
        <div className="mx-auto w-full max-w-[1200px] px-4 pb-10 pt-10 sm:px-6 lg:px-8 lg:pb-14 lg:pt-16">
          <div className="max-w-3xl">
            <h1 className="text-4xl font-extrabold leading-[1.08] tracking-tight text-on-orange sm:text-5xl lg:text-6xl">
              {t('title')}
            </h1>
            <p className="mt-4 max-w-[52ch] text-base leading-7 text-on-orange/85 sm:text-lg">
              {t('subtitle')}
            </p>

            <SearchForm
              locale={locale}
              id="hero-search"
              variant="hero"
              placeholder={t('searchPlaceholder')}
              className="mt-6 max-w-2xl"
            />

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Button asChild variant="inverse" size="lg">
                <Link href="/explore">
                  {t('exploreCta')}
                  <ArrowRight aria-hidden="true" className="size-5" />
                </Link>
              </Button>
              <Button asChild variant="onOrange" size="lg">
                <Link href="/auth/signup">{t('signupCta')}</Link>
              </Button>
            </div>
          </div>

          <h2 className="mt-8 text-xs font-bold uppercase tracking-wide text-on-orange/70">
            {t('shortcutsTitle')}
          </h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {shortcuts.map((type) => (
              <li key={type}>
                <Link
                  href={`/explore?type=${type}`}
                  className={`inline-flex h-10 items-center rounded-full px-4 text-sm font-semibold transition-transform hover:-translate-y-0.5 ${typeSurfaceClass(type)}`}
                >
                  {tTypes(type)}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* How it works. */}
      <section className="bg-peach-50">
        <div className="mx-auto w-full max-w-[1200px] px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <h2 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            {t('howTitle')}
          </h2>
          <p className="mt-2 max-w-[60ch] text-muted-foreground">{t('howSubtitle')}</p>

          <ol className="mt-8 grid gap-4 sm:grid-cols-3">
            {steps.map((step, index) => (
              <li key={step.titleKey} className="rounded-lg bg-card p-5 shadow-card">
                <span className="tabular-nums flex size-10 items-center justify-center rounded-full bg-primary text-lg font-extrabold text-primary-foreground">
                  {index + 1}
                </span>
                <h3 className="mt-4 text-lg font-bold leading-7 text-foreground">
                  {t(step.titleKey)}
                </h3>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">{t(step.bodyKey)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Trust numbers. */}
      <section className="pt-12 lg:pt-16">
        <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            {t('trustTitle')}
          </h2>
          <dl className="mt-6 grid gap-4 sm:grid-cols-3">
            {trust.map((item) => (
              <div
                key={item.valueKey}
                className="flex flex-col rounded-lg border border-border bg-card p-6"
              >
                <dt className="order-2 mt-1 text-sm text-muted-foreground">{t(item.labelKey)}</dt>
                <dd className="tabular-nums text-3xl font-extrabold text-foreground">
                  {t(item.valueKey)}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </>
  );
}

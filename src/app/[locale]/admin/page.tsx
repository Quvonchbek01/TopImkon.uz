import { getTranslations } from 'next-intl/server';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { fetchDashboard } from '@/lib/admin/data';
import { Link } from '@/lib/i18n/navigation';
import { pageMetadata } from '@/lib/i18n/metadata';
import { requireLocale, type LocaleParams } from '@/lib/i18n/server';
import { todayInTimeZone } from '@/lib/date';
import { daysUntil } from '@/lib/search/display';

export const generateMetadata = pageMetadata('admin.dashboard', { index: false, follow: false });

/**
 * Admin dashboard (PROJECT_SPEC.md section 11): counts, closing soon, needing
 * re-verification, open reports and new suggestions. Every block links to the
 * page where the work is done.
 */
export default async function AdminDashboardPage({ params }: { params: LocaleParams }) {
  const locale = await requireLocale(params);
  const t = await getTranslations('admin.dashboard');
  const tStatus = await getTranslations('admin.status');
  const data = await fetchDashboard();
  const today = todayInTimeZone();

  const cards = [
    { key: 'published', value: data.counts.published, href: `/admin/listings?status=published` },
    { key: 'drafts', value: data.counts.drafts, href: `/admin/listings?status=draft` },
    { key: 'held', value: data.counts.held, href: `/admin/listings?status=reported_hold` },
    { key: 'reports', value: data.counts.openReports, href: '/admin/reports' },
    { key: 'suggestions', value: data.counts.newSuggestions, href: '/admin/suggestions' },
  ] as const;

  return (
    <div className="space-y-10">
      <section aria-labelledby="admin-counts">
        <h2 id="admin-counts" className="text-lg font-bold text-foreground">
          {t('countsTitle')}
        </h2>
        <ul className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-5">
          {cards.map((card) => (
            <li key={card.key}>
              <Link
                href={card.href}
                className="block rounded-lg border border-border bg-card p-4 hover:bg-accent"
              >
                <p className="text-2xl font-extrabold tabular-nums text-foreground">{card.value}</p>
                <p className="mt-1 text-sm font-semibold text-muted-foreground">
                  {t(`counts.${card.key}`)}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="admin-closing">
        <div className="flex items-center justify-between gap-3">
          <h2 id="admin-closing" className="text-lg font-bold text-foreground">
            {t('closingSoonTitle')}
          </h2>
          <Link href="/admin/listings" className="text-sm font-semibold text-brand-500">
            {t('allListings')}
          </Link>
        </div>
        {data.closingSoon.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">{t('closingSoonEmpty')}</p>
        ) : (
          <ul className="mt-3 divide-y divide-border rounded-lg border border-border bg-card">
            {data.closingSoon.map((listing) => {
              const days = listing.deadline_date ? daysUntil(listing.deadline_date, today) : null;
              return (
                <li key={listing.id} className="flex flex-wrap items-center gap-2 p-3">
                  <Link
                    href={`/admin/listings/${listing.id}`}
                    className="min-w-0 flex-1 truncate font-semibold text-foreground hover:underline"
                  >
                    {listing.slug}
                  </Link>
                  {days !== null ? (
                    <Badge variant={days <= 7 ? 'urgent' : days <= 30 ? 'warning' : 'far'}>
                      {t('daysLeft', { count: days })}
                    </Badge>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="admin-reverify">
        <h2 id="admin-reverify" className="text-lg font-bold text-foreground">
          {t('reverifyTitle')}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{t('reverifyBody')}</p>
        {data.needsReverification.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">{t('reverifyEmpty')}</p>
        ) : (
          <ul className="mt-3 divide-y divide-border rounded-lg border border-border bg-card">
            {data.needsReverification.map((listing) => (
              <li key={listing.id} className="flex flex-wrap items-center gap-2 p-3">
                <Link
                  href={`/admin/listings/${listing.id}`}
                  className="min-w-0 flex-1 truncate font-semibold text-foreground hover:underline"
                >
                  {listing.slug}
                </Link>
                <span className="text-xs text-muted-foreground">
                  {listing.last_verified_at
                    ? t('lastVerified', {
                        date: new Intl.DateTimeFormat(locale, {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        }).format(new Date(listing.last_verified_at)),
                      })
                    : ''}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="admin-open-reports">
        <div className="flex items-center justify-between gap-3">
          <h2 id="admin-open-reports" className="text-lg font-bold text-foreground">
            {t('openReportsTitle')}
          </h2>
          <Link href="/admin/reports" className="text-sm font-semibold text-brand-500">
            {t('viewAll')}
          </Link>
        </div>
        {data.openReports.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">{t('openReportsEmpty')}</p>
        ) : (
          <ul className="mt-3 divide-y divide-border rounded-lg border border-border bg-card">
            {data.openReports.map((report) => (
              <li key={report.id} className="flex flex-wrap items-center gap-2 p-3">
                <Badge variant={report.reason === 'scam' ? 'berry' : 'warning'}>
                  {t(`reasons.${report.reason}`)}
                </Badge>
                <span className="min-w-0 flex-1 truncate font-semibold text-foreground">
                  {report.opportunities?.slug ?? '—'}
                </span>
                <span className="text-xs text-muted-foreground">
                  {tStatus(report.opportunities?.status ?? 'draft')}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="admin-suggestions">
        <div className="flex items-center justify-between gap-3">
          <h2 id="admin-suggestions" className="text-lg font-bold text-foreground">
            {t('suggestionsTitle')}
          </h2>
          <Link href="/admin/suggestions" className="text-sm font-semibold text-brand-500">
            {t('viewAll')}
          </Link>
        </div>
        {data.newSuggestions.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">{t('suggestionsEmpty')}</p>
        ) : (
          <ul className="mt-3 divide-y divide-border rounded-lg border border-border bg-card">
            {data.newSuggestions.map((suggestion) => (
              <li key={suggestion.id} className="flex flex-wrap items-center gap-2 p-3">
                <a
                  href={suggestion.url}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="min-w-0 flex-1 truncate font-semibold text-brand-500 underline underline-offset-4"
                >
                  {suggestion.url}
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="flex flex-wrap gap-2 border-t border-border pt-5">
        <Button asChild>
          <Link href="/admin/listings/new">{t('createListing')}</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/admin/reports">{t('reviewReports')}</Link>
        </Button>
      </div>
    </div>
  );
}

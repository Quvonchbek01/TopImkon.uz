import { getTranslations } from 'next-intl/server';

import { QueueAction } from '@/components/admin/queue-action';
import { Badge } from '@/components/ui/badge';
import { fetchReports } from '@/lib/admin/data';
import { resolveReportAction } from '@/lib/admin/queue-actions';
import { Link } from '@/lib/i18n/navigation';
import { pageMetadata } from '@/lib/i18n/metadata';
import { requireLocale, type LocaleParams } from '@/lib/i18n/server';

export const generateMetadata = pageMetadata('admin.reports', { index: false, follow: false });

type ReportsSearchParams = Promise<{ status?: string | string[] }>;

/** Reports queue: dismiss, hide (draft) or archive the reported listing. */
export default async function AdminReportsPage({
  params,
  searchParams,
}: {
  params: LocaleParams;
  searchParams: ReportsSearchParams;
}) {
  const locale = await requireLocale(params);
  const t = await getTranslations('admin.reports');
  const tStatus = await getTranslations('admin.status');
  const query = await searchParams;
  const status =
    query.status === 'all' ? 'all' : query.status === 'reviewing' ? 'reviewing' : 'open';
  const rows = await fetchReports(status);

  return (
    <div>
      <h2 className="text-xl font-extrabold text-foreground">{t('title')}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{t('subtitle')}</p>

      <div className="mt-4 flex gap-1">
        {(['open', 'reviewing', 'all'] as const).map((value) => (
          <Link
            key={value}
            href={value === 'open' ? '/admin/reports' : `/admin/reports?status=${value}`}
            aria-current={status === value ? 'true' : undefined}
            className={
              status === value
                ? 'inline-flex h-9 items-center rounded-full bg-tag-blue-bg px-3 text-sm font-semibold text-tag-blue-fg'
                : 'inline-flex h-9 items-center rounded-full px-3 text-sm font-semibold text-muted-foreground hover:bg-accent'
            }
          >
            {t(`filters.${value}`)}
          </Link>
        ))}
      </div>

      {rows.length === 0 ? (
        <div className="mt-6 rounded-lg border border-border bg-card p-6">
          <p className="font-semibold text-foreground">{t('emptyTitle')}</p>
          <p className="mt-1 text-sm text-muted-foreground">{t('emptyBody')}</p>
        </div>
      ) : (
        <ul className="mt-6 space-y-3">
          {rows.map((report) => (
            <li key={report.id} className="rounded-lg border border-border bg-card p-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={report.reason === 'scam' ? 'berry' : 'warning'}>
                  {t(`reasons.${report.reason}`)}
                </Badge>
                {report.opportunities ? (
                  <>
                    <Link
                      href={`/admin/listings/${report.opportunity_id}`}
                      className="min-w-0 flex-1 truncate font-semibold text-foreground hover:underline"
                    >
                      {report.opportunities.slug}
                    </Link>
                    <Badge variant="outline">{tStatus(report.opportunities.status)}</Badge>
                  </>
                ) : (
                  <span className="flex-1 text-muted-foreground">{t('listingGone')}</span>
                )}
                <span className="text-xs text-muted-foreground">
                  {new Intl.DateTimeFormat(locale, {
                    day: 'numeric',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                  }).format(new Date(report.created_at))}
                </span>
              </div>

              {report.details ? (
                <p className="mt-2 whitespace-pre-line text-sm text-muted-foreground">
                  {report.details}
                </p>
              ) : null}

              {report.status === 'open' ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  <QueueAction
                    id={report.id}
                    action={resolveReportAction}
                    payload="dismissed"
                    label={t('dismiss')}
                    pendingLabel={t('working')}
                  />
                  <QueueAction
                    id={report.id}
                    action={resolveReportAction}
                    payload="hidden"
                    label={t('hide')}
                    pendingLabel={t('working')}
                    variant="outline"
                  />
                  <QueueAction
                    id={report.id}
                    action={resolveReportAction}
                    payload="archived"
                    label={t('archive')}
                    pendingLabel={t('working')}
                    variant="destructive"
                  />
                </div>
              ) : (
                <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {t(`outcomes.${report.status}`)}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

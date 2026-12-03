import { getTranslations } from 'next-intl/server';

import { QueueAction } from '@/components/admin/queue-action';
import { Badge } from '@/components/ui/badge';
import { fetchSuggestions } from '@/lib/admin/data';
import { convertSuggestionAction, rejectSuggestionAction } from '@/lib/admin/queue-actions';
import { pageMetadata } from '@/lib/i18n/metadata';
import { requireLocale, type LocaleParams } from '@/lib/i18n/server';

export const generateMetadata = pageMetadata('admin.suggestions', { index: false, follow: false });

/** Suggestion queue: reject, or turn it into a draft listing to complete. */
export default async function AdminSuggestionsPage({ params }: { params: LocaleParams }) {
  const locale = await requireLocale(params);
  const t = await getTranslations('admin.suggestions');
  const rows = await fetchSuggestions('all');

  return (
    <div>
      <h2 className="text-xl font-extrabold text-foreground">{t('title')}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{t('subtitle')}</p>

      {rows.length === 0 ? (
        <div className="mt-6 rounded-lg border border-border bg-card p-6">
          <p className="font-semibold text-foreground">{t('emptyTitle')}</p>
          <p className="mt-1 text-sm text-muted-foreground">{t('emptyBody')}</p>
        </div>
      ) : (
        <ul className="mt-6 space-y-3">
          {rows.map((row) => (
            <li key={row.id} className="rounded-lg border border-border bg-card p-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant={
                    row.status === 'new'
                      ? 'sunflower'
                      : row.status === 'converted'
                        ? 'teal'
                        : row.status === 'rejected'
                          ? 'berry'
                          : 'outline'
                  }
                >
                  {t(`status.${row.status}`)}
                </Badge>
                <a
                  href={row.url}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="min-w-0 flex-1 truncate font-semibold text-teal-700 underline underline-offset-4"
                >
                  {row.url}
                </a>
                <span className="text-xs text-muted-foreground">
                  {new Intl.DateTimeFormat(locale, {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  }).format(new Date(row.created_at))}
                </span>
              </div>

              {row.note ? (
                <p className="mt-2 whitespace-pre-line text-sm text-muted-foreground">{row.note}</p>
              ) : null}

              {row.status === 'new' ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  <QueueAction
                    id={row.id}
                    action={convertSuggestionAction}
                    payload={null}
                    label={t('convert')}
                    pendingLabel={t('working')}
                  />
                  <QueueAction
                    id={row.id}
                    action={rejectSuggestionAction}
                    payload={null}
                    label={t('reject')}
                    pendingLabel={t('working')}
                    variant="outline"
                  />
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

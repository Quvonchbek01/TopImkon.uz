import { getTranslations } from 'next-intl/server';

import { fetchAuditLog } from '@/lib/admin/data';
import { pageMetadata } from '@/lib/i18n/metadata';
import { requireLocale, type LocaleParams } from '@/lib/i18n/server';

export const generateMetadata = pageMetadata('admin.audit', { index: false, follow: false });

/** Append-only audit log: who changed what, and when (PROJECT_SPEC.md section 11). */
export default async function AdminAuditPage({ params }: { params: LocaleParams }) {
  const locale = await requireLocale(params);
  const t = await getTranslations('admin.audit');
  const rows = await fetchAuditLog(100);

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
        <div className="mt-6 overflow-x-auto rounded-lg border border-border bg-card">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-peach-50 text-left">
              <tr>
                <th className="px-3 py-2 font-semibold">{t('columns.time')}</th>
                <th className="px-3 py-2 font-semibold">{t('columns.action')}</th>
                <th className="px-3 py-2 font-semibold">{t('columns.entity')}</th>
                <th className="px-3 py-2 font-semibold">{t('columns.actor')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-t border-border">
                  <td className="px-3 py-2 text-muted-foreground">
                    {new Intl.DateTimeFormat(locale, {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    }).format(new Date(row.created_at))}
                  </td>
                  <td className="px-3 py-2 font-mono text-xs font-semibold text-foreground">
                    {row.action}
                  </td>
                  <td className="px-3 py-2 font-mono text-xs text-muted-foreground">
                    {row.entity}
                    {row.entity_id ? `:${row.entity_id.slice(0, 8)}` : ''}
                  </td>
                  <td className="px-3 py-2 font-mono text-xs text-muted-foreground">
                    {row.actor ? row.actor.slice(0, 8) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

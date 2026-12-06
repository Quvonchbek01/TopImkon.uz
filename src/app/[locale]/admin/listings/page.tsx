import { getTranslations } from 'next-intl/server';
import { Search } from 'lucide-react';

import { StatusForm } from '@/components/admin/status-form';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { fetchListings, type ListingFilter } from '@/lib/admin/data';
import { Link } from '@/lib/i18n/navigation';
import { pageMetadata } from '@/lib/i18n/metadata';
import { requireLocale, type LocaleParams } from '@/lib/i18n/server';

export const generateMetadata = pageMetadata('admin.listings', { index: false, follow: false });

const FILTERS: ListingFilter[] = ['all', 'draft', 'published', 'reported_hold', 'archived'];

function parseFilter(value: string | string[] | undefined): ListingFilter {
  const raw = typeof value === 'string' ? value : 'all';
  return (FILTERS as string[]).includes(raw) ? (raw as ListingFilter) : 'all';
}

type ListingsSearchParams = Promise<{ status?: string | string[]; q?: string | string[] }>;

/** Listings table with status filters and a slug search. */
export default async function AdminListingsPage({
  params,
  searchParams,
}: {
  params: LocaleParams;
  searchParams: ListingsSearchParams;
}) {
  const locale = await requireLocale(params);
  const t = await getTranslations('admin.listings');
  const tStatus = await getTranslations('admin.status');
  const query = await searchParams;
  const filter = parseFilter(query.status);
  const search = typeof query.q === 'string' ? query.q : '';
  const rows = await fetchListings(filter, search);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-extrabold text-foreground">{t('title')}</h2>
        <Button asChild>
          <Link href="/admin/listings/new">{t('create')}</Link>
        </Button>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <ul className="flex flex-wrap gap-1">
          {FILTERS.map((value) => (
            <li key={value}>
              <Link
                href={value === 'all' ? '/admin/listings' : `/admin/listings?status=${value}`}
                aria-current={filter === value ? 'true' : undefined}
                className={
                  filter === value
                    ? 'inline-flex h-9 items-center rounded-full bg-tag-blue-bg px-3 text-sm font-semibold text-tag-blue-fg'
                    : 'inline-flex h-9 items-center rounded-full px-3 text-sm font-semibold text-muted-foreground hover:bg-accent'
                }
              >
                {t(`filters.${value}`)}
              </Link>
            </li>
          ))}
        </ul>

        <form action={`/${locale}/admin/listings`} className="ml-auto flex items-center gap-2">
          {filter !== 'all' ? <input type="hidden" name="status" value={filter} /> : null}
          <label htmlFor="admin-search" className="sr-only">
            {t('searchLabel')}
          </label>
          <Input
            id="admin-search"
            name="q"
            defaultValue={search}
            placeholder={t('searchPlaceholder')}
            className="h-9 w-48"
          />
          <Button type="submit" size="sm" variant="outline">
            <Search aria-hidden="true" className="size-4" strokeWidth={1.75} />
            {t('search')}
          </Button>
        </form>
      </div>

      {rows.length === 0 ? (
        <div className="mt-6 rounded-lg border border-border bg-card p-6">
          <p className="font-semibold text-foreground">{t('emptyTitle')}</p>
          <p className="mt-1 text-sm text-muted-foreground">{t('emptyBody')}</p>
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-lg border border-border bg-card">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="sticky top-0 bg-brand-50 text-left">
              <tr>
                <th className="px-3 py-2 font-semibold">{t('columns.title')}</th>
                <th className="px-3 py-2 font-semibold">{t('columns.organization')}</th>
                <th className="px-3 py-2 font-semibold">{t('columns.status')}</th>
                <th className="px-3 py-2 font-semibold">{t('columns.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const title =
                  row.opportunity_translations.find((tr) => tr.locale === locale)?.title ??
                  row.opportunity_translations.find((tr) => tr.locale === 'en')?.title ??
                  row.opportunity_translations[0]?.title ??
                  row.slug;
                return (
                  <tr key={row.id} className="border-t border-border hover:bg-brand-50">
                    <td className="max-w-[320px] px-3 py-2">
                      <Link
                        href={`/admin/listings/${row.id}`}
                        className="font-semibold text-foreground hover:underline"
                      >
                        {title}
                      </Link>
                      <p className="truncate font-mono text-xs text-muted-foreground">{row.slug}</p>
                    </td>
                    <td className="px-3 py-2 text-muted-foreground">
                      {row.organizations?.name ?? '—'}
                    </td>
                    <td className="px-3 py-2">
                      <Badge
                        variant={
                          row.status === 'published'
                            ? 'teal'
                            : row.status === 'reported_hold'
                              ? 'berry'
                              : row.status === 'archived'
                                ? 'closed'
                                : 'outline'
                        }
                      >
                        {tStatus(row.status)}
                      </Badge>
                    </td>
                    <td className="px-3 py-2">
                      <StatusForm id={row.id} status={row.status} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

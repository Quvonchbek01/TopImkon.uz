import { useTranslations } from 'next-intl';

import { Link } from '@/lib/i18n/navigation';
import type { SavedSort } from '@/lib/validation/user-content';

/**
 * Saved-list controls above the cards: the count and a sort by deadline (the
 * default) or by when they were saved. The active sort comes from the URL
 * (rendered by the server component); clicking a link only changes the query,
 * so the server returns the same cards in the new order.
 */
export function SavedToolbar({
  sort,
  count,
  locale,
}: {
  sort: SavedSort;
  count: number;
  locale: string;
}) {
  const t = useTranslations('saved');

  const options: { value: SavedSort; href: string }[] = [
    { value: 'deadline', href: `/${locale}/saved` },
    { value: 'saved', href: `/${locale}/saved?sort=saved` },
  ];

  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm font-semibold text-muted-foreground">{t('count', { count })}</p>

      <div className="flex items-center gap-1" role="group" aria-label={t('sortLabel')}>
        {options.map((option) => {
          const active = option.value === sort;
          return (
            <Link
              key={option.value}
              href={option.href}
              scroll={false}
              aria-current={active ? 'true' : undefined}
              className={
                active
                  ? 'rounded-full bg-tag-blue-bg px-3 py-1.5 text-sm font-semibold text-tag-blue-fg'
                  : 'rounded-full px-3 py-1.5 text-sm font-semibold text-muted-foreground hover:bg-accent'
              }
            >
              {t(`sort.${option.value}`)}
            </Link>
          );
        })}
      </div>
    </div>
  );
}

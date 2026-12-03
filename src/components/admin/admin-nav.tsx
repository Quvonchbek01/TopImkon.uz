'use client';

import { useTranslations } from 'next-intl';

import { Link, usePathname } from '@/lib/i18n/navigation';
import { cn } from '@/lib/utils';

const LINKS = [
  { href: '/admin', key: 'dashboard' },
  { href: '/admin/listings', key: 'listings' },
  { href: '/admin/import', key: 'import' },
  { href: '/admin/telegram', key: 'telegram' },
  { href: '/admin/reports', key: 'reports' },
  { href: '/admin/suggestions', key: 'suggestions' },
  { href: '/admin/audit', key: 'audit' },
] as const;

/**
 * Admin tabs (DESIGN.md 6.6: underline tabs with a 3px orange indicator).
 * The active tab matches on a segment boundary so `/admin` does not also light
 * up for `/admin/listings`.
 */
export function AdminNav() {
  const t = useTranslations('admin.nav');
  const pathname = usePathname();

  return (
    <nav aria-label={t('label')} className="mt-4 overflow-x-auto">
      <ul className="flex min-w-max gap-1 border-b border-border">
        {LINKS.map((link) => {
          const active =
            link.href === '/admin' ? pathname === '/admin' : pathname.startsWith(`${link.href}/`);
          return (
            <li key={link.href}>
              <Link
                href={link.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'inline-flex h-11 items-center border-b-[3px] px-3 text-sm font-semibold transition-colors',
                  active
                    ? 'border-orange-500 text-foreground'
                    : 'border-transparent text-muted-foreground hover:text-foreground',
                )}
              >
                {t(link.key)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

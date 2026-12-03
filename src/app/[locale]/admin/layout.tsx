import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';

import { requireStaff } from '@/lib/admin/access';
import { AdminNav } from '@/components/admin/admin-nav';
import { requireLocale, type LocaleParams } from '@/lib/i18n/server';

export const dynamic = 'force-dynamic';

/**
 * Admin shell (PROJECT_SPEC.md section 11, DESIGN.md 6.12). The guard runs here
 * once for every `/admin/*` page; each action re-checks the role again.
 */
export default async function AdminLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: LocaleParams;
}) {
  const locale = await requireLocale(params);
  const staff = await requireStaff(locale, '/admin');
  const t = await getTranslations('admin');

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
            {t('panelTitle')}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t('signedInAs', { email: staff.email ?? '' })} ·{' '}
            <span className="font-semibold capitalize">{t(`roles.${staff.role}`)}</span>
          </p>
        </div>
      </div>

      <AdminNav />

      <div className="mt-6 text-sm md:text-sm">{children}</div>
    </div>
  );
}

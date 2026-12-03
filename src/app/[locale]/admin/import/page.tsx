import { getTranslations } from 'next-intl/server';

import { ImportForm } from '@/components/admin/import-form';
import { pageMetadata } from '@/lib/i18n/metadata';
import { requireLocale, type LocaleParams } from '@/lib/i18n/server';

export const generateMetadata = pageMetadata('admin.import', { index: false, follow: false });

/** CSV import (PROJECT_SPEC.md section 6, Stage 10). */
export default async function AdminImportPage({ params }: { params: LocaleParams }) {
  const locale = await requireLocale(params);
  const t = await getTranslations('admin.import');

  return (
    <div>
      <h2 className="text-xl font-extrabold text-foreground">{t('title')}</h2>
      <p className="mt-1 max-w-[70ch] text-sm text-muted-foreground">{t('subtitle')}</p>
      <div className="mt-6">
        <ImportForm locale={locale} />
      </div>
    </div>
  );
}

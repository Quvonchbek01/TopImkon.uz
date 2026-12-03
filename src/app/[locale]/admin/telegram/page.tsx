import { getTranslations } from 'next-intl/server';

import { TelegramForm } from '@/components/admin/telegram-form';
import { fetchPostCandidates } from '@/lib/admin/telegram-actions';
import { pageMetadata } from '@/lib/i18n/metadata';
import { requireLocale, type LocaleParams } from '@/lib/i18n/server';

export const generateMetadata = pageMetadata('admin.telegram', { index: false, follow: false });

/** Telegram post generator (PROJECT_SPEC.md section 11, Stage 10). */
export default async function AdminTelegramPage({ params }: { params: LocaleParams }) {
  await requireLocale(params);
  const t = await getTranslations('admin.telegram');
  const candidates = await fetchPostCandidates();

  return (
    <div>
      <h2 className="text-xl font-extrabold text-foreground">{t('title')}</h2>
      <p className="mt-1 max-w-[70ch] text-sm text-muted-foreground">{t('subtitle')}</p>
      <div className="mt-6">
        <TelegramForm candidates={candidates} />
      </div>
    </div>
  );
}

import { getTranslations } from 'next-intl/server';

import { ResetForm } from '@/components/auth/reset-form';
import { Card, CardContent } from '@/components/ui/card';
import { pageMetadata } from '@/lib/i18n/metadata';
import { requireLocale, type LocaleParams } from '@/lib/i18n/server';

export const generateMetadata = pageMetadata('pages.reset');

export default async function ResetPage({ params }: { params: LocaleParams }) {
  const locale = await requireLocale(params);
  const t = await getTranslations('auth');

  return (
    <div className="mx-auto w-full max-w-[720px] px-4 py-10 sm:px-6 lg:py-16">
      <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
        {t('resetTitle')}
      </h1>
      <p className="mt-3 max-w-[60ch] text-base leading-7 text-muted-foreground sm:text-lg">
        {t('resetSubtitle')}
      </p>

      <Card className="mt-6 max-w-[520px]">
        <CardContent className="p-6">
          <ResetForm locale={locale} />
        </CardContent>
      </Card>
    </div>
  );
}

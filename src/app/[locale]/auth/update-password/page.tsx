import { getTranslations } from 'next-intl/server';

import { UpdatePasswordForm } from '@/components/auth/update-password-form';
import { Card, CardContent } from '@/components/ui/card';
import { requireUser } from '@/lib/auth/session';
import { pageMetadata } from '@/lib/i18n/metadata';
import { requireLocale, type LocaleParams } from '@/lib/i18n/server';

export const generateMetadata = pageMetadata('pages.updatePassword');

export default async function UpdatePasswordPage({ params }: { params: LocaleParams }) {
  const locale = await requireLocale(params);
  await requireUser(locale, `/${locale}/auth/update-password`);
  const t = await getTranslations('auth');

  return (
    <div className="mx-auto w-full max-w-[720px] px-4 py-10 sm:px-6 lg:py-16">
      <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
        {t('updatePasswordTitle')}
      </h1>
      <p className="mt-3 max-w-[60ch] text-base leading-7 text-muted-foreground sm:text-lg">
        {t('updatePasswordSubtitle')}
      </p>

      <Card className="mt-6 max-w-[520px]">
        <CardContent className="p-6">
          <UpdatePasswordForm locale={locale} />
        </CardContent>
      </Card>
    </div>
  );
}

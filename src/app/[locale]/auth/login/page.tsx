import { getTranslations } from 'next-intl/server';

import { GoogleButton } from '@/components/auth/google-button';
import { LoginForm } from '@/components/auth/login-form';
import { Card, CardContent } from '@/components/ui/card';
import { safeNextPath } from '@/lib/auth/schemas';
import { Link } from '@/lib/i18n/navigation';
import { pageMetadata } from '@/lib/i18n/metadata';
import { requireLocale, type LocaleParams } from '@/lib/i18n/server';

export const generateMetadata = pageMetadata('pages.login');

type LoginSearchParams = Promise<{ next?: string | string[]; error?: string | string[] }>;

export default async function LoginPage({
  params,
  searchParams,
}: {
  params: LocaleParams;
  searchParams: LoginSearchParams;
}) {
  const locale = await requireLocale(params);
  const t = await getTranslations('auth');
  const query = await searchParams;
  const next = safeNextPath(
    typeof query.next === 'string' ? query.next : undefined,
    locale,
    `/${locale}`,
  );
  const errorCode = typeof query.error === 'string' ? query.error : null;
  const errorMessage = errorCode
    ? t(errorCode === 'google' ? 'errors.google_failed' : 'errors.generic')
    : null;

  return (
    <div className="mx-auto w-full max-w-[720px] px-4 py-10 sm:px-6 lg:py-16">
      <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
        {t('loginTitle')}
      </h1>
      <p className="mt-3 max-w-[60ch] text-base leading-7 text-muted-foreground sm:text-lg">
        {t('loginSubtitle')}
      </p>

      <Card className="mt-6 max-w-[520px]">
        <CardContent className="p-6">
          {errorMessage ? (
            <p
              role="alert"
              className="mb-4 rounded-md bg-destructive/10 p-3 text-sm font-semibold text-destructive"
            >
              {errorMessage}
            </p>
          ) : null}

          <LoginForm locale={locale} next={next} />

          <div className="my-5 flex items-center gap-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            {t('or')}
            <span className="h-px flex-1 bg-border" />
          </div>

          <GoogleButton locale={locale} next={next} />

          <p className="mt-5 text-center text-sm text-muted-foreground">
            {t('noAccount')}{' '}
            <Link href="/auth/signup" className="font-semibold text-brand-500 hover:underline">
              {t('signupLink')}
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

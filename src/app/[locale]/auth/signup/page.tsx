import { getTranslations } from 'next-intl/server';

import { GoogleButton } from '@/components/auth/google-button';
import { SignupForm } from '@/components/auth/signup-form';
import { Card, CardContent } from '@/components/ui/card';
import { Link } from '@/lib/i18n/navigation';
import { pageMetadata } from '@/lib/i18n/metadata';
import { requireLocale, type LocaleParams } from '@/lib/i18n/server';

export const generateMetadata = pageMetadata('pages.signup');

export default async function SignupPage({ params }: { params: LocaleParams }) {
  const locale = await requireLocale(params);
  const t = await getTranslations('auth');
  const next = `/${locale}/onboarding`;

  return (
    <div className="mx-auto w-full max-w-[720px] px-4 py-10 sm:px-6 lg:py-16">
      <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
        {t('signupTitle')}
      </h1>
      <p className="mt-3 max-w-[60ch] text-base leading-7 text-muted-foreground sm:text-lg">
        {t('signupSubtitle')}
      </p>

      <Card className="mt-6 max-w-[520px]">
        <CardContent className="p-6">
          <SignupForm locale={locale} />

          <div className="my-5 flex items-center gap-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            {t('or')}
            <span className="h-px flex-1 bg-border" />
          </div>

          <GoogleButton locale={locale} next={next} />

          {/* Legal consent: required by the Terms and Privacy pages we now publish. */}
          <p className="mt-5 text-center text-xs leading-5 text-muted-foreground">
            {t.rich('signupConsent', {
              terms: (chunks) => (
                <Link href="/terms" className="font-semibold text-brand-500 hover:underline">
                  {chunks}
                </Link>
              ),
              privacy: (chunks) => (
                <Link href="/privacy" className="font-semibold text-brand-500 hover:underline">
                  {chunks}
                </Link>
              ),
            })}
          </p>

          <p className="mt-5 text-center text-sm text-muted-foreground">
            {t('haveAccount')}{' '}
            <Link href="/auth/login" className="font-semibold text-brand-500 hover:underline">
              {t('loginLink')}
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

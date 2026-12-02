import { getTranslations } from 'next-intl/server';

import { OnboardingWizard } from '@/components/profile/onboarding-wizard';
import { requireUser } from '@/lib/auth/session';
import { pageMetadata } from '@/lib/i18n/metadata';
import { requireLocale, type LocaleParams } from '@/lib/i18n/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const generateMetadata = pageMetadata('pages.onboarding');

export default async function OnboardingPage({ params }: { params: LocaleParams }) {
  const locale = await requireLocale(params);
  const user = await requireUser(locale, `/${locale}/onboarding`);
  const t = await getTranslations('onboarding');
  const tProfile = await getTranslations('profile');

  const supabase = await createSupabaseServerClient();
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('user_id', user.id)
    .single();

  if (!profile) {
    return (
      <div className="mx-auto w-full max-w-[720px] px-4 py-12 sm:px-6">
        <h1 className="text-2xl font-extrabold text-foreground">{tProfile('notFound')}</h1>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[900px] px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
      <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
        {t('step1Title')}
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">{t('step1Hint')}</p>

      <div className="mt-8">
        <OnboardingWizard locale={locale} profile={profile} />
      </div>
    </div>
  );
}

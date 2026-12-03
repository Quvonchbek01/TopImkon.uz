import { getTranslations } from 'next-intl/server';

import { LanguageSwitcher } from '@/components/layout/language-switcher';
import { ProfileForm } from '@/components/profile/profile-form';
import { ThemeToggle } from '@/components/theme/theme-toggle';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { deleteAccountAction } from '@/lib/auth/actions';
import { requireUser } from '@/lib/auth/session';
import { pageMetadata } from '@/lib/i18n/metadata';
import { requireLocale, type LocaleParams } from '@/lib/i18n/server';
import { profileCompleteness } from '@/lib/profile/completeness';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const generateMetadata = pageMetadata('pages.profile');

type ProfileSearchParams = Promise<{ delete?: string | string[]; forbidden?: string | string[] }>;

export default async function ProfilePage({
  params,
  searchParams,
}: {
  params: LocaleParams;
  searchParams: ProfileSearchParams;
}) {
  const locale = await requireLocale(params);
  const user = await requireUser(locale, `/${locale}/profile`);
  const t = await getTranslations('profile');
  const tPage = await getTranslations('pages.profile');
  const query = await searchParams;

  const supabase = await createSupabaseServerClient();
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('user_id', user.id)
    .single();

  if (!profile) {
    return (
      <div className="mx-auto w-full max-w-[720px] px-4 py-12 sm:px-6">
        <h1 className="text-2xl font-extrabold text-foreground">{t('notFound')}</h1>
      </div>
    );
  }

  const completeness = profileCompleteness(profile);
  const deleteFailed = query.delete === 'error';
  const forbidden = query.forbidden === '1';

  return (
    <div className="mx-auto w-full max-w-[900px] px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
      <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
        {tPage('title')}
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">{user.email}</p>

      {forbidden ? (
        <p
          role="status"
          className="mt-4 rounded-md border border-border bg-card px-4 py-3 text-sm font-semibold text-foreground"
        >
          {t('forbidden')}
        </p>
      ) : null}

      <div className="mt-6 rounded-lg border border-border bg-card p-5">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-bold text-foreground">{t('completeness')}</p>
          <p className="tabular-nums text-sm font-bold text-foreground">{completeness}%</p>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-sand-100">
          <div
            className="h-full rounded-full bg-apricot-400"
            style={{ width: `${completeness}%` }}
          />
        </div>
        <p className="mt-2 text-sm text-muted-foreground">{t('completeHint')}</p>
      </div>

      <div className="mt-8">
        <ProfileForm locale={locale} profile={profile} />
      </div>

      <section className="mt-10">
        <h2 className="text-xl font-extrabold tracking-tight text-foreground">
          {t('preferences')}
        </h2>
        <div className="mt-3 flex flex-wrap items-center gap-4 rounded-lg border border-border bg-card p-5">
          <LanguageSwitcher />
          <ThemeToggle />
          <p className="text-sm text-muted-foreground">{t('preferencesHint')}</p>
        </div>
      </section>

      <section className="mt-10 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardContent className="p-5">
            <h2 className="text-lg font-bold text-foreground">{t('export')}</h2>
            <Button asChild variant="outline" className="mt-4">
              <a href="/api/account/export" download>
                {t('export')}
              </a>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <h2 className="text-lg font-bold text-destructive">{t('danger')}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{t('dangerHint')}</p>
            {deleteFailed ? (
              <p
                role="alert"
                className="mt-3 rounded-md bg-destructive/10 p-3 text-sm font-semibold text-destructive"
              >
                {t('deleteError')}
              </p>
            ) : null}
            <form action={deleteAccountAction} className="mt-4 space-y-3">
              <input type="hidden" name="locale" value={locale} />
              <label htmlFor="delete-confirmation" className="block text-sm font-semibold">
                {t('deleteConfirm')}
              </label>
              <Input
                id="delete-confirmation"
                name="confirmation"
                autoComplete="off"
                pattern="DELETE"
                required
              />
              <Button type="submit" variant="destructive">
                {t('deleteButton')}
              </Button>
            </form>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}

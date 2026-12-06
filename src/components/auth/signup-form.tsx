'use client';

import { useTranslations } from 'next-intl';
import { useActionState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { signUpAction, type AuthState } from '@/lib/auth/actions';
import { Link } from '@/lib/i18n/navigation';

const initialState: AuthState = {};

export function SignupForm({ locale }: { locale: string }) {
  const t = useTranslations('auth');
  const [state, action, pending] = useActionState(signUpAction, initialState);
  const error = state.error ? t(`errors.${state.error}`) : null;

  if (state.notice === 'check_email') {
    return (
      <div className="space-y-4">
        <p
          role="status"
          className="rounded-md bg-success-bg p-4 text-sm font-semibold text-success"
        >
          {t('checkEmail')}
        </p>
        <Link href="/auth/login" className="text-sm font-semibold text-brand-500 hover:underline">
          {t('backToLogin')}
        </Link>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="locale" value={locale} />

      <div>
        <label htmlFor="signup-name" className="mb-1.5 block text-sm font-semibold text-foreground">
          {t('name')}
        </label>
        <Input id="signup-name" name="full_name" autoComplete="name" required maxLength={120} />
      </div>

      <div>
        <label
          htmlFor="signup-email"
          className="mb-1.5 block text-sm font-semibold text-foreground"
        >
          {t('email')}
        </label>
        <Input
          id="signup-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          aria-invalid={Boolean(error)}
        />
      </div>

      <div>
        <label
          htmlFor="signup-password"
          className="mb-1.5 block text-sm font-semibold text-foreground"
        >
          {t('password')}
        </label>
        <Input
          id="signup-password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          aria-invalid={Boolean(error)}
        />
        <p className="mt-1 text-xs text-muted-foreground">{t('passwordHint')}</p>
      </div>

      {error ? (
        <p
          role="alert"
          className="rounded-md bg-destructive/10 p-3 text-sm font-semibold text-destructive"
        >
          {error}
        </p>
      ) : null}

      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {t('signupButton')}
      </Button>
    </form>
  );
}

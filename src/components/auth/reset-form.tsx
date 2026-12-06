'use client';

import { useTranslations } from 'next-intl';
import { useActionState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { resetPasswordAction, type AuthState } from '@/lib/auth/actions';
import { Link } from '@/lib/i18n/navigation';

const initialState: AuthState = {};

export function ResetForm({ locale }: { locale: string }) {
  const t = useTranslations('auth');
  const [state, action, pending] = useActionState(resetPasswordAction, initialState);
  const error = state.error ? t(`errors.${state.error}`) : null;

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="locale" value={locale} />

      <div>
        <label htmlFor="reset-email" className="mb-1.5 block text-sm font-semibold text-foreground">
          {t('email')}
        </label>
        <Input
          id="reset-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          aria-invalid={Boolean(error)}
        />
      </div>

      {error ? (
        <p
          role="alert"
          className="rounded-md bg-destructive/10 p-3 text-sm font-semibold text-destructive"
        >
          {error}
        </p>
      ) : null}

      {state.notice === 'reset_sent' ? (
        <p
          role="status"
          className="rounded-md bg-success-bg p-3 text-sm font-semibold text-success"
        >
          {t('resetSent')}
        </p>
      ) : null}

      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {t('resetButton')}
      </Button>

      <Link
        href="/auth/login"
        className="block text-center text-sm font-semibold text-brand-500 hover:underline"
      >
        {t('backToLogin')}
      </Link>
    </form>
  );
}

'use client';

import { useTranslations } from 'next-intl';
import { useActionState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { signInAction, type AuthState } from '@/lib/auth/actions';
import { Link } from '@/lib/i18n/navigation';

const initialState: AuthState = {};

export function LoginForm({ locale, next }: { locale: string; next: string }) {
  const t = useTranslations('auth');
  const [state, action, pending] = useActionState(signInAction, initialState);
  const error = state.error ? t(`errors.${state.error}`) : null;

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="next" value={next} />

      <div>
        <label htmlFor="login-email" className="mb-1.5 block text-sm font-semibold text-foreground">
          {t('email')}
        </label>
        <Input
          id="login-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          aria-invalid={Boolean(error)}
        />
      </div>

      <div>
        <div className="mb-1.5 flex items-baseline justify-between gap-3">
          <label htmlFor="login-password" className="block text-sm font-semibold text-foreground">
            {t('password')}
          </label>
          <Link href="/auth/reset" className="text-xs font-semibold text-brand-500 hover:underline">
            {t('forgotPassword')}
          </Link>
        </div>
        <Input
          id="login-password"
          name="password"
          type="password"
          autoComplete="current-password"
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

      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {t('loginButton')}
      </Button>
    </form>
  );
}

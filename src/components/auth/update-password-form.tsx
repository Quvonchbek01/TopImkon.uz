'use client';

import { useTranslations } from 'next-intl';
import { useActionState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { updatePasswordAction, type AuthState } from '@/lib/auth/actions';

const initialState: AuthState = {};

export function UpdatePasswordForm({ locale }: { locale: string }) {
  const t = useTranslations('auth');
  const [state, action, pending] = useActionState(updatePasswordAction, initialState);
  const error = state.error ? t(`errors.${state.error}`) : null;

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="locale" value={locale} />

      <div>
        <label
          htmlFor="new-password"
          className="mb-1.5 block text-sm font-semibold text-foreground"
        >
          {t('newPassword')}
        </label>
        <Input
          id="new-password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          maxLength={72}
          required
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
        {t('updatePasswordButton')}
      </Button>
    </form>
  );
}

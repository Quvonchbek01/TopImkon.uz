'use client';

import { CheckCircle2, Send } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Link } from '@/lib/i18n/navigation';
import { suggestOpportunityAction } from '@/lib/user-content/actions';
import { initialSubmitState, type SubmitState } from '@/lib/user-content/types';
import { NOTE_MAX } from '@/lib/validation/user-content';

/**
 * "Suggest an opportunity" form (PROJECT_SPEC.md section 10, Stage 8). Login is
 * required, the server validates with Zod, and the database daily limit is
 * shown as a friendly message instead of an error.
 */

export function SuggestForm({ signedIn, nextPath }: { signedIn: boolean; nextPath: string }) {
  const t = useTranslations('userContent.suggest');
  const tCommon = useTranslations('userContent');
  const [state, setState] = useState<SubmitState>(initialSubmitState);
  const [pending, startTransition] = useTransition();

  function submit(formData: FormData) {
    startTransition(async () => {
      setState(await suggestOpportunityAction(formData));
    });
  }

  if (!signedIn) {
    return (
      <div className="rounded-lg border border-border bg-card p-5">
        <p className="text-sm leading-6 text-muted-foreground">{t('loginHint')}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button asChild>
            <Link href={`/auth/login?next=${encodeURIComponent(nextPath)}`}>
              {tCommon('login')}
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/auth/signup">{tCommon('signup')}</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (state.status === 'success') {
    return (
      <div role="status" className="rounded-lg border border-border bg-card p-5">
        <p className="flex items-center gap-2 text-base font-bold text-teal-700">
          <CheckCircle2 aria-hidden="true" className="size-5" strokeWidth={1.75} />
          {t('successTitle')}
        </p>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">{t('successBody')}</p>
        <Button variant="outline" className="mt-4" onClick={() => setState(initialSubmitState)}>
          {t('again')}
        </Button>
      </div>
    );
  }

  return (
    <form action={submit} className="space-y-4 rounded-lg border border-border bg-card p-5">
      <div>
        <label htmlFor="suggest-url" className="mb-1.5 block text-sm font-semibold text-foreground">
          {t('urlLabel')} <span className="text-destructive">*</span>
        </label>
        <Input
          id="suggest-url"
          name="url"
          type="url"
          inputMode="url"
          required
          placeholder="https://"
          autoComplete="url"
          aria-describedby="suggest-url-help"
        />
        <p id="suggest-url-help" className="mt-1.5 text-xs text-muted-foreground">
          {t('urlHelp')}
        </p>
      </div>

      <div>
        <label
          htmlFor="suggest-note"
          className="mb-1.5 block text-sm font-semibold text-foreground"
        >
          {t('noteLabel')}
        </label>
        <textarea
          id="suggest-note"
          name="note"
          rows={4}
          maxLength={NOTE_MAX}
          placeholder={t('notePlaceholder')}
          aria-describedby="suggest-note-help"
          className="w-full rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground shadow-sm outline-none focus-visible:ring-3 focus-visible:ring-ring"
        />
        <p id="suggest-note-help" className="mt-1.5 text-xs text-muted-foreground">
          {t('noteHelp', { max: NOTE_MAX })}
        </p>
      </div>

      {state.status === 'error' && state.error ? (
        <p
          role="alert"
          className="rounded-md bg-destructive/10 p-3 text-sm font-semibold text-destructive"
        >
          {state.error === 'auth' ? tCommon('errors.auth') : tCommon(`errors.${state.error}`)}
        </p>
      ) : null}

      <Button type="submit" disabled={pending}>
        <Send aria-hidden="true" className="size-4" strokeWidth={1.75} />
        {pending ? tCommon('sending') : t('submit')}
      </Button>
    </form>
  );
}

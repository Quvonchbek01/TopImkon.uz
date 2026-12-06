'use client';

import { MessageSquareWarning, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useId, useRef, useState, useTransition } from 'react';

import { Button } from '@/components/ui/button';
import { Link } from '@/lib/i18n/navigation';
import { reportOpportunityAction } from '@/lib/user-content/actions';
import { initialSubmitState, type SubmitState } from '@/lib/user-content/types';
import { REPORT_REASONS, type ReportReason } from '@/lib/validation/user-content';
import { cn } from '@/lib/utils';

/**
 * "Report this listing" (PROJECT_SPEC.md section 10, Stage 8). A small modal
 * dialog: three reasons, an optional note, and a friendly message when the
 * database daily limit is reached. Guests get a login link instead.
 */

type ReportButtonProps = {
  opportunityId: string;
  signedIn: boolean;
  /** Return here after logging in. */
  nextPath: string;
  /** The listing slug, so the page can be refreshed after a report. */
  slug: string;
};

export function ReportButton({ opportunityId, signedIn, nextPath, slug }: ReportButtonProps) {
  const t = useTranslations('userContent.report');
  const tCommon = useTranslations('userContent');
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<ReportReason>('expired');
  const [state, setState] = useState<SubmitState>(initialSubmitState);
  const [pending, startTransition] = useTransition();
  const titleId = useId();
  const formRef = useRef<HTMLFormElement>(null);

  function close() {
    setOpen(false);
    if (state.status === 'success') setState(initialSubmitState);
  }

  function submit(formData: FormData) {
    startTransition(async () => {
      const result = await reportOpportunityAction(formData);
      setState(result);
    });
  }

  if (!signedIn) {
    return (
      <p className="text-xs text-muted-foreground">
        {t('loginHint')}{' '}
        <Link
          href={`/auth/login?next=${encodeURIComponent(nextPath)}`}
          className="font-semibold text-brand-500 underline underline-offset-4"
        >
          {tCommon('login')}
        </Link>
      </p>
    );
  }

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => setOpen(true)}
        className="text-muted-foreground hover:text-berry-600"
      >
        <MessageSquareWarning aria-hidden="true" className="size-4" strokeWidth={1.75} />
        {t('trigger')}
      </Button>

      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-ink-900/40 p-0 sm:items-center sm:p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) close();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-sheet bg-card p-5 sm:rounded-lg"
            onKeyDown={(event) => {
              if (event.key === 'Escape') close();
            }}
          >
            <div className="flex items-start justify-between gap-3">
              <h2 id={titleId} className="text-lg font-bold text-foreground">
                {t('title')}
              </h2>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={close}
                aria-label={tCommon('close')}
              >
                <X aria-hidden="true" className="size-5" strokeWidth={1.75} />
              </Button>
            </div>

            {state.status === 'success' ? (
              <div className="mt-4">
                <p
                  role="status"
                  className="rounded-md bg-teal-100 p-3 text-sm font-semibold text-teal-700"
                >
                  {t('success')}
                </p>
                <Button type="button" className="mt-4 w-full" onClick={close}>
                  {tCommon('close')}
                </Button>
              </div>
            ) : (
              <form
                ref={formRef}
                action={submit}
                className="mt-4 space-y-4"
                onSubmit={() => setState(initialSubmitState)}
              >
                <input type="hidden" name="opportunityId" value={opportunityId} />
                <input type="hidden" name="slug" value={slug} />
                <input type="hidden" name="reason" value={reason} />

                <fieldset>
                  <legend className="mb-2 text-sm font-semibold text-foreground">
                    {t('reasonLabel')}
                  </legend>
                  <div className="flex flex-col gap-2">
                    {REPORT_REASONS.map((item) => (
                      <label
                        key={item}
                        className={cn(
                          'flex min-h-11 cursor-pointer items-center gap-3 rounded-md border px-3 py-2 text-sm',
                          reason === item
                            ? 'border-brand-500 bg-tag-blue-bg font-semibold text-tag-blue-fg'
                            : 'border-border bg-card text-foreground',
                        )}
                      >
                        <input
                          type="radio"
                          name="reasonChoice"
                          value={item}
                          checked={reason === item}
                          onChange={() => setReason(item)}
                          className="size-4 accent-brand-500"
                        />
                        {t(`reasons.${item}`)}
                      </label>
                    ))}
                  </div>
                </fieldset>

                <div>
                  <label
                    htmlFor={`${titleId}-details`}
                    className="mb-1.5 block text-sm font-semibold text-foreground"
                  >
                    {t('detailsLabel')}
                  </label>
                  <textarea
                    id={`${titleId}-details`}
                    name="details"
                    rows={3}
                    maxLength={2000}
                    placeholder={t('detailsPlaceholder')}
                    className="w-full rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground shadow-sm outline-none focus-visible:ring-3 focus-visible:ring-ring"
                  />
                </div>

                {state.status === 'error' && state.error ? (
                  <p
                    role="alert"
                    className="rounded-md bg-destructive/10 p-3 text-sm font-semibold text-destructive"
                  >
                    {state.error === 'auth'
                      ? tCommon('errors.auth')
                      : tCommon(`errors.${state.error}`)}
                  </p>
                ) : null}

                <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <Button type="button" variant="ghost" onClick={close}>
                    {tCommon('cancel')}
                  </Button>
                  <Button type="submit" disabled={pending}>
                    {pending ? tCommon('sending') : t('submit')}
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      ) : null}
    </>
  );
}

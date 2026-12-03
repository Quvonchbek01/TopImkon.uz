'use client';

import { Check, Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { createContext, useContext, useActionState, type ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import { adminSubmitAction } from '@/lib/admin/form-actions';
import { Link } from '@/lib/i18n/navigation';
import { initialSaveState, type SaveState } from '@/lib/admin/types';

/**
 * Submit plumbing shared by the admin forms. React's `useActionState` must sit
 * in the same component as the `<form>` that uses it, so `AdminForm` owns it
 * and the child fields only post data; the context carries the pending flag
 * and the last result to `AdminSaveBar`.
 */

export type FormAction = (formData: FormData) => Promise<unknown>;

type AdminFormContextValue = {
  pending: boolean;
  state: SaveState;
  action: (formData: FormData) => void;
};

const AdminFormContext = createContext<AdminFormContextValue | null>(null);

export function AdminForm({
  locale,
  action,
  children,
  className,
}: {
  locale: string;
  action: FormAction;
  children: ReactNode;
  className?: string;
}) {
  const [state, formAction, pending] = useActionState<SaveState, FormData>(
    adminSubmitAction.bind(null, action),
    initialSaveState,
  );

  return (
    <AdminFormContext.Provider value={{ pending, state, action: formAction }}>
      <form className={className} action={formAction}>
        <input type="hidden" name="locale" value={locale} />
        {children}
      </form>
    </AdminFormContext.Provider>
  );
}

export function useAdminFormState(): AdminFormContextValue {
  const value = useContext(AdminFormContext);
  if (!value) throw new Error('Admin form controls must be rendered inside <AdminForm>.');
  return value;
}

/**
 * Save / cancel row with the result of the last submit. After a successful
 * save `previewPath` (if given) links to the public page of the listing.
 */
export function AdminSaveBar({
  saveLabel,
  savingLabel,
  savedLabel,
  previewLabel,
  previewPath,
  errorLabel,
}: {
  saveLabel: string;
  savingLabel: string;
  savedLabel: string;
  previewLabel: string;
  previewPath?: string;
  errorLabel: (error: string, path?: string) => string;
}) {
  const t = useTranslations('admin.listingForm');
  const { pending, state } = useAdminFormState();

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? (
            <Loader2 aria-hidden="true" className="size-4 animate-spin" strokeWidth={1.75} />
          ) : state.status === 'saved' ? (
            <Check aria-hidden="true" className="size-4" strokeWidth={2} />
          ) : null}
          {pending ? savingLabel : state.status === 'saved' ? savedLabel : saveLabel}
        </Button>
        <Button asChild variant="ghost">
          <Link href="/admin/listings">{t('cancel')}</Link>
        </Button>
      </div>

      {state.status === 'error' ? (
        <p
          role="alert"
          className="rounded-md bg-destructive/10 p-3 text-sm font-semibold text-destructive"
        >
          {errorLabel(state.error ?? 'save', state.path)}
        </p>
      ) : null}

      {state.status === 'saved' && previewPath ? (
        <p className="flex flex-wrap items-center gap-2 text-sm text-teal-700">
          {t('savedHint')}
          <a href={previewPath} className="font-semibold underline underline-offset-4">
            {previewLabel}
          </a>
        </p>
      ) : null}
    </div>
  );
}

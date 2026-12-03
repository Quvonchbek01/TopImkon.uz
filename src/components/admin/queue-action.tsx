'use client';

import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import { Button, type ButtonProps } from '@/components/ui/button';
import type { AdminActionResult } from '@/lib/admin/types';

/**
 * One button that runs a guarded queue action (report outcome, suggestion
 * reject/convert) and shows a short status. The server re-checks the role on
 * every call; the page refreshes with the new queue state after success.
 */
export function QueueAction<P>({
  id,
  action,
  payload,
  label,
  pendingLabel,
  variant = 'primary',
  confirmText,
}: {
  id: string;
  action: (id: string, payload: P) => Promise<AdminActionResult>;
  payload: P;
  label: string;
  pendingLabel: string;
  variant?: ButtonProps['variant'];
  /** Confirm text; when set the browser asks before running (destructive). */
  confirmText?: string;
}) {
  const t = useTranslations('admin.common');
  const [pending, startTransition] = useTransition();
  const [state, setState] = useState<'idle' | 'failed' | 'done'>('idle');

  function run() {
    if (confirmText && !window.confirm(confirmText)) return;
    setState('idle');
    startTransition(async () => {
      const result = await action(id, payload);
      if (!result.ok) {
        setState('failed');
        return;
      }
      setState('done');
      // A fresh read keeps the queue honest after the server changed it.
      window.location.reload();
    });
  }

  return (
    <span className="inline-flex items-center gap-2">
      <Button type="button" size="sm" variant={variant} onClick={run} disabled={pending}>
        {pending ? pendingLabel : label}
      </Button>
      {state === 'failed' ? (
        <span role="alert" className="text-xs font-semibold text-destructive">
          {t('failed')}
        </span>
      ) : null}
    </span>
  );
}

'use client';

import { useTranslations } from 'next-intl';
import { useTransition } from 'react';

import { Button } from '@/components/ui/button';
import { setListingStatusAction } from '@/lib/admin/listing-actions';

/**
 * One-click publish / unpublish / archive from the listings table. The click
 * runs the guarded server action; the page refreshes with the new status.
 */
export function StatusForm({ id, status }: { id: string; status: string }) {
  const t = useTranslations('admin.listings.quick');
  const [pending, startTransition] = useTransition();

  function run(next: 'draft' | 'published' | 'archive') {
    startTransition(async () => {
      await setListingStatusAction(id, next === 'archive' ? 'archived' : next);
    });
  }

  const archive = status === 'archived';

  return (
    <div className="flex flex-wrap gap-1">
      {status !== 'published' && !archive ? (
        <Button type="button" size="sm" onClick={() => run('published')} disabled={pending}>
          {t('publish')}
        </Button>
      ) : null}
      {status === 'published' ? (
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => run('draft')}
          disabled={pending}
        >
          {t('unpublish')}
        </Button>
      ) : null}
      {!archive ? (
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => run('archive')}
          disabled={pending}
        >
          {t('archive')}
        </Button>
      ) : (
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => run('draft')}
          disabled={pending}
        >
          {t('restoreDraft')}
        </Button>
      )}
    </div>
  );
}

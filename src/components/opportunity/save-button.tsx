'use client';

import { Bookmark, BookmarkCheck } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import { Button } from '@/components/ui/button';
import { Link, usePathname } from '@/lib/i18n/navigation';
import { setSavedAction } from '@/lib/saved/actions';
import { useSavedIds } from '@/lib/saved/use-saved-ids';
import { cn } from '@/lib/utils';

/**
 * Save / unsave a listing (PROJECT_SPEC.md section 10, Stage 8). The icon flips
 * at once (optimistic UI), a failure rolls it back, and a guest click turns the
 * button into a login link that returns to the same page. Two shapes: a small
 * icon for cards and a full button for the detail page.
 *
 * The saved set is shared by every card on the page (`useSavedIds`), so going
 * back from a detail page or /saved shows the change without a reload.
 */

type SaveButtonProps = {
  opportunityId: string;
  /** The server's answer for this listing; `null` for a guest. */
  initialSaved: boolean | null;
  variant?: 'icon' | 'full';
  className?: string;
  /** Cards are wrapped in a link; the button must not follow it. */
  insideLink?: boolean;
};

export function SaveButton({
  opportunityId,
  initialSaved,
  variant = 'full',
  className,
  insideLink = false,
}: SaveButtonProps) {
  const t = useTranslations('saved');
  const locale = useLocale();
  const pathname = usePathname();
  const { saved: savedIds, mark } = useSavedIds();
  const [needsLogin, setNeedsLogin] = useState(false);
  const [override, setOverride] = useState<boolean | null>(null);
  const [pending, startTransition] = useTransition();

  const signedIn = initialSaved !== null;
  const saved = override ?? savedIds.has(opportunityId) ?? false;

  const nextPath = `/${locale}${pathname}`;

  function toggle(event?: React.MouseEvent) {
    if (insideLink) {
      event?.preventDefault();
      event?.stopPropagation();
    }

    if (!signedIn) {
      setNeedsLogin(true);
      return;
    }

    setNeedsLogin(false);
    const next = !saved;
    setOverride(next);
    mark(opportunityId, next);

    startTransition(async () => {
      const result = await setSavedAction(opportunityId, next);
      if (result.ok) return;

      setOverride(!next);
      mark(opportunityId, !next);
      if (result.error === 'auth') setNeedsLogin(true);
    });
  }

  if (needsLogin) {
    return (
      <Link
        href={`/auth/login?next=${encodeURIComponent(nextPath)}`}
        onClick={(event) => event.stopPropagation()}
        className="text-sm font-semibold text-brand-500 underline underline-offset-4"
      >
        {t('loginToSave')}
      </Link>
    );
  }

  const label = saved ? t('savedLabel') : t('saveLabel');
  const icon = saved ? (
    <BookmarkCheck aria-hidden="true" className="size-5" strokeWidth={1.75} />
  ) : (
    <Bookmark aria-hidden="true" className="size-5" strokeWidth={1.75} />
  );

  if (variant === 'icon') {
    return (
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={toggle}
        aria-pressed={saved}
        aria-label={label}
        title={label}
        disabled={pending}
        className={cn(
          'size-9 shrink-0 text-muted-foreground hover:text-brand-500',
          saved && 'text-brand-500',
          className,
        )}
      >
        {icon}
      </Button>
    );
  }

  return (
    <Button
      type="button"
      variant={saved ? 'secondary' : 'outline'}
      onClick={toggle}
      aria-pressed={saved}
      disabled={pending}
      className={className}
    >
      {icon}
      {label}
    </Button>
  );
}

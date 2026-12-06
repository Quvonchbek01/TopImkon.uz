'use client';

import { Bookmark, BookmarkCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useSyncExternalStore, useState, useTransition } from 'react';

import { Button } from '@/components/ui/button';
import { usePathname, useRouter } from '@/lib/i18n/navigation';
import { setSavedAction } from '@/lib/saved/actions';
import { useSavedIds } from '@/lib/saved/use-saved-ids';
import { cn } from '@/lib/utils';

/**
 * Save / unsave button for one Explore card.
 * Eligibility badge is intentionally omitted in MVP — it arrives with the
 * "For You" feed in the PLUS release (PROJECT_SPEC.md §13).
 */

const noop = () => () => {};
const yes = () => true;
const no = () => false;

/** True after hydration, without calling setState inside an effect. */
function useIsClient() {
  return useSyncExternalStore(noop, yes, no);
}

export function ExploreCardControls({ hit }: { hit: { id: string } }) {
  const t = useTranslations();
  const pathname = usePathname();
  const router = useRouter();
  const { saved: savedIds, mark } = useSavedIds();
  const [needsLogin, setNeedsLogin] = useState(false);
  const [override, setOverride] = useState<boolean | null>(null);
  const [pending, startTransition] = useTransition();
  const isClient = useIsClient();

  // The optimistic value is only shown until the shared store catches up.
  const stored = savedIds.has(hit.id);
  const saved = isClient && (override !== null && override !== stored ? override : stored);

  function toggle(event: React.MouseEvent) {
    // Cards are wrapped in a link; the button must not follow it.
    event.preventDefault();
    event.stopPropagation();

    if (needsLogin) {
      router.push(`/auth/login?next=${encodeURIComponent(pathname)}`);
      return;
    }

    const next = !saved;
    setOverride(next);
    mark(hit.id, next);

    startTransition(async () => {
      const result = await setSavedAction(hit.id, next);
      if (result.ok) return;
      setOverride(!next);
      mark(hit.id, !next);
      if (result.error === 'auth') setNeedsLogin(true);
    });
  }

  return (
    <>
      {needsLogin ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={toggle}
          className="text-xs font-semibold text-brand-500 underline underline-offset-2"
        >
          {t('saved.loginToSave')}
        </Button>
      ) : (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={toggle}
          aria-pressed={saved}
          aria-label={saved ? t('saved.savedLabel') : t('saved.saveLabel')}
          title={saved ? t('saved.savedLabel') : t('saved.saveLabel')}
          disabled={pending}
          className={cn(
            'size-9 shrink-0 text-muted-foreground hover:text-brand-500',
            saved && 'text-brand-500',
          )}
        >
          {saved ? (
            <BookmarkCheck aria-hidden="true" className="size-5" strokeWidth={1.75} />
          ) : (
            <Bookmark aria-hidden="true" className="size-5" strokeWidth={1.75} />
          )}
        </Button>
      )}
    </>
  );
}

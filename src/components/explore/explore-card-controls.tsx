'use client';

import { Bookmark, BookmarkCheck } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useSyncExternalStore, useState, useTransition } from 'react';

import { Button } from '@/components/ui/button';
import { usePathname, useRouter } from '@/lib/i18n/navigation';
import { setSavedAction } from '@/lib/saved/actions';
import { useSavedIds } from '@/lib/saved/use-saved-ids';
import { checkEligibility, type OverallStatus } from '@/lib/eligibility/check-eligibility';
import { todayInTimeZone } from '@/lib/date';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import type { SearchHit } from '@/lib/search/types';
import { cn } from '@/lib/utils';

/**
 * Save / unsave (Stage 8) plus the eligibility badge (Stage 7) for one Explore
 * card. The listing data, the profile and the saved ids come from the browser
 * store, so the card itself stays server-rendered. Home uses a lighter card, so
 * this code is only fetched on Explore.
 */

const noop = () => () => {};
const yes = () => true;
const no = () => false;
const emptyProfile = { loaded: false, profile: null } as const;

/** True after hydration, without calling setState inside an effect. */
function useIsClient() {
  return useSyncExternalStore(noop, yes, no);
}

type ProfileRow = {
  education_level: string | null;
  citizenship: string;
  fields_of_study: string[];
  gpa: number | null;
  gpa_scale: number | null;
  date_of_birth: string | null;
  language_certificates: unknown;
};

type ProfileSnapshot = { loaded: boolean; profile: ProfileRow | null };

let profileSnapshot: ProfileSnapshot = { loaded: false, profile: null };
let profileStarted = false;
const profileListeners = new Set<() => void>();

function publishProfile(next: ProfileSnapshot) {
  profileSnapshot = next;
  for (const listener of profileListeners) listener();
}

async function loadProfile() {
  const supabase = createSupabaseBrowserClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session?.user) {
    publishProfile({ loaded: true, profile: null });
    return;
  }

  const { data } = await supabase
    .from('profiles')
    .select(
      'education_level, citizenship, fields_of_study, gpa, gpa_scale, date_of_birth, language_certificates',
    )
    .eq('user_id', session.user.id)
    .maybeSingle();

  publishProfile({ loaded: true, profile: data ?? null });
}

function subscribeProfile(listener: () => void) {
  profileListeners.add(listener);
  if (!profileStarted) {
    profileStarted = true;
    void loadProfile();
  }
  return () => {
    profileListeners.delete(listener);
  };
}

function useEligibility(hit: SearchHit): OverallStatus | null {
  const snapshot = useSyncExternalStore(
    subscribeProfile,
    () => profileSnapshot,
    () => emptyProfile,
  );
  if (!snapshot.loaded || !snapshot.profile) return null;
  return checkEligibility({ profile: snapshot.profile, opportunity: hit, today: todayInTimeZone() })
    .status;
}

export function ExploreCardControls({ hit }: { hit: SearchHit }) {
  const t = useTranslations();
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const { saved: savedIds, mark } = useSavedIds();
  const [needsLogin, setNeedsLogin] = useState(false);
  const [override, setOverride] = useState<boolean | null>(null);
  const [pending, startTransition] = useTransition();
  const isClient = useIsClient();
  const eligibility = useEligibility(hit);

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

  void locale;

  const statusLabel =
    eligibility === 'eligible'
      ? t('eligibility.badge.eligible')
      : eligibility === 'likely'
        ? t('eligibility.badge.likely')
        : eligibility === 'not_eligible'
          ? t('eligibility.badge.not_eligible')
          : null;

  return (
    <>
      {needsLogin ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={toggle}
          className="text-xs font-semibold text-teal-700 underline underline-offset-2"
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
            'size-9 shrink-0 text-muted-foreground hover:text-teal-700',
            saved && 'text-teal-700',
          )}
        >
          {saved ? (
            <BookmarkCheck aria-hidden="true" className="size-5" strokeWidth={1.75} />
          ) : (
            <Bookmark aria-hidden="true" className="size-5" strokeWidth={1.75} />
          )}
        </Button>
      )}

      {statusLabel ? (
        <span
          className={cn(
            'ml-1 inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold',
            eligibility === 'eligible'
              ? 'bg-tag-teal-bg text-tag-teal-fg'
              : eligibility === 'likely'
                ? 'bg-tag-sunflower-bg text-tag-sunflower-fg'
                : 'bg-tag-berry-bg text-tag-berry-fg',
          )}
        >
          {statusLabel}
        </span>
      ) : null}
    </>
  );
}

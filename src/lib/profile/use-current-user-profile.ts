'use client';

import { useEffect, useState } from 'react';

import type { Tables } from '@/lib/database.types';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

/**
 * The current user's profile for the eligibility badge on cards and the detail
 * page. Guests get `null`. The session is checked once on mount; the profile
 * row is fetched through RLS (a user only ever sees their own row).
 */
export function useCurrentUserProfile(): Tables<'profiles'> | null | undefined {
  const [profile, setProfile] = useState<Tables<'profiles'> | null | undefined>(undefined);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();

    let cancelled = false;
    void (async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (cancelled) return;
      if (!session?.user) {
        setProfile(null);
        return;
      }

      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', session.user.id)
        .maybeSingle();

      if (cancelled) return;
      if (error) {
        // RLS or network issue: treat as no profile rather than crashing cards.
        setProfile(null);
        return;
      }
      setProfile((data as Tables<'profiles'> | null) ?? null);
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  return profile;
}

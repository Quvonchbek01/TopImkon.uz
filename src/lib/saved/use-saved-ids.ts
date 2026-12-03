'use client';

import { useSyncExternalStore } from 'react';

import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

/**
 * The current user's saved listing ids. A module-level store reads them through
 * RLS from the browser (only the owner's rows are visible) and every card
 * subscribes with `useSyncExternalStore`, so saving one card updates the
 * others too on Explore and on /saved.
 */

export type SavedSnapshot = { saved: Set<string>; loaded: boolean };

export type SavedState = SavedSnapshot & {
  mark: (id: string, value: boolean) => void;
};

let snapshot: SavedSnapshot = { saved: new Set(), loaded: false };
let loadStarted = false;
const listeners = new Set<() => void>();

function publish(next: SavedSnapshot) {
  snapshot = next;
  for (const listener of listeners) listener();
}

async function load() {
  const supabase = createSupabaseBrowserClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session?.user) {
    publish({ saved: new Set(), loaded: true });
    return;
  }

  const { data } = await supabase
    .from('saved_opportunities')
    .select('opportunity_id')
    .eq('user_id', session.user.id);

  publish({ saved: new Set((data ?? []).map((row) => row.opportunity_id)), loaded: true });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!loadStarted) {
    loadStarted = true;
    void load();
  }

  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): SavedSnapshot {
  return snapshot;
}

/** Called by a SaveButton once the server confirms the new state. */
export function markSaved(id: string, value: boolean) {
  const saved = new Set(snapshot.saved);
  if (value) saved.add(id);
  else saved.delete(id);
  publish({ saved, loaded: true });
}

// The server render always starts empty; the client fills it in after mount.
const emptySnapshot: SavedSnapshot = { saved: new Set(), loaded: false };

export function useSavedIds(): SavedState {
  const current = useSyncExternalStore(subscribe, getSnapshot, () => emptySnapshot);

  return {
    saved: current.saved,
    loaded: current.loaded,
    mark: markSaved,
  };
}

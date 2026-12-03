'use client';

import { useEffect } from 'react';

import { recordOpportunityView } from '@/lib/opportunity/actions';

/**
 * Fires the approximate view counter once per browser session per listing.
 * The server RPC is atomic and idempotent per call; the sessionStorage guard
 * keeps refreshes from double-counting.
 */
export function ViewTracker({ id }: { id: string }) {
  useEffect(() => {
    const key = `topimkon:viewed:${id}`;
    try {
      if (window.sessionStorage.getItem(key)) return;
      window.sessionStorage.setItem(key, '1');
    } catch {
      // Private mode or storage disabled: count this view once for the mount.
    }

    void recordOpportunityView(id);
  }, [id]);

  return null;
}

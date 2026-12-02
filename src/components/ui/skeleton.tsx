import type { ComponentProps } from 'react';

import { cn } from '@/lib/utils';

/**
 * Shimmering sand block used while data loads (DESIGN.md v2 section 6.11).
 * The animation is switched off for users who prefer reduced motion (see
 * `globals.css`).
 */
export function Skeleton({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      aria-hidden="true"
      className={cn('animate-pulse rounded-md bg-muted', className)}
      {...props}
    />
  );
}

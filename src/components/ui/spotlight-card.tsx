'use client';

import { useRef, type PointerEvent, type ReactNode } from 'react';

import { cn } from '@/lib/utils';

/**
 * A card whose surface catches a soft light under the pointer
 * (animationdsgn.md 11.6, "spotlight cards"). The light is painted as a
 * background image by the `.spotlight` class in globals.css, so it never sits
 * above the text and never changes contrast. Fine pointers only.
 */
export function SpotlightCard({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement | null>(null);

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const node = ref.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    node.style.setProperty('--mx', `${event.clientX - rect.left}px`);
    node.style.setProperty('--my', `${event.clientY - rect.top}px`);
  }

  return (
    <div ref={ref} onPointerMove={onPointerMove} className={cn('spotlight', className)}>
      {children}
    </div>
  );
}

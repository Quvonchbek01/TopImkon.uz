'use client';

import { Search } from 'lucide-react';
import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

type TypewriterSearchFormProps = {
  id: string;
  /** GET destination, for example `/uz/explore`. */
  action: string;
  /**
   * Placeholder texts to rotate, already resolved with next-intl by the server
   * page. The first one is rendered on the server, so hydration never differs.
   */
  placeholders: string[];
  /** Accessible label for the submit button. */
  submitLabel: string;
  /** Rotate every this many milliseconds. */
  intervalMs?: number;
  className?: string;
};

/**
 * Hero / Explore search bar with a rotating placeholder (animationdsgn.md 8.4).
 * The text cycles through the given placeholders; rotation is skipped when the
 * user prefers reduced motion, so the first placeholder simply stays.
 */
export function TypewriterSearchForm({
  id,
  action,
  placeholders,
  submitLabel,
  intervalMs = 3500,
  className,
}: TypewriterSearchFormProps) {
  const texts = placeholders.length > 0 ? placeholders : [''];
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (texts.length <= 1) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = setInterval(() => setIndex((prev) => (prev + 1) % texts.length), intervalMs);
    return () => clearInterval(timer);
  }, [texts.length, intervalMs]);

  const placeholder = texts[index] ?? texts[0];

  return (
    <form
      action={action}
      method="get"
      role="search"
      className={cn('flex w-full items-center gap-2', className)}
    >
      <div className="relative min-w-0 flex-1">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
          strokeWidth={1.75}
        />
        <Input
          id={id}
          name="q"
          type="search"
          autoComplete="off"
          enterKeyHint="search"
          placeholder={placeholder}
          aria-label={texts[0]}
          className="rounded-full pl-10"
        />
      </div>
      <Button type="submit" size="icon" aria-label={submitLabel} className="size-12 shrink-0">
        <Search aria-hidden="true" className="size-5" strokeWidth={1.75} />
      </Button>
    </form>
  );
}

'use client';

import { Search } from 'lucide-react';
import { useEffect, useSyncExternalStore, useState, type ChangeEvent } from 'react';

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
  className?: string;
};

/** Timing of the typewriter cycle, in milliseconds. */
const TYPE_MS = 45;
const ERASE_MS = 24;
const HOLD_MS = 1300;

/** Separator used to turn the prompts into a stable effect dependency. */
const SEP = '\u0000';

const REDUCED_QUERY = '(prefers-reduced-motion: reduce)';

function subscribeReduced(callback: () => void) {
  const query = window.matchMedia(REDUCED_QUERY);
  query.addEventListener('change', callback);
  return () => query.removeEventListener('change', callback);
}

function getReducedSnapshot() {
  return window.matchMedia(REDUCED_QUERY).matches;
}

type Phase = 'hold' | 'erase' | 'type';

/**
 * Hero / Explore search bar with a typewriter placeholder
 * (animationdsgn.md 8.4): the prompt types itself, holds, erases, then types the
 * next one, with a blinking caret — the pattern popular on modern product sites.
 * A native `placeholder` cannot carry a caret or a half-written string, so the
 * text is drawn in a real element overlaid on the input.
 *
 * Accessibility / robustness:
 * - The overlay is `aria-hidden`; the input keeps a real `aria-label`.
 * - With `prefers-reduced-motion: reduce` the first prompt stays written and the
 *   caret stops blinking.
 * - The overlay hides as soon as the field has text, and it is
 *   `pointer-events-none`, so it never blocks typing or the submit button.
 */
export function TypewriterSearchForm({
  id,
  action,
  placeholders,
  submitLabel,
  className,
}: TypewriterSearchFormProps) {
  const texts = placeholders.length > 0 ? placeholders : [''];
  // A stable primitive that changes only when the prompt content changes, so
  // the animation effect is not restarted by a fresh array identity.
  const promptsKey = texts.join(SEP);

  const reduced = useSyncExternalStore(subscribeReduced, getReducedSnapshot, () => false);
  const [index, setIndex] = useState(0);
  const [count, setCount] = useState(texts[0]?.length ?? 0);
  const [phase, setPhase] = useState<Phase>('hold');
  const [hasText, setHasText] = useState(false);

  useEffect(() => {
    if (reduced) return;
    const list = promptsKey.split(SEP);
    if (list.length <= 1) return;
    const current = list[index] ?? '';

    const delay = phase === 'hold' ? HOLD_MS : phase === 'type' ? TYPE_MS : ERASE_MS;

    const timer = window.setTimeout(() => {
      if (phase === 'hold') {
        setPhase('erase');
      } else if (phase === 'erase') {
        if (count > 0) {
          setCount((value) => value - 1);
        } else {
          setIndex((value) => (value + 1) % list.length);
          setCount(0);
          setPhase('type');
        }
      } else if (count < current.length) {
        setCount((value) => value + 1);
      } else {
        setPhase('hold');
      }
    }, delay);

    return () => window.clearTimeout(timer);
  }, [phase, count, index, reduced, promptsKey]);

  const current = texts[index] ?? '';
  const written = reduced ? current : current.slice(0, count);

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    setHasText(event.target.value.length > 0);
  }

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
          className="pointer-events-none absolute top-1/2 left-3.5 z-10 size-4 -translate-y-1/2 text-muted-foreground"
          strokeWidth={1.75}
        />
        <Input
          id={id}
          name="q"
          type="search"
          autoComplete="off"
          enterKeyHint="search"
          placeholder=""
          aria-label={texts[0]}
          onChange={handleChange}
          className="rounded-full pl-10"
        />

        {!hasText ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-3 left-10 flex min-w-0 items-center"
          >
            <span className="truncate text-base text-muted-foreground">{written}</span>
            <span className="type-caret ms-0.5 inline-block h-5 w-px shrink-0 bg-muted-foreground" />
          </span>
        ) : null}
      </div>

      <Button type="submit" size="icon" aria-label={submitLabel} className="size-12 shrink-0">
        <Search aria-hidden="true" className="size-5" strokeWidth={1.75} />
      </Button>
    </form>
  );
}

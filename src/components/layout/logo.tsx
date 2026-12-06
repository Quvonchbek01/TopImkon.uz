import { cn } from '@/lib/utils';

/**
 * TopImkon wordmark (DESIGN.md v3 section 7): a rising-arrow mark plus the name
 * in Space Grotesk 800. The mark uses the brand token (`tone="inverse"` is used
 * in the footer, where the softer inverse accent reads better).
 */
export function Logo({ tone = 'default' }: { tone?: 'default' | 'inverse' }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 text-lg font-extrabold tracking-tight',
        tone === 'inverse' ? 'text-inverse-foreground' : 'text-foreground',
      )}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="size-7 shrink-0"
        fill="none"
        stroke={tone === 'inverse' ? 'var(--inverse-accent)' : 'var(--brand-900)'}
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M4 17 10 11l4 4 6-7" />
        <path d="M14 8h6v6" />
      </svg>
      <span>TopImkon</span>
    </span>
  );
}

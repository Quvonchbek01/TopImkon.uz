import type { ComponentProps, ReactNode } from 'react';

import { cn } from '@/lib/utils';

/**
 * Small building blocks for the admin forms (DESIGN.md 6.10 / 6.12): a label
 * above the field, helper text below, and one shared field style so the native
 * inputs and selects look the same.
 */

export function fieldClass(extra?: string) {
  return cn(
    'w-full rounded-md border border-input bg-card px-3 py-2 text-base text-foreground',
    'placeholder:text-muted-foreground',
    'disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground',
    extra,
  );
}

export function Input({ className, type = 'text', ...props }: ComponentProps<'input'>) {
  return (
    <input
      type={type}
      className={cn(
        'h-12 w-full rounded-md border border-input bg-card px-3 text-base text-foreground',
        'placeholder:text-muted-foreground',
        className,
      )}
      {...props}
    />
  );
}

export function Label({
  htmlFor,
  text,
  hint,
  children,
  className,
}: {
  htmlFor: string;
  text: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-semibold text-foreground">
        {text}
      </label>
      {children}
      {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

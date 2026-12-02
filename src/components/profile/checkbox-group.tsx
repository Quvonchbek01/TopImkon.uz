import type { ReactNode } from 'react';

export type CheckboxOption = { value: string; label: string };

/**
 * Accessible checkbox grid used by the profile and onboarding forms. Each row is
 * a 44px target with a visible label; the native input carries the value into
 * FormData.
 */
export function CheckboxGroup({
  name,
  options,
  selected,
  columns = 2,
  legend,
}: {
  name: string;
  options: readonly CheckboxOption[];
  selected: readonly string[];
  columns?: 2 | 3;
  legend?: ReactNode;
}) {
  return (
    <fieldset>
      {legend ? <legend className="mb-2 text-sm font-bold text-foreground">{legend}</legend> : null}
      <div className={columns === 3 ? 'grid gap-2 sm:grid-cols-3' : 'grid gap-2 sm:grid-cols-2'}>
        {options.map((option) => (
          <label
            key={option.value}
            className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-border bg-card px-3 text-sm text-foreground hover:bg-accent"
          >
            <input
              type="checkbox"
              name={name}
              value={option.value}
              defaultChecked={selected.includes(option.value)}
              className="size-4 shrink-0 accent-primary"
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

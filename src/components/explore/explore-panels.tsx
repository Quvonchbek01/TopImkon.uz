'use client';

import { ArrowDownUp, Check, ChevronDown, Search, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useMemo, useState, type ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import { typeChipClass, TONE_CHIP } from '@/lib/opportunity/type-color';
import type { OpportunityType } from '@/lib/opportunity/types';
import { COUNTRY_CODES } from '@/lib/profile/options';
import { useCountryOptions } from '@/lib/profile/use-country-options';
import {
  APPLICATION_FEE_FILTERS,
  DEADLINE_FILTERS,
  EDUCATION_LEVELS,
  FIELDS_OF_STUDY,
  FUNDING_TYPES,
  LANGUAGE_TESTS,
  OPPORTUNITY_TYPES,
  REGIONS,
  SEARCH_SORTS,
} from '@/lib/search/filters';
import type { SearchFilters, SearchSort, WorkMode } from '@/lib/search/types';
import { cn } from '@/lib/utils';

type OnChange = (next: SearchFilters) => void;

export function activeFilterCount(filters: SearchFilters): number {
  return (
    filters.types.length +
    filters.education_levels.length +
    filters.fields.length +
    filters.countries.length +
    filters.regions.length +
    filters.funding.length +
    (filters.application_fee ? 1 : 0) +
    (filters.deadline ? 1 : 0) +
    (filters.language_test ? 1 : 0) +
    filters.modes.length +
    (filters.include_closed ? 1 : 0) +
    (filters.eligible_only ? 1 : 0) +
    (filters.verified_only ? 1 : 0)
  );
}

/** Toggles a list value in/out of the filters and calls onChange. */
function toggle<T extends string>(current: readonly T[], value: T): T[] {
  return current.includes(value) ? current.filter((item) => item !== value) : [...current, value];
}

/** Quick chips row (DESIGN.md 6.3): type chips plus three one-tap chips. */
export function QuickChips({
  filters,
  onChange,
  showTypes = true,
}: {
  filters: SearchFilters;
  onChange: OnChange;
  /** Hidden on a type landing page, where the heading already fixes the type. */
  showTypes?: boolean;
}) {
  const t = useTranslations();
  const shownTypes = showTypes ? OPPORTUNITY_TYPES.slice(0, 6) : [];

  return (
    <div
      className="flex flex-wrap items-center gap-2 min-w-0"
      role="group"
      aria-label={t('filters.quickTypes')}
    >
      {shownTypes.map((type) => {
        const active = filters.types.includes(type);
        return (
          <Chip
            key={type}
            active={active}
            tone={typeChipClass(type)}
            label={t(`types.${type}`)}
            onClick={() =>
              onChange({
                ...filters,
                types: active
                  ? filters.types.filter((item) => item !== type)
                  : [...filters.types, type],
              })
            }
          />
        );
      })}

      <Chip
        active={filters.funding.includes('fully_funded')}
        tone={filters.funding.includes('fully_funded') ? TONE_CHIP.green : undefined}
        label={t('filters.quick.fullyFunded')}
        onClick={() =>
          onChange({
            ...filters,
            funding: filters.funding.includes('fully_funded')
              ? filters.funding.filter((item) => item !== 'fully_funded')
              : [...filters.funding, 'fully_funded'],
          })
        }
      />

      <Chip
        active={filters.deadline === 'week' || filters.deadline === 'month'}
        tone={
          filters.deadline === 'week' || filters.deadline === 'month' ? TONE_CHIP.rose : undefined
        }
        label={t('filters.quick.closingSoon')}
        onClick={() =>
          onChange({
            ...filters,
            deadline: filters.deadline === 'week' ? null : 'week',
          })
        }
      />

      <Chip
        active={filters.eligible_only}
        tone={filters.eligible_only ? TONE_CHIP.teal : undefined}
        label={t('filters.quick.eligible')}
        onClick={() => onChange({ ...filters, eligible_only: !filters.eligible_only })}
      />
    </div>
  );
}

function Chip({
  active,
  label,
  onClick,
  tone,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
  tone?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'inline-flex h-9 shrink-0 items-center gap-1 rounded-full border px-3 text-sm font-semibold',
        'transition-colors duration-150 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-offset-2',
        tone ? tone : 'border-border bg-card text-muted-foreground hover:bg-accent',
        active && 'ring-2 ring-current ring-offset-2 ring-offset-background',
      )}
    >
      {label}
    </button>
  );
}

/** Active filters as removable chips plus "Clear all" (PROJECT_SPEC.md 8). */
export function ActiveChips({
  filters,
  onChange,
  hiddenTypes,
}: {
  filters: SearchFilters;
  onChange: OnChange;
  /**
   * Types fixed by the page path (a type landing page). They are already stated
   * by the heading, so they are not offered as a chip the page would undo.
   */
  hiddenTypes?: readonly OpportunityType[];
}) {
  const t = useTranslations();
  const removableTypes = filters.types.filter((type) => !hiddenTypes?.includes(type));
  const active = activeFilterCount({ ...filters, types: removableTypes });

  if (active === 0) return null;

  return (
    <div
      className="flex flex-wrap items-center gap-2 min-w-0"
      aria-label={t('filters.activeLabel')}
    >
      {filters.q ? (
        <RemovableChip label={filters.q} onRemove={() => onChange({ ...filters, q: '' })} />
      ) : null}
      {removableTypes.map((type) => (
        <RemovableChip
          key={type}
          label={t(`types.${type}`)}
          tone={typeChipClass(type)}
          onRemove={() =>
            onChange({ ...filters, types: filters.types.filter((item) => item !== type) })
          }
        />
      ))}
      {filters.education_levels.map((level) => (
        <RemovableChip
          key={level}
          label={t(`educationLevels.${level}`)}
          tone={TONE_CHIP.cyan}
          onRemove={() =>
            onChange({
              ...filters,
              education_levels: filters.education_levels.filter((item) => item !== level),
            })
          }
        />
      ))}
      {filters.fields.map((field) => (
        <RemovableChip
          key={field}
          label={t(`fieldsOfStudy.${field}`)}
          tone={TONE_CHIP.violet}
          onRemove={() =>
            onChange({ ...filters, fields: filters.fields.filter((item) => item !== field) })
          }
        />
      ))}
      {filters.countries.map((country) => (
        <RemovableChip
          key={country}
          label={countryNameCode(country)}
          tone={TONE_CHIP.teal}
          onRemove={() =>
            onChange({
              ...filters,
              countries: filters.countries.filter((item) => item !== country),
            })
          }
        />
      ))}
      {filters.regions.map((region) => (
        <RemovableChip
          key={region}
          label={t(`regions.${region}`)}
          tone={TONE_CHIP.amber}
          onRemove={() =>
            onChange({ ...filters, regions: filters.regions.filter((item) => item !== region) })
          }
        />
      ))}
      {filters.funding.map((funding) => (
        <RemovableChip
          key={funding}
          label={t(`funding.${funding}`)}
          tone={TONE_CHIP.green}
          onRemove={() =>
            onChange({
              ...filters,
              funding: filters.funding.filter((item) => item !== funding),
            })
          }
        />
      ))}
      {filters.application_fee ? (
        <RemovableChip
          label={t(`filters.applicationFeeOptions.${filters.application_fee}`)}
          tone={TONE_CHIP.amber}
          onRemove={() => onChange({ ...filters, application_fee: null })}
        />
      ) : null}
      {filters.deadline ? (
        <RemovableChip
          label={t(`filters.deadlineOptions.${filters.deadline}`)}
          tone={TONE_CHIP.rose}
          onRemove={() => onChange({ ...filters, deadline: null })}
        />
      ) : null}
      {filters.language_test ? (
        <RemovableChip
          label={
            filters.language_test === 'none'
              ? t('filters.noLanguage')
              : `${t(`filters.languageTest`)} (${t(`languageTests.${filters.language_test}`)})`
          }
          tone={TONE_CHIP.indigo}
          onRemove={() => onChange({ ...filters, language_test: null, language_score: null })}
        />
      ) : null}
      {filters.modes.map((mode) => (
        <RemovableChip
          key={mode}
          label={t(`filters.modeOptions.${mode}`)}
          tone={TONE_CHIP.cyan}
          onRemove={() =>
            onChange({ ...filters, modes: filters.modes.filter((item) => item !== mode) })
          }
        />
      ))}
      {filters.include_closed ? (
        <RemovableChip
          label={t('filters.includeClosed')}
          tone={TONE_CHIP.neutral}
          onRemove={() => onChange({ ...filters, include_closed: false })}
        />
      ) : null}
      {filters.eligible_only ? (
        <RemovableChip
          label={t('filters.eligibleOnly')}
          tone={TONE_CHIP.teal}
          onRemove={() => onChange({ ...filters, eligible_only: false })}
        />
      ) : null}
      {filters.verified_only ? (
        <RemovableChip
          label={t('filters.verifiedOnly')}
          tone={TONE_CHIP.green}
          onRemove={() => onChange({ ...filters, verified_only: false })}
        />
      ) : null}

      <Button
        variant="ghost"
        size="sm"
        onClick={() => onChange(emptyFiltersKeepSort(filters))}
        className="h-8 px-2 text-sm text-brand-500"
      >
        {t('filters.clearAll')}
      </Button>
    </div>
  );
}

function emptyFiltersKeepSort(filters: SearchFilters): SearchFilters {
  return {
    ...filters,
    q: '',
    types: [],
    education_levels: [],
    fields: [],
    countries: [],
    regions: [],
    funding: [],
    application_fee: null,
    deadline: null,
    deadline_from: null,
    deadline_to: null,
    include_closed: false,
    language_test: null,
    language_score: null,
    modes: [],
    eligible_only: false,
    verified_only: false,
    cursor: null,
  };
}

function countryNameCode(code: string): string {
  try {
    return new Intl.DisplayNames(['en'], { type: 'region' }).of(code) ?? code;
  } catch {
    return code;
  }
}

function RemovableChip({
  label,
  onRemove,
  tone = TONE_CHIP.neutral,
}: {
  label: string;
  onRemove: () => void;
  tone?: string;
}) {
  const t = useTranslations();
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-3 py-1 text-sm font-semibold',
        tone,
      )}
    >
      {label}
      <button
        type="button"
        aria-label={t('filters.removeFilter', { label })}
        onClick={onRemove}
        className="rounded-full p-0.5 transition-colors hover:bg-black/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <X aria-hidden="true" className="size-3.5" />
      </button>
    </span>
  );
}

export function SortMenu({ filters, onChange }: { filters: SearchFilters; onChange: OnChange }) {
  const t = useTranslations('sort');
  const [open, setOpen] = useState(false);

  const options: { value: SearchSort; label: string }[] = SEARCH_SORTS.map((value) => ({
    value,
    label: t(value),
  }));

  return (
    <div className="relative">
      <Button
        variant="outline"
        size="sm"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <ArrowDownUp aria-hidden="true" className="size-4" />
        {t('label')}: {options.find((option) => option.value === filters.sort)?.label}
        <ChevronDown aria-hidden="true" className="size-4" />
      </Button>

      {open ? (
        <>
          <button
            type="button"
            aria-label="Close sort menu"
            className="fixed inset-0 z-40 cursor-default"
            onClick={() => setOpen(false)}
          />
          <ul
            role="listbox"
            className="absolute right-0 z-50 mt-2 w-56 rounded-lg border border-border bg-card p-1.5 shadow-raised"
          >
            {options.map((option) => {
              const selected = option.value === filters.sort;
              return (
                <li key={option.value}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => {
                      onChange({ ...filters, sort: option.value });
                      setOpen(false);
                    }}
                    className={cn(
                      'flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm font-semibold',
                      'hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      selected && 'text-brand-500',
                    )}
                  >
                    {option.label}
                    {selected ? <Check aria-hidden="true" className="size-4" /> : null}
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      ) : null}
    </div>
  );
}

/** The shared filter panel: accordion groups with facet counts (DESIGN.md 6.3). */
export function FilterPanel({ filters, onChange }: { filters: SearchFilters; onChange: OnChange }) {
  const t = useTranslations();
  const locale = useLocale();
  void locale;

  return (
    <div className="flex flex-col gap-4 rounded-lg border border-border bg-card p-4">
      <h2 className="text-base font-extrabold text-foreground">{t('filters.title')}</h2>

      <FilterGroup label={t('filters.groups.types')} count={filters.types.length}>
        {OPPORTUNITY_TYPES.map((type) => (
          <CheckboxRow
            key={type}
            label={t(`types.${type}`)}
            checked={filters.types.includes(type)}
            count={undefined}
            onToggle={() => onChange({ ...filters, types: toggle(filters.types, type) })}
          />
        ))}
      </FilterGroup>

      <FilterGroup
        label={t('filters.groups.education_levels')}
        count={filters.education_levels.length}
      >
        {EDUCATION_LEVELS.map((level) => (
          <CheckboxRow
            key={level}
            label={t(`educationLevels.${level}`)}
            checked={filters.education_levels.includes(level)}
            count={undefined}
            onToggle={() =>
              onChange({ ...filters, education_levels: toggle(filters.education_levels, level) })
            }
          />
        ))}
      </FilterGroup>

      <FilterGroup label={t('filters.groups.fields')} count={filters.fields.length}>
        {FIELDS_OF_STUDY.map((field) => (
          <CheckboxRow
            key={field}
            label={t(`fieldsOfStudy.${field}`)}
            checked={filters.fields.includes(field)}
            count={undefined}
            onToggle={() => onChange({ ...filters, fields: toggle(filters.fields, field) })}
          />
        ))}
      </FilterGroup>

      <FilterGroup label={t('filters.groups.countries')} count={filters.countries.length}>
        <CountryPicker filters={filters} onChange={onChange} />
      </FilterGroup>

      <FilterGroup label={t('filters.groups.regions')} count={filters.regions.length}>
        {REGIONS.map((region) => (
          <CheckboxRow
            key={region}
            label={t(`regions.${region}`)}
            checked={filters.regions.includes(region)}
            count={undefined}
            onToggle={() => onChange({ ...filters, regions: toggle(filters.regions, region) })}
          />
        ))}
      </FilterGroup>

      <FilterGroup label={t('filters.groups.funding')} count={filters.funding.length}>
        {FUNDING_TYPES.map((funding) => (
          <CheckboxRow
            key={funding}
            label={t(`funding.${funding}`)}
            checked={filters.funding.includes(funding)}
            count={undefined}
            onToggle={() => onChange({ ...filters, funding: toggle(filters.funding, funding) })}
          />
        ))}
      </FilterGroup>

      <FilterGroup
        label={t('filters.groups.application_fee')}
        count={filters.application_fee ? 1 : 0}
      >
        {APPLICATION_FEE_FILTERS.map((fee) => (
          <CheckboxRow
            key={fee}
            label={t(`filters.applicationFeeOptions.${fee}`)}
            checked={filters.application_fee === fee}
            onToggle={() =>
              onChange({
                ...filters,
                application_fee: filters.application_fee === fee ? null : fee,
              })
            }
          />
        ))}
      </FilterGroup>

      <FilterGroup label={t('filters.groups.deadline')} count={filters.deadline ? 1 : 0}>
        {DEADLINE_FILTERS.map((deadline) => (
          <CheckboxRow
            key={deadline}
            label={t(`filters.deadlineOptions.${deadline}`)}
            checked={filters.deadline === deadline}
            count={undefined}
            onToggle={() =>
              onChange({ ...filters, deadline: filters.deadline === deadline ? null : deadline })
            }
          />
        ))}
      </FilterGroup>

      <FilterGroup label={t('filters.groups.language')} count={filters.language_test ? 1 : 0}>
        <LanguageFilter filters={filters} onChange={onChange} />
      </FilterGroup>

      <FilterGroup label={t('filters.groups.modes')} count={filters.modes.length}>
        {(['onsite', 'remote', 'hybrid'] as const).map((mode) => (
          <CheckboxRow
            key={mode}
            label={t(`filters.modeOptions.${mode}`)}
            checked={filters.modes.includes(mode)}
            count={undefined}
            onToggle={() =>
              onChange({ ...filters, modes: toggle(filters.modes, mode as WorkMode) })
            }
          />
        ))}
      </FilterGroup>

      <div className="flex flex-col gap-2 border-t border-border pt-3">
        <ToggleRow
          label={t('filters.verifiedOnly')}
          checked={filters.verified_only}
          onToggle={() => onChange({ ...filters, verified_only: !filters.verified_only })}
        />
        <ToggleRow
          label={t('filters.includeClosed')}
          checked={filters.include_closed}
          onToggle={() => onChange({ ...filters, include_closed: !filters.include_closed })}
        />
        <ToggleRow
          label={t('filters.eligibleOnly')}
          checked={filters.eligible_only}
          onToggle={() => onChange({ ...filters, eligible_only: !filters.eligible_only })}
        />
      </div>
    </div>
  );
}

function CountryPicker({ filters, onChange }: { filters: SearchFilters; onChange: OnChange }) {
  const t = useTranslations('filters');
  const locale = useLocale();
  const [query, setQuery] = useState('');
  const options = useCountryOptions(locale, COUNTRY_CODES);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const base = options.filter((option) =>
      needle ? option.label.toLowerCase().includes(needle) : true,
    );
    return base;
  }, [options, query]);

  return (
    <div>
      <div className="relative mb-2">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          strokeWidth={1.75}
        />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t('searchCountries')}
          aria-label={t('searchCountries')}
          className="h-10 w-full rounded-md border border-input bg-card pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground"
        />
      </div>
      <div className="max-h-64 overflow-y-auto">
        {visible.map((option) => (
          <CheckboxRow
            key={option.value}
            label={option.label}
            checked={filters.countries.includes(option.value)}
            count={undefined}
            onToggle={() =>
              onChange({ ...filters, countries: toggle(filters.countries, option.value) })
            }
          />
        ))}
        {visible.length === 0 ? (
          <p className="px-3 py-2 text-sm text-muted-foreground">{t('noActive')}</p>
        ) : null}
      </div>
    </div>
  );
}

function LanguageFilter({ filters, onChange }: { filters: SearchFilters; onChange: OnChange }) {
  const t = useTranslations();
  const [picked, setPicked] = useState<'test' | 'none' | null>(
    filters.language_test === 'none' ? 'none' : filters.language_test ? 'test' : null,
  );

  return (
    <div className="flex flex-col gap-2">
      <label className="flex cursor-pointer items-center gap-2 text-sm text-foreground">
        <input
          type="radio"
          name="language-mode"
          checked={picked === 'none'}
          onChange={() => {
            setPicked('none');
            onChange({ ...filters, language_test: 'none', language_score: null });
          }}
          className="size-4 accent-brand-500"
        />
        {t('filters.noLanguage')}
      </label>

      <label className="flex cursor-pointer items-center gap-2 text-sm text-foreground">
        <input
          type="radio"
          name="language-mode"
          checked={picked === 'test'}
          onChange={() => {
            setPicked('test');
            onChange({ ...filters, language_test: filters.language_test ?? 'ielts' });
          }}
          className="size-4 accent-brand-500"
        />
        {t('filters.languageTest')}
      </label>

      {picked === 'test' ? (
        <div className="flex flex-col gap-2 pl-6">
          <select
            value={filters.language_test ?? 'ielts'}
            onChange={(event) => onChange({ ...filters, language_test: event.target.value })}
            aria-label={t('filters.languageTest')}
            className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm text-foreground"
          >
            {LANGUAGE_TESTS.filter((test) => test !== 'none').map((test) => (
              <option key={test} value={test}>
                {t(`languageTests.${test}`)}
              </option>
            ))}
          </select>
          <label className="flex flex-col gap-1 text-sm text-foreground">
            <span className="text-xs text-muted-foreground">{t('filters.languageScore')}</span>
            <input
              type="number"
              min={0}
              value={filters.language_score ?? ''}
              onChange={(event) => {
                const value = Number(event.target.value);
                onChange({
                  ...filters,
                  language_score: Number.isFinite(value) && value >= 0 ? value : null,
                });
              }}
              placeholder="6.5"
              className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm text-foreground"
            />
          </label>
        </div>
      ) : null}
    </div>
  );
}

function FilterGroup({
  label,
  count,
  children,
}: {
  label: string;
  count: number;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(true);

  return (
    <section className="border-b border-border pb-3 last:border-b-0">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="flex w-full items-center justify-between py-2 text-sm font-bold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span>
          {label}
          {count > 0 ? (
            <span className="ml-1.5 text-xs font-semibold text-ink-600">({count})</span>
          ) : null}
        </span>
        <ChevronDown
          aria-hidden="true"
          className={cn(
            'size-4 text-muted-foreground transition-transform duration-150',
            !open && '-rotate-90',
          )}
        />
      </button>
      {open ? <div className="flex flex-col gap-1 pb-2">{children}</div> : null}
    </section>
  );
}

function CheckboxRow({
  label,
  checked,
  count,
  onToggle,
}: {
  label: string;
  checked: boolean;
  count?: number;
  onToggle: () => void;
}) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-md px-2 text-sm text-foreground transition-colors hover:bg-accent">
      <span className="flex items-center gap-2">
        <input
          type="checkbox"
          checked={checked}
          onChange={onToggle}
          className="size-4 shrink-0 accent-brand-500"
        />
        {label}
      </span>
      {count !== undefined && count > 0 ? (
        <span className="text-xs font-semibold text-ink-600">{count}</span>
      ) : null}
    </label>
  );
}

function ToggleRow({
  label,
  checked,
  onToggle,
}: {
  label: string;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md px-2 text-sm text-foreground transition-colors hover:bg-accent">
      <input
        type="checkbox"
        checked={checked}
        onChange={onToggle}
        className="size-4 shrink-0 accent-brand-500"
      />
      {label}
    </label>
  );
}

/** Mobile bottom sheet with a sticky "Show N results" footer (DESIGN.md 6.3). */
export function MobileSheet({
  filters,
  total,
  onChange,
  onClose,
}: {
  filters: SearchFilters;
  total: number;
  onChange: OnChange;
  onClose: () => void;
}) {
  const t = useTranslations();

  return (
    <div
      className="fixed inset-0 z-50 flex items-end lg:hidden"
      role="dialog"
      aria-modal="true"
      aria-label={t('filters.title')}
    >
      <button
        type="button"
        aria-label={t('filters.close')}
        onClick={onClose}
        className="absolute inset-0 bg-black/40"
      />
      <div className="relative flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-card shadow-raised">
        <div className="flex items-center justify-between px-4 py-3">
          <h2 className="text-base font-extrabold text-foreground">{t('filters.title')}</h2>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label={t('filters.close')}>
            <X aria-hidden="true" className="size-5" />
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 pb-4">
          <FilterPanel filters={filters} onChange={onChange} />
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-border bg-card px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
          <Button
            variant="ghost"
            size="default"
            onClick={() => onChange(emptyFiltersKeepSort(filters))}
          >
            {t('filters.clear')}
          </Button>
          <Button size="default" className="flex-1" onClick={onClose}>
            {t('filters.showResults', { count: total })}
          </Button>
        </div>
      </div>
    </div>
  );
}

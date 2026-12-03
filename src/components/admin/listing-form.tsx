'use client';

import { Check } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { Input, Label, fieldClass } from '@/components/admin/form-kit';
import { findOldAlphabet } from '@/lib/admin/alphabet-check';
import { AdminForm, AdminSaveBar } from '@/components/admin/admin-form';
import { saveListingAction } from '@/lib/admin/listing-actions';
import { cn } from '@/lib/utils';
import {
  DEADLINE_TYPES,
  EDUCATION_LEVELS,
  FIELDS_OF_STUDY,
  FUNDING_TYPES,
  NATIONALITY_RULES,
  REGIONS,
  REQUIRED_DOCUMENTS,
} from '@/lib/validation/taxonomy';
import { OPPORTUNITY_TYPES } from '@/lib/opportunity/types';
import { COUNTRY_CODES } from '@/lib/profile/options';

/**
 * The listing form (PROJECT_SPEC.md section 11, Stage 9): fields shared by all
 * languages, then one tab per language with the title and the long texts.
 * It is a plain form posting to a server action, so it works without client
 * JavaScript for the save itself; this component only adds the tabs and the
 * newer-alphabet hints.
 */

export type ListingFormValues = {
  id: string | null;
  slug: string;
  organization_name: string;
  type: string;
  country: string;
  region: string;
  city: string;
  is_remote: boolean;
  is_hybrid: boolean;
  funding_type: string;
  funding_details: string;
  stipend_amount: string;
  currency: string;
  deadline_type: string;
  deadline_date: string;
  typical_month: string;
  start_date: string;
  duration_months: string;
  education_levels: string[];
  fields_of_study: string[];
  nationality_rule: string;
  nationality_countries: string[];
  min_gpa: string;
  gpa_scale: string;
  age_min: string;
  age_max: string;
  required_documents: string[];
  application_url: string;
  source_url: string;
  status: string;
  translations: Record<
    string,
    {
      title: string;
      short_summary: string;
      description_md: string;
      benefits: string;
      how_to_apply: string;
    }
  >;
};

const LOCALES = ['uz', 'ru', 'en'] as const;

export function ListingForm({
  locale,
  initial,
  action = saveListingAction,
}: {
  locale: string;
  initial: ListingFormValues;
  action?: (formData: FormData) => Promise<unknown>;
}) {
  const t = useTranslations('admin.listingForm');
  const tTypes = useTranslations('types');
  const tFunding = useTranslations('funding');
  const tLevels = useTranslations('educationLevels');
  const tFields = useTranslations('fieldsOfStudy');
  const tRegions = useTranslations('regions');
  const tDocs = useTranslations('documents');
  const [tab, setTab] = useState<(typeof LOCALES)[number]>('uz');
  const [texts, setTexts] = useState(initial.translations);

  /** Warns when the Uzbek text still uses the old alphabet (no conversion). */
  function alphabetHints(forLocale: string) {
    const values = texts[forLocale];
    if (!values) return [];
    const hints: string[] = [];
    for (const [field, value] of Object.entries(values)) {
      for (const problem of findOldAlphabet(value, forLocale)) {
        hints.push(`${field}:${problem.kind}:${problem.sample}`);
      }
    }
    return hints;
  }

  return (
    <AdminForm locale={locale} action={action} className="space-y-8">
      {initial.id ? <input type="hidden" name="id" value={initial.id} /> : null}

      <section>
        <h2 className="text-lg font-bold text-foreground">{t('basics')}</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <Label htmlFor="slug" text={t('slug')} hint={t('slugHint')}>
            <Input id="slug" name="slug" defaultValue={initial.slug} required maxLength={120} />
          </Label>
          <Label htmlFor="organization_name" text={t('organization')}>
            <Input
              id="organization_name"
              name="organization_name"
              defaultValue={initial.organization_name}
              required
              maxLength={160}
            />
          </Label>
          <Label htmlFor="type" text={t('type')}>
            <select id="type" name="type" defaultValue={initial.type} className={fieldClass()}>
              {OPPORTUNITY_TYPES.map((value) => (
                <option key={value} value={value}>
                  {tTypes(value)}
                </option>
              ))}
            </select>
          </Label>
          <Label htmlFor="status" text={t('status')}>
            <select
              id="status"
              name="status"
              defaultValue={initial.status}
              className={fieldClass()}
            >
              <option value="draft">{t('statusDraft')}</option>
              <option value="published">{t('statusPublished')}</option>
              <option value="archived">{t('statusArchived')}</option>
            </select>
          </Label>
          <Label htmlFor="application_url" text={t('applicationUrl')}>
            <Input
              id="application_url"
              name="application_url"
              type="url"
              defaultValue={initial.application_url}
              required
            />
          </Label>
          <Label htmlFor="source_url" text={t('sourceUrl')}>
            <Input
              id="source_url"
              name="source_url"
              type="url"
              defaultValue={initial.source_url}
              required
            />
          </Label>
        </div>
      </section>

      <section>
        <h2 className="text-lg font-bold text-foreground">{t('location')}</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <Label htmlFor="country" text={t('country')}>
            <select
              id="country"
              name="country"
              defaultValue={initial.country}
              className={fieldClass()}
            >
              <option value="">—</option>
              {COUNTRY_CODES.map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </select>
          </Label>
          <Label htmlFor="region" text={t('region')}>
            <select
              id="region"
              name="region"
              defaultValue={initial.region}
              className={fieldClass()}
            >
              <option value="">—</option>
              {REGIONS.map((value) => (
                <option key={value} value={value}>
                  {tRegions(value)}
                </option>
              ))}
            </select>
          </Label>
          <Label htmlFor="city" text={t('city')}>
            <Input id="city" name="city" defaultValue={initial.city} maxLength={120} />
          </Label>
          <div className="flex flex-col justify-end gap-2 pb-1">
            <label className="flex min-h-11 items-center gap-2 text-sm font-semibold">
              <input
                type="checkbox"
                name="is_remote"
                defaultChecked={initial.is_remote}
                className="size-4 accent-primary"
              />
              {t('remote')}
            </label>
            <label className="flex min-h-11 items-center gap-2 text-sm font-semibold">
              <input
                type="checkbox"
                name="is_hybrid"
                defaultChecked={initial.is_hybrid}
                className="size-4 accent-primary"
              />
              {t('hybrid')}
            </label>
          </div>
        </div>
      </section>

      <section>
        <h2 className="text-lg font-bold text-foreground">{t('fundingAndDeadline')}</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <Label htmlFor="funding_type" text={t('fundingType')}>
            <select
              id="funding_type"
              name="funding_type"
              defaultValue={initial.funding_type}
              className={fieldClass()}
            >
              {FUNDING_TYPES.map((value) => (
                <option key={value} value={value}>
                  {tFunding(value)}
                </option>
              ))}
            </select>
          </Label>
          <Label htmlFor="deadline_type" text={t('deadlineType')}>
            <select
              id="deadline_type"
              name="deadline_type"
              defaultValue={initial.deadline_type}
              className={fieldClass()}
            >
              {DEADLINE_TYPES.map((value) => (
                <option key={value} value={value}>
                  {t(`deadlineTypes.${value}`)}
                </option>
              ))}
            </select>
          </Label>
          <Label htmlFor="deadline_date" text={t('deadlineDate')}>
            <Input
              id="deadline_date"
              name="deadline_date"
              type="date"
              defaultValue={initial.deadline_date}
            />
          </Label>
          <Label htmlFor="typical_month" text={t('typicalMonth')}>
            <Input
              id="typical_month"
              name="typical_month"
              type="number"
              min={1}
              max={12}
              defaultValue={initial.typical_month}
            />
          </Label>
          <Label htmlFor="start_date" text={t('startDate')}>
            <Input
              id="start_date"
              name="start_date"
              type="date"
              defaultValue={initial.start_date}
            />
          </Label>
          <Label htmlFor="duration_months" text={t('durationMonths')}>
            <Input
              id="duration_months"
              name="duration_months"
              type="number"
              min={1}
              max={120}
              defaultValue={initial.duration_months}
            />
          </Label>
          <Label htmlFor="stipend_amount" text={t('stipendAmount')}>
            <Input
              id="stipend_amount"
              name="stipend_amount"
              type="number"
              min={0}
              defaultValue={initial.stipend_amount}
            />
          </Label>
          <Label htmlFor="currency" text={t('currency')}>
            <Input
              id="currency"
              name="currency"
              maxLength={3}
              defaultValue={initial.currency}
              placeholder="USD"
            />
          </Label>
        </div>
        <Label htmlFor="funding_details" text={t('fundingDetails')} className="mt-4">
          <textarea
            id="funding_details"
            name="funding_details"
            rows={2}
            defaultValue={initial.funding_details}
            className={fieldClass('min-h-20')}
          />
        </Label>
      </section>

      <section>
        <h2 className="text-lg font-bold text-foreground">{t('audience')}</h2>
        <div className="mt-3 space-y-4">
          <CheckGrid
            name="education_levels"
            legend={t('educationLevels')}
            options={EDUCATION_LEVELS.map((value) => ({ value, label: tLevels(value) }))}
            selected={initial.education_levels}
          />
          <CheckGrid
            name="fields_of_study"
            legend={t('fieldsOfStudy')}
            options={FIELDS_OF_STUDY.map((value) => ({ value, label: tFields(value) }))}
            selected={initial.fields_of_study}
          />
          <Label htmlFor="nationality_rule" text={t('nationalityRule')}>
            <select
              id="nationality_rule"
              name="nationality_rule"
              defaultValue={initial.nationality_rule}
              className={fieldClass()}
            >
              {NATIONALITY_RULES.map((value) => (
                <option key={value} value={value}>
                  {t(`nationalityRules.${value}`)}
                </option>
              ))}
            </select>
          </Label>
          <CheckGrid
            name="nationality_countries"
            legend={t('nationalityCountries')}
            options={COUNTRY_CODES.map((code) => ({ value: code, label: code }))}
            selected={initial.nationality_countries}
            columns={4}
          />
          <div className="grid gap-4 sm:grid-cols-4">
            <Label htmlFor="min_gpa" text={t('minGpa')}>
              <Input
                id="min_gpa"
                name="min_gpa"
                type="number"
                step="0.01"
                min={0}
                defaultValue={initial.min_gpa}
              />
            </Label>
            <Label htmlFor="gpa_scale" text={t('gpaScale')}>
              <select
                id="gpa_scale"
                name="gpa_scale"
                defaultValue={initial.gpa_scale}
                className={fieldClass()}
              >
                <option value="">—</option>
                <option value="4">4</option>
                <option value="5">5</option>
                <option value="100">100</option>
              </select>
            </Label>
            <Label htmlFor="age_min" text={t('ageMin')}>
              <Input
                id="age_min"
                name="age_min"
                type="number"
                min={0}
                defaultValue={initial.age_min}
              />
            </Label>
            <Label htmlFor="age_max" text={t('ageMax')}>
              <Input
                id="age_max"
                name="age_max"
                type="number"
                min={0}
                defaultValue={initial.age_max}
              />
            </Label>
          </div>
          <CheckGrid
            name="required_documents"
            legend={t('requiredDocuments')}
            options={REQUIRED_DOCUMENTS.map((value) => ({ value, label: tDocs(value) }))}
            selected={initial.required_documents}
            columns={3}
          />
        </div>
      </section>

      <section>
        <h2 className="text-lg font-bold text-foreground">{t('texts')}</h2>
        <div
          role="tablist"
          aria-label={t('texts')}
          className="mt-3 flex gap-1 border-b border-border"
        >
          {LOCALES.map((code) => (
            <button
              key={code}
              type="button"
              role="tab"
              aria-selected={tab === code}
              onClick={() => setTab(code)}
              className={cn(
                'h-11 border-b-[3px] px-4 text-sm font-semibold uppercase',
                tab === code
                  ? 'border-orange-500 text-foreground'
                  : 'border-transparent text-muted-foreground hover:text-foreground',
              )}
            >
              {t(`languages.${code}`)}
              {texts[code]?.title ? (
                <Check aria-hidden="true" className="ml-1 inline size-3.5 text-teal-700" />
              ) : null}
            </button>
          ))}
        </div>

        {LOCALES.map((code) => {
          const values = texts[code] ?? {
            title: '',
            short_summary: '',
            description_md: '',
            benefits: '',
            how_to_apply: '',
          };
          const hints = alphabetHints(code);

          return (
            <div key={code} role="tabpanel" hidden={tab !== code} className="mt-4 space-y-4">
              <Label htmlFor={`title_${code}`} text={t('titleField')}>
                <Input
                  id={`title_${code}`}
                  name={`title_${code}`}
                  defaultValue={values.title}
                  maxLength={200}
                  onChange={(event) =>
                    setTexts({ ...texts, [code]: { ...values, title: event.target.value } })
                  }
                />
              </Label>
              <Label htmlFor={`short_summary_${code}`} text={t('summaryField')}>
                <textarea
                  id={`short_summary_${code}`}
                  name={`short_summary_${code}`}
                  rows={2}
                  maxLength={400}
                  defaultValue={values.short_summary}
                  className={fieldClass('min-h-16')}
                  onChange={(event) =>
                    setTexts({ ...texts, [code]: { ...values, short_summary: event.target.value } })
                  }
                />
              </Label>
              <Label
                htmlFor={`description_md_${code}`}
                text={t('descriptionField')}
                hint={t('markdownHint')}
              >
                <textarea
                  id={`description_md_${code}`}
                  name={`description_md_${code}`}
                  rows={8}
                  maxLength={20000}
                  defaultValue={values.description_md}
                  className={fieldClass('min-h-40 font-mono text-sm')}
                  onChange={(event) =>
                    setTexts({
                      ...texts,
                      [code]: { ...values, description_md: event.target.value },
                    })
                  }
                />
              </Label>
              <Label htmlFor={`benefits_${code}`} text={t('benefitsField')}>
                <textarea
                  id={`benefits_${code}`}
                  name={`benefits_${code}`}
                  rows={3}
                  maxLength={4000}
                  defaultValue={values.benefits}
                  className={fieldClass()}
                  onChange={(event) =>
                    setTexts({ ...texts, [code]: { ...values, benefits: event.target.value } })
                  }
                />
              </Label>
              <Label htmlFor={`how_to_apply_${code}`} text={t('howToApplyField')}>
                <textarea
                  id={`how_to_apply_${code}`}
                  name={`how_to_apply_${code}`}
                  rows={3}
                  maxLength={4000}
                  defaultValue={values.how_to_apply}
                  className={fieldClass()}
                  onChange={(event) =>
                    setTexts({ ...texts, [code]: { ...values, how_to_apply: event.target.value } })
                  }
                />
              </Label>

              {hints.length > 0 ? (
                <div
                  role="status"
                  className="rounded-md bg-sunflower-100 p-3 text-sm text-sunflower-800"
                >
                  <p className="font-semibold">{t('alphabetHintTitle')}</p>
                  <p className="mt-1">{t('alphabetHintBody')}</p>
                  <ul className="mt-2 list-disc pl-5 font-mono text-xs">
                    {hints.map((hint) => (
                      <li key={hint}>{hint}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          );
        })}
      </section>

      <div className="border-t border-border pt-5">
        <AdminSaveBar
          saveLabel={t('save')}
          savingLabel={t('saving')}
          savedLabel={t('saved')}
          previewLabel={t('preview')}
          previewPath={`/${locale}/opportunities/${initial.slug}`}
          errorLabel={(error, field) => t(`errors.${error}`) + (field ? ` (${field})` : '')}
        />
      </div>
    </AdminForm>
  );
}

function CheckGrid({
  name,
  legend,
  options,
  selected,
  columns = 2,
}: {
  name: string;
  legend: string;
  options: { value: string; label: string }[];
  selected: string[];
  columns?: 2 | 3 | 4;
}) {
  const columnClass =
    columns === 4 ? 'sm:grid-cols-4' : columns === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2';

  return (
    <fieldset>
      <legend className="mb-2 text-sm font-bold text-foreground">{legend}</legend>
      <div className={`grid max-h-64 gap-2 overflow-y-auto pr-1 ${columnClass}`}>
        {options.map((option) => (
          <label
            key={option.value}
            className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-border bg-card px-3 text-sm"
          >
            <input
              type="checkbox"
              name={name}
              value={option.value}
              defaultChecked={selected.includes(option.value)}
              className="size-4 shrink-0 accent-primary"
            />
            <span className="truncate">{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

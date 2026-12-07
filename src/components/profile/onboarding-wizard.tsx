'use client';

import { useTranslations } from 'next-intl';
import { useActionState, useState } from 'react';

import {
  CertificatesField,
  type LanguageCertificate,
} from '@/components/profile/certificates-field';
import { CheckboxGroup } from '@/components/profile/checkbox-group';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { Tables } from '@/lib/database.types';
import { OPPORTUNITY_TYPES } from '@/lib/opportunity/types';
import { saveOnboardingAction, type ProfileState } from '@/lib/profile/actions';
import { COUNTRY_CODES } from '@/lib/profile/options';
import { useCountryOptions } from '@/lib/profile/use-country-options';
import { EDUCATION_LEVELS, FIELDS_OF_STUDY } from '@/lib/validation/taxonomy';

const initialState: ProfileState = {};

function certificatesOf(profile: Tables<'profiles'>): LanguageCertificate[] {
  return Array.isArray(profile.language_certificates)
    ? (profile.language_certificates as unknown as LanguageCertificate[])
    : [];
}

/** Three short, skippable steps; all fields are saved in one server action. */
export function OnboardingWizard({
  locale,
  profile,
}: {
  locale: string;
  profile: Tables<'profiles'>;
}) {
  const t = useTranslations('onboarding');
  const tProfile = useTranslations('profile');
  const tLevels = useTranslations('educationLevels');
  const tFields = useTranslations('fieldsOfStudy');
  const tTypes = useTranslations('types');
  const [step, setStep] = useState(0);
  const [state, action, pending] = useActionState(saveOnboardingAction, initialState);

  const countryCodes = [
    ...new Set([...COUNTRY_CODES, ...profile.interested_countries, profile.citizenship]),
  ];
  const countryOptions = useCountryOptions(locale, countryCodes);
  const fieldOptions = FIELDS_OF_STUDY.map((value) => ({ value, label: tFields(value) }));
  const typeOptions = OPPORTUNITY_TYPES.map((value) => ({ value, label: tTypes(value) }));
  const levelOptions = EDUCATION_LEVELS.map((value) => ({ value, label: tLevels(value) }));

  return (
    <form action={action} className="space-y-8">
      <input type="hidden" name="locale" defaultValue={locale} />
      <input type="hidden" name="theme" defaultValue={profile.theme} />
      <input type="hidden" name="preferred_locale" defaultValue={profile.preferred_locale} />
      <input type="hidden" name="date_of_birth" defaultValue={profile.date_of_birth ?? ''} />
      <input type="hidden" name="citizenship" defaultValue={profile.citizenship} />
      <input type="hidden" name="graduation_year" defaultValue={profile.graduation_year ?? ''} />
      {profile.interested_regions.map((region) => (
        <input key={region} type="hidden" name="interested_regions" value={region} />
      ))}

      <div>
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-bold text-foreground">{t('progress')}</p>
          <p className="tabular-nums text-sm text-muted-foreground">
            {t('step', { current: step + 1, total: 3 })}
          </p>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-brand-50">
          <div
            className="h-full rounded-full bg-brand-500 transition-[width] duration-200"
            style={{ width: `${((step + 1) / 3) * 100}%` }}
          />
        </div>
      </div>

      <section className={step === 0 ? 'space-y-4' : 'hidden'}>
        <h2 className="text-xl font-extrabold tracking-tight text-foreground">{t('step1Title')}</h2>
        <p className="text-sm text-muted-foreground">{t('step1Hint')}</p>

        <div>
          <label htmlFor="onboarding-name" className="mb-1.5 block text-sm font-semibold">
            {tProfile('fullName')}
          </label>
          <Input
            id="onboarding-name"
            name="full_name"
            defaultValue={profile.full_name ?? ''}
            maxLength={120}
          />
        </div>

        <div>
          <label htmlFor="onboarding-level" className="mb-1.5 block text-sm font-semibold">
            {tProfile('educationLevel')}
          </label>
          <select
            id="onboarding-level"
            name="education_level"
            defaultValue={profile.education_level ?? ''}
            className="h-12 w-full rounded-md border border-input bg-card px-3 text-base text-foreground"
          >
            <option value="" />
            {levelOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="onboarding-university" className="mb-1.5 block text-sm font-semibold">
            {tProfile('university')}
          </label>
          <Input
            id="onboarding-university"
            name="university"
            defaultValue={profile.university ?? ''}
            maxLength={160}
          />
        </div>
      </section>

      <section className={step === 1 ? 'space-y-5' : 'hidden'}>
        <h2 className="text-xl font-extrabold tracking-tight text-foreground">{t('step2Title')}</h2>
        <p className="text-sm text-muted-foreground">{t('step2Hint')}</p>

        <CheckboxGroup
          name="fields_of_study"
          options={fieldOptions}
          selected={profile.fields_of_study}
          columns={3}
          legend={tProfile('fields')}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="onboarding-gpa" className="mb-1.5 block text-sm font-semibold">
              {tProfile('gpa')}
            </label>
            <Input
              id="onboarding-gpa"
              name="gpa"
              type="number"
              step="0.01"
              min={0}
              defaultValue={profile.gpa ?? ''}
            />
          </div>
          <div>
            <label htmlFor="onboarding-gpa-scale" className="mb-1.5 block text-sm font-semibold">
              {tProfile('gpaScale')}
            </label>
            <select
              id="onboarding-gpa-scale"
              name="gpa_scale"
              defaultValue={profile.gpa_scale ?? ''}
              className="h-12 w-full rounded-md border border-input bg-card px-3 text-base text-foreground"
            >
              <option value="" />
              <option value="4">4.0</option>
              <option value="5">5.0</option>
              <option value="100">100</option>
            </select>
          </div>
        </div>

        <div>
          <p className="mb-2 text-sm font-bold text-foreground">{tProfile('languages')}</p>
          <CertificatesField initial={certificatesOf(profile)} />
        </div>
      </section>

      <section className={step === 2 ? 'space-y-5' : 'hidden'}>
        <h2 className="text-xl font-extrabold tracking-tight text-foreground">{t('step3Title')}</h2>
        <p className="text-sm text-muted-foreground">{t('step3Hint')}</p>

        <CheckboxGroup
          name="interested_types"
          options={typeOptions}
          selected={profile.interested_types}
          columns={2}
          legend={tProfile('types')}
        />
        <CheckboxGroup
          name="interested_countries"
          options={countryOptions}
          selected={profile.interested_countries}
          columns={3}
          legend={tProfile('countries')}
        />

        <div className="max-w-xs">
          <label htmlFor="onboarding-funding" className="mb-1.5 block text-sm font-semibold">
            {tProfile('fundingNeed')}
          </label>
          <select
            id="onboarding-funding"
            name="funding_need"
            defaultValue={profile.funding_need}
            className="h-12 w-full rounded-md border border-input bg-card px-3 text-base text-foreground"
          >
            <option value="must_be_fully_funded">{tProfile('funding.must_be_fully_funded')}</option>
            <option value="partial_ok">{tProfile('funding.partial_ok')}</option>
            <option value="any">{tProfile('funding.any')}</option>
          </select>
        </div>
      </section>

      {state.error ? (
        <p
          role="alert"
          className="rounded-md bg-destructive/10 p-3 text-sm font-semibold text-destructive"
        >
          {t('error')}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        {step > 0 ? (
          <Button type="button" variant="ghost" onClick={() => setStep((value) => value - 1)}>
            {t('back')}
          </Button>
        ) : null}

        {step < 2 ? (
          <Button type="button" onClick={() => setStep((value) => value + 1)}>
            {t('next')}
          </Button>
        ) : (
          <Button type="submit" disabled={pending}>
            {t('finish')}
          </Button>
        )}

        <Button type="submit" variant="ghost" disabled={pending}>
          {t('skip')}
        </Button>
      </div>
    </form>
  );
}

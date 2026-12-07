'use client';

import { useTranslations } from 'next-intl';
import { useActionState, useEffect } from 'react';

import {
  CertificatesField,
  type LanguageCertificate,
} from '@/components/profile/certificates-field';
import { CheckboxGroup } from '@/components/profile/checkbox-group';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { Tables } from '@/lib/database.types';
import { useRouter } from '@/lib/i18n/navigation';
import { OPPORTUNITY_TYPES } from '@/lib/opportunity/types';
import { updateProfileAction, type ProfileState } from '@/lib/profile/actions';
import { COUNTRY_CODES } from '@/lib/profile/options';
import { useCountryOptions } from '@/lib/profile/use-country-options';
import { EDUCATION_LEVELS, FIELDS_OF_STUDY, REGIONS } from '@/lib/validation/taxonomy';

const initialState: ProfileState = {};

function certificatesOf(profile: Tables<'profiles'>): LanguageCertificate[] {
  return Array.isArray(profile.language_certificates)
    ? (profile.language_certificates as unknown as LanguageCertificate[])
    : [];
}

export function ProfileForm({ locale, profile }: { locale: string; profile: Tables<'profiles'> }) {
  const t = useTranslations('profile');
  const tLevels = useTranslations('educationLevels');
  const tFields = useTranslations('fieldsOfStudy');
  const tRegions = useTranslations('regions');
  const tTypes = useTranslations('types');
  const router = useRouter();
  const [state, action, pending] = useActionState(updateProfileAction, initialState);

  useEffect(() => {
    if (state.ok) router.refresh();
  }, [state.ok, router]);

  const countryCodes = [
    ...new Set([...COUNTRY_CODES, ...profile.interested_countries, profile.citizenship]),
  ];
  const countryOptions = useCountryOptions(locale, countryCodes);
  const fieldOptions = FIELDS_OF_STUDY.map((value) => ({ value, label: tFields(value) }));
  const typeOptions = OPPORTUNITY_TYPES.map((value) => ({ value, label: tTypes(value) }));
  const regionOptions = REGIONS.map((value) => ({ value, label: tRegions(value) }));
  const levelOptions = EDUCATION_LEVELS.map((value) => ({ value, label: tLevels(value) }));

  return (
    <form action={action} className="space-y-10">
      <input type="hidden" name="locale" defaultValue={locale} />
      <input type="hidden" name="theme" defaultValue={profile.theme} />
      <input type="hidden" name="preferred_locale" defaultValue={profile.preferred_locale} />

      <section>
        <h2 className="text-xl font-extrabold tracking-tight text-foreground">{t('personal')}</h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="full_name" className="mb-1.5 block text-sm font-semibold">
              {t('fullName')}
            </label>
            <Input
              id="full_name"
              name="full_name"
              defaultValue={profile.full_name ?? ''}
              maxLength={120}
            />
          </div>

          <div>
            <label htmlFor="date_of_birth" className="mb-1.5 block text-sm font-semibold">
              {t('dateOfBirth')}
            </label>
            <Input
              id="date_of_birth"
              name="date_of_birth"
              type="date"
              defaultValue={profile.date_of_birth ?? ''}
            />
          </div>

          <div>
            <label htmlFor="citizenship" className="mb-1.5 block text-sm font-semibold">
              {t('citizenship')}
            </label>
            <select
              id="citizenship"
              name="citizenship"
              defaultValue={profile.citizenship}
              className="h-12 w-full rounded-md border border-input bg-card px-3 text-base text-foreground"
            >
              {countryOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="education_level" className="mb-1.5 block text-sm font-semibold">
              {t('educationLevel')}
            </label>
            <select
              id="education_level"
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

          <div className="sm:col-span-2">
            <label htmlFor="university" className="mb-1.5 block text-sm font-semibold">
              {t('university')}
            </label>
            <Input
              id="university"
              name="university"
              defaultValue={profile.university ?? ''}
              maxLength={160}
            />
          </div>
        </div>
      </section>

      <section>
        <h2 className="text-xl font-extrabold tracking-tight text-foreground">{t('study')}</h2>
        <div className="mt-4 space-y-5">
          <CheckboxGroup
            name="fields_of_study"
            options={fieldOptions}
            selected={profile.fields_of_study}
            columns={3}
            legend={t('fields')}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="gpa" className="mb-1.5 block text-sm font-semibold">
                {t('gpa')}
              </label>
              <Input
                id="gpa"
                name="gpa"
                type="number"
                step="0.01"
                min={0}
                defaultValue={profile.gpa ?? ''}
              />
            </div>
            <div>
              <label htmlFor="gpa_scale" className="mb-1.5 block text-sm font-semibold">
                {t('gpaScale')}
              </label>
              <select
                id="gpa_scale"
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
            <div>
              <label htmlFor="graduation_year" className="mb-1.5 block text-sm font-semibold">
                {t('graduationYear')}
              </label>
              <Input
                id="graduation_year"
                name="graduation_year"
                type="number"
                min={1950}
                max={2100}
                defaultValue={profile.graduation_year ?? ''}
              />
            </div>
          </div>
        </div>
      </section>

      <section>
        <h2 className="text-xl font-extrabold tracking-tight text-foreground">{t('languages')}</h2>
        <div className="mt-4">
          <CertificatesField initial={certificatesOf(profile)} />
        </div>
      </section>

      <section>
        <h2 className="text-xl font-extrabold tracking-tight text-foreground">{t('interests')}</h2>
        <div className="mt-4 space-y-5">
          <CheckboxGroup
            name="interested_types"
            options={typeOptions}
            selected={profile.interested_types}
            columns={2}
            legend={t('types')}
          />
          <CheckboxGroup
            name="interested_regions"
            options={regionOptions}
            selected={profile.interested_regions}
            columns={2}
            legend={t('regions')}
          />
          <CheckboxGroup
            name="interested_countries"
            options={countryOptions}
            selected={profile.interested_countries}
            columns={3}
            legend={t('countries')}
          />

          <div className="max-w-xs">
            <label htmlFor="funding_need" className="mb-1.5 block text-sm font-semibold">
              {t('fundingNeed')}
            </label>
            <select
              id="funding_need"
              name="funding_need"
              defaultValue={profile.funding_need}
              className="h-12 w-full rounded-md border border-input bg-card px-3 text-base text-foreground"
            >
              <option value="must_be_fully_funded">{t('funding.must_be_fully_funded')}</option>
              <option value="partial_ok">{t('funding.partial_ok')}</option>
              <option value="any">{t('funding.any')}</option>
            </select>
          </div>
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
      {state.ok ? (
        <p
          role="status"
          className="rounded-md bg-success-bg p-3 text-sm font-semibold text-success"
        >
          {t('saved')}
        </p>
      ) : null}

      <Button type="submit" size="lg" disabled={pending}>
        {t('save')}
      </Button>
    </form>
  );
}

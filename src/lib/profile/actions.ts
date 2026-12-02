'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

import { profileInputSchema } from '@/lib/validation/profile';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export type ProfileState = {
  ok?: boolean;
  error?: 'invalid_input' | 'save_failed' | 'not_authenticated';
};

function text(formData: FormData, key: string): string | null {
  const value = formData.get(key);
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
}

function numberOrNull(formData: FormData, key: string): number | null {
  const value = text(formData, key);
  if (value === null) return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function list(formData: FormData, key: string): string[] {
  return formData
    .getAll(key)
    .filter((value): value is string => typeof value === 'string' && value.length > 0);
}

function certificates(formData: FormData): unknown {
  try {
    return JSON.parse(String(formData.get('language_certificates') ?? '[]'));
  } catch {
    return [];
  }
}

async function parseProfile(formData: FormData) {
  return profileInputSchema.safeParse({
    full_name: text(formData, 'full_name'),
    date_of_birth: text(formData, 'date_of_birth'),
    citizenship: text(formData, 'citizenship'),
    education_level: text(formData, 'education_level'),
    university: text(formData, 'university'),
    fields_of_study: list(formData, 'fields_of_study'),
    gpa: numberOrNull(formData, 'gpa'),
    gpa_scale: numberOrNull(formData, 'gpa_scale'),
    graduation_year: numberOrNull(formData, 'graduation_year'),
    language_certificates: certificates(formData),
    interested_types: list(formData, 'interested_types'),
    interested_countries: list(formData, 'interested_countries'),
    interested_regions: list(formData, 'interested_regions'),
    funding_need: text(formData, 'funding_need') ?? 'any',
    preferred_locale: text(formData, 'preferred_locale') ?? 'uz',
    theme: text(formData, 'theme') ?? 'system',
  });
}

export async function updateProfileAction(
  _state: ProfileState,
  formData: FormData,
): Promise<ProfileState> {
  const locale = String(formData.get('locale') ?? 'uz');
  const parsed = await parseProfile(formData);
  if (!parsed.success) return { error: 'invalid_input' };

  const supabase = await createSupabaseServerClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { error: 'not_authenticated' };

  const { error } = await supabase
    .from('profiles')
    .update({
      full_name: parsed.data.full_name ?? null,
      date_of_birth: parsed.data.date_of_birth ?? null,
      citizenship: parsed.data.citizenship ?? 'UZ',
      education_level: parsed.data.education_level ?? null,
      university: parsed.data.university ?? null,
      fields_of_study: parsed.data.fields_of_study,
      gpa: parsed.data.gpa ?? null,
      gpa_scale: parsed.data.gpa_scale ?? null,
      graduation_year: parsed.data.graduation_year ?? null,
      language_certificates: parsed.data.language_certificates,
      interested_types: parsed.data.interested_types,
      interested_countries: parsed.data.interested_countries,
      interested_regions: parsed.data.interested_regions,
      funding_need: parsed.data.funding_need,
      preferred_locale: parsed.data.preferred_locale,
      theme: parsed.data.theme,
    })
    .eq('user_id', auth.user.id);

  if (error) return { error: 'save_failed' };

  revalidatePath(`/${locale}/profile`);
  revalidatePath(`/${locale}/onboarding`);
  return { ok: true };
}

export async function saveOnboardingAction(
  _state: ProfileState,
  formData: FormData,
): Promise<ProfileState> {
  const locale = String(formData.get('locale') ?? 'uz');
  const parsed = await parseProfile(formData);
  if (!parsed.success) return { error: 'invalid_input' };

  const supabase = await createSupabaseServerClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { error: 'not_authenticated' };

  const { error } = await supabase
    .from('profiles')
    .update({
      full_name: parsed.data.full_name ?? null,
      date_of_birth: parsed.data.date_of_birth ?? null,
      citizenship: parsed.data.citizenship ?? 'UZ',
      education_level: parsed.data.education_level ?? null,
      university: parsed.data.university ?? null,
      fields_of_study: parsed.data.fields_of_study,
      gpa: parsed.data.gpa ?? null,
      gpa_scale: parsed.data.gpa_scale ?? null,
      graduation_year: parsed.data.graduation_year ?? null,
      language_certificates: parsed.data.language_certificates,
      interested_types: parsed.data.interested_types,
      interested_countries: parsed.data.interested_countries,
      interested_regions: parsed.data.interested_regions,
      funding_need: parsed.data.funding_need,
      preferred_locale: parsed.data.preferred_locale,
      theme: parsed.data.theme,
      onboarding_completed_at: new Date().toISOString(),
    })
    .eq('user_id', auth.user.id);

  if (error) return { error: 'save_failed' };

  revalidatePath(`/${locale}/profile`);
  redirect(`/${locale}/profile`);
}

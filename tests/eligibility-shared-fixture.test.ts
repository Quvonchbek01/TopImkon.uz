import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { Json } from '@/lib/database.types';
import { checkEligibility, type EligibilityResult } from '@/lib/eligibility/check-eligibility';
import { ELIGIBILITY_FIXTURES } from '@/lib/eligibility/fixtures';
import type { SearchResult } from '@/lib/search/types';

/**
 * Shared-fixture test (ARCHITECTURE.md section 7): the SQL coarse pre-filter
 * behind "Only what I am eligible for" must never drop a (profile,
 * opportunity) pair that the TypeScript `checkEligibility` marks `eligible` or
 * `likely`. It may keep extra pairs.
 *
 * For each fixture we write one published listing and one profile row, then
 * run the search RPC with `eligible_only` and assert the fixture listing is
 * still present whenever TypeScript says eligible/likely.
 */

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const hasDatabase = Boolean(url && anonKey && serviceKey);

const PASSWORD = 'Test-password-123!';

const admin = hasDatabase
  ? createClient(url!, serviceKey!, { auth: { persistSession: false, autoRefreshToken: false } })
  : null;

function todayString(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Tashkent' });
}

function addDays(date: string, days: number): string {
  const ms = new Date(`${date}T00:00:00Z`).getTime() + days * 86_400_000;
  return new Date(ms).toISOString().slice(0, 10);
}

describe.skipIf(!hasDatabase)('eligibility shared fixtures (SQL pre-filter vs TypeScript)', () => {
  const suffix = crypto.randomUUID();
  const today = todayString();
  let userId = '';
  let organizationId = '';
  let userClient: SupabaseClient | null = null;

  beforeAll(async () => {
    const organization = await admin!
      .from('organizations')
      .insert({ name: `Eligibility fixtures ${suffix}` })
      .select('id')
      .single();
    if (organization.error || !organization.data) {
      throw new Error(`organization failed: ${organization.error.message}`);
    }
    organizationId = organization.data.id;

    const created = await admin!.auth.admin.createUser({
      email: `eligibility-${suffix}@example.com`,
      password: PASSWORD,
      email_confirm: true,
    });
    if (created.error) {
      throw new Error(`user failed: ${created.error.message}`);
    }
    if (!created.data.user) {
      throw new Error('user failed: no user returned');
    }
    userId = created.data.user.id;

    userClient = createClient(url!, anonKey!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const signIn = await userClient.auth.signInWithPassword({
      email: `eligibility-${suffix}@example.com`,
      password: PASSWORD,
    });
    if (signIn.error) throw new Error(`sign-in failed: ${signIn.error.message}`);
  });

  afterAll(async () => {
    if (!hasDatabase) return;
    if (organizationId) {
      await admin!.from('opportunities').delete().eq('organization_id', organizationId);
      await admin!.from('organizations').delete().eq('id', organizationId);
    }
    if (userId) await admin!.auth.admin.deleteUser(userId);
  });

  it('keeps every TypeScript eligible or likely pair in the SQL pre-filter', async () => {
    // 1. Write all fixture listings up front so each search sees every row.
    const slugs: string[] = [];
    for (let index = 0; index < ELIGIBILITY_FIXTURES.length; index += 1) {
      const fixture = ELIGIBILITY_FIXTURES[index]!;
      const { deadlineOffsetDays, ...rest } = fixture.opportunity;
      const slug = `elig-fixture-${suffix}-${index}`;
      slugs.push(slug);

      const { error } = await admin!.from('opportunities').insert({
        slug,
        organization_id: organizationId,
        type: 'scholarship_master',
        country: 'UZ',
        region: 'central_asia',
        city: 'Tashkent',
        funding_type: 'fully_funded',
        status: 'published',
        deadline_type: rest.deadline_type ?? 'unknown',
        deadline_date: deadlineOffsetDays === undefined ? null : addDays(today, deadlineOffsetDays),
        education_levels: rest.education_levels ?? [],
        fields_of_study: rest.fields_of_study ?? [],
        nationality_rule: rest.nationality_rule ?? 'open_to_all',
        nationality_countries: rest.nationality_countries ?? [],
        language_requirements: (rest.language_requirements ?? []) as Json,
        min_gpa: rest.min_gpa ?? null,
        gpa_scale: rest.gpa_scale ?? null,
        age_min: rest.age_min ?? null,
        age_max: rest.age_max ?? null,
        application_url: 'https://example.org/apply',
        source_url: 'https://example.org/source',
      });
      if (error) throw new Error(`listing ${slug} failed: ${error.message}`);
    }

    // 2. For each fixture: set the profile, run the search, compare.
    for (let index = 0; index < ELIGIBILITY_FIXTURES.length; index += 1) {
      const fixture = ELIGIBILITY_FIXTURES[index]!;
      const slug = `elig-fixture-${suffix}-${index}`;
      const profile = (fixture.profile ?? {}) as Record<string, unknown>;

      // 2a. TypeScript verdict.
      const { deadlineOffsetDays, ...rest } = fixture.opportunity;
      const opportunity = {
        ...rest,
        deadline_date: deadlineOffsetDays === undefined ? null : addDays(today, deadlineOffsetDays),
      } as never;
      const tsResult: EligibilityResult = checkEligibility({
        profile: profile as never,
        opportunity,
        today,
      });

      // 2b. Set the profile row the pre-filter reads.
      const { error: profileError } = await admin!.from('profiles').upsert({
        user_id: userId,
        education_level: (profile.education_level as string) ?? null,
        citizenship: (profile.citizenship as string) ?? 'UZ',
      });
      if (profileError) throw new Error(`profile ${fixture.name} failed: ${profileError.message}`);

      // 2c. SQL pre-filter verdict via the search RPC.
      const { data, error } = await userClient!.rpc('search_opportunities', {
        params: { eligible_only: true, sort: 'deadline', limit: 100 } as Json,
      });
      if (error) throw new Error(`search ${fixture.name} failed: ${error.message}`);
      const returnedSlugs = (data as unknown as SearchResult).rows.map((row) => row.slug);

      if (tsResult.status !== 'not_eligible') {
        expect(
          returnedSlugs.includes(slug),
          `fixture "${fixture.name}" (TypeScript: ${tsResult.status}) was dropped by the SQL pre-filter`,
        ).toBe(true);
      }
      // A not_eligible pair may be kept by the permissive pre-filter, so there
      // is nothing to assert in that branch.
    }
  });
});

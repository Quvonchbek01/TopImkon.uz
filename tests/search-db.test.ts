import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { Json } from '@/lib/database.types';
import type { SearchCursor, SearchHit, SearchResult } from '@/lib/search/types';

/**
 * SQL fixture tests for Stage 5 search (PROJECT_SPEC.md section 8,
 * ARCHITECTURE.md section 6). The suite uses the local Supabase stack and is
 * skipped when `.env.local` is missing, like `db.test.ts`.
 *
 * The seed data supplies realistic rows: 40 demo listings, including one
 * closed-within-grace listing and one archived listing. The suite only adds a
 * few rows to prove that trigger-maintained search text works end to end.
 */

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const hasDatabase = Boolean(url && anonKey && serviceKey);

const PASSWORD = 'Test-password-123!';

const admin = hasDatabase
  ? createClient(url!, serviceKey!, { auth: { persistSession: false, autoRefreshToken: false } })
  : null;
const guest = hasDatabase
  ? createClient(url!, anonKey!, { auth: { persistSession: false, autoRefreshToken: false } })
  : null;

type SearchParams = Record<string, unknown>;

async function search(client: SupabaseClient, params: SearchParams): Promise<SearchResult> {
  const { data, error } = await client.rpc('search_opportunities', {
    params: params as Json,
  });
  if (error) throw new Error(`search_opportunities failed: ${error.message}`);
  return data as unknown as SearchResult;
}

function slugs(result: SearchResult): string[] {
  return result.rows.map((row) => row.slug);
}

function page(
  client: SupabaseClient,
  params: SearchParams,
  limit: number,
  cursor: SearchCursor | null,
) {
  return search(client, cursor ? { ...params, limit, cursor } : { ...params, limit });
}

describe.skipIf(!hasDatabase)('search backend (SQL fixtures)', () => {
  const suffix = crypto.randomUUID();
  const fixtureSlug = `search-fixture-${suffix}`;
  const fixtureOrg = `Search Fixture Washington College ${suffix}`;
  let fixtureOrgId = '';
  let fixtureId = '';
  let userClient: SupabaseClient | null = null;
  let userId = '';
  let saverId = '';

  beforeAll(async () => {
    const organization = await admin!
      .from('organizations')
      .insert({ name: fixtureOrg, website: 'https://example.org/washington' })
      .select('id')
      .single();
    if (organization.error || !organization.data) {
      throw new Error(`fixture organization failed: ${organization.error?.message}`);
    }
    fixtureOrgId = organization.data.id;

    const opportunity = await admin!
      .from('opportunities')
      .insert({
        slug: fixtureSlug,
        organization_id: fixtureOrgId,
        type: 'fellowship',
        country: 'US',
        region: 'north_america',
        city: 'Seattle',
        funding_type: 'fully_funded',
        deadline_type: 'unknown',
        education_levels: ['master'],
        fields_of_study: ['natural_sciences'],
        application_url: 'https://example.org/apply',
        source_url: 'https://example.org/source',
        is_verified: true,
        last_verified_at: new Date().toISOString(),
        status: 'published',
      })
      .select('id')
      .single();
    if (opportunity.error || !opportunity.data) {
      throw new Error(`fixture opportunity failed: ${opportunity.error?.message}`);
    }
    fixtureId = opportunity.data.id;

    const translation = await admin!.from('opportunity_translations').insert({
      opportunity_id: fixtureId,
      locale: 'en',
      title: 'Cambridge Research Fellowship',
      short_summary: 'A fully funded research stay for master graduates.',
      description_md: 'Research stay fixture.',
      benefits: 'Tuition and a monthly grant.',
      how_to_apply: 'Apply online.',
    });
    if (translation.error) {
      throw new Error(`fixture translation failed: ${translation.error.message}`);
    }

    const created = await admin!.auth.admin.createUser({
      email: `search-${suffix}@example.com`,
      password: PASSWORD,
      email_confirm: true,
    });
    if (created.error || !created.data.user) {
      throw new Error(`fixture user failed: ${created.error?.message}`);
    }
    userId = created.data.user.id;

    // Stage 8 cleaned the local database, so the "most saved" sort needs at
    // least one save to prove the ordering; it also exercises saves_count.
    await admin!.auth.admin
      .createUser({
        email: `search-saver-${suffix}@example.com`,
        password: PASSWORD,
        email_confirm: true,
      })
      .then(async (saver) => {
        if (saver.error || !saver.data.user) {
          throw new Error(`saver user failed: ${saver.error?.message}`);
        }
        saverId = saver.data.user.id;
        const save = await admin!
          .from('saved_opportunities')
          .insert({ user_id: saver.data.user.id, opportunity_id: fixtureId });
        if (save.error) throw new Error(`fixture save failed: ${save.error.message}`);
      });

    await admin!
      .from('profiles')
      .update({ education_level: 'bachelor', citizenship: 'UZ' })
      .eq('user_id', userId);

    userClient = createClient(url!, anonKey!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const signIn = await userClient.auth.signInWithPassword({
      email: `search-${suffix}@example.com`,
      password: PASSWORD,
    });
    if (signIn.error) throw new Error(`fixture sign-in failed: ${signIn.error.message}`);
  });

  afterAll(async () => {
    if (!hasDatabase) return;

    if (fixtureOrgId) {
      await admin!.from('opportunities').delete().eq('organization_id', fixtureOrgId);
      await admin!.from('organizations').delete().eq('id', fixtureOrgId);
    }
    if (userId) await admin!.auth.admin.deleteUser(userId);
    if (saverId) {
      await admin!.from('saved_opportunities').delete().eq('user_id', saverId);
      await admin!.auth.admin.deleteUser(saverId);
    }
  });

  it('backfills search text for every seeded listing', async () => {
    const { count, error } = await admin!
      .from('opportunities')
      .select('id', { count: 'exact', head: true })
      .is('search_text', null);

    expect(error).toBeNull();
    expect(count).toBe(0);
  });

  describe('normalize_uz', () => {
    async function normalize(value: string) {
      const { data, error } = await admin!.rpc('normalize_uz', { value });
      if (error) throw new Error(error.message);
      return data as string;
    }

    async function key(value: string) {
      const { data, error } = await admin!.rpc('search_key', { value });
      if (error) throw new Error(error.message);
      return data as string;
    }

    it('maps ishchi and işçi to the same indexed form', async () => {
      expect(await normalize('ishchi')).toBe('işçi');
      expect(await normalize('işçi')).toBe('işçi');
      expect(await key('ishchi')).toBe('isci');
      expect(await key('işçi')).toBe('isci');
    });

    it('folds both apostrophes in mas’ul', async () => {
      expect(await normalize('mas’ul')).toBe("mas'ul");
      expect(await key('mas’ul')).toBe('masul');
      expect(await key("mas'ul")).toBe('masul');
    });

    it('does not turn ng into ñ and keeps foreign names stable', async () => {
      expect(await normalize('ng')).toBe('ng');
      expect(await normalize('Washington')).toBe('waşington');
      expect(await normalize('Washington')).not.toContain('ñ');
      expect(await normalize('Cambridge')).toBe('cambridge');
      expect(await key('Washington')).toBe('wasington');
    });

    it('maps every Uzbek alphabet variant to one key', async () => {
      const variants = ['özbekiston', 'oʻzbekiston', "o'zbekiston", 'o‘zbekiston', 'ozbekiston'];
      const keys = await Promise.all(variants.map((variant) => key(variant)));
      expect(new Set(keys)).toEqual(new Set(['ozbekiston']));
    });
  });

  describe('full-text search', () => {
    it('matches the Washington fixture through title, organization and English text', async () => {
      for (const q of ['Washington', 'wasington', 'Cambridge']) {
        const result = await search(guest!, { q, limit: 20 });
        expect(slugs(result)).toContain(fixtureSlug);
      }
    });

    it('tolerates the typos "scolarship" and "stipendya"', async () => {
      const scholarship = await search(guest!, { q: 'scolarship', limit: 20 });
      expect(scholarship.total).toBeGreaterThan(0);
      expect(slugs(scholarship).some((slug) => slug.includes('scholarship'))).toBe(true);

      const stipend = await search(guest!, { q: 'stipendya', limit: 20 });
      expect(stipend.total).toBeGreaterThan(0);
    });

    it('returns the same results for every Uzbek alphabet spelling', async () => {
      const variants = ['özbekiston', 'oʻzbekiston', "o'zbekiston", 'ozbekiston'];
      const results = await Promise.all(
        variants.map((q) => search(guest!, { q, limit: 50, sort: 'newest' })),
      );

      const [first, ...rest] = results;
      if (!first) throw new Error('expected at least one result');
      const expected = first.rows.map((row) => row.id).sort();
      for (const result of rest) {
        expect(result.rows.map((row) => row.id).sort()).toEqual(expected);
      }
      expect(first.total).toBeGreaterThan(0);
    });
  });

  describe('lifecycle', () => {
    it('hides a closed listing by default and shows it on request', async () => {
      const hidden = await search(guest!, { q: 'warsaw', limit: 20 });
      expect(slugs(hidden)).not.toContain('demo-warsaw-data-summer-school');

      const shown = await search(guest!, { q: 'warsaw', include_closed: true, limit: 20 });
      expect(slugs(shown)).toContain('demo-warsaw-data-summer-school');
    });

    it('never returns an archived listing, even with include_closed', async () => {
      for (const params of [
        { q: 'intentionally expired', limit: 50 },
        { q: 'intentionally expired', include_closed: true, limit: 50 },
        { q: 'Rhein', include_closed: true, limit: 50 },
      ]) {
        const result = await search(guest!, params);
        expect(slugs(result)).not.toContain('demo-expired-bachelor-scholarship');
      }
    });
  });

  describe('filters', () => {
    it('applies the type filter', async () => {
      const result = await search(guest!, { types: ['internship'], limit: 50 });
      expect(result.total).toBeGreaterThan(0);
      expect(result.rows.every((row) => row.type === 'internship')).toBe(true);
    });

    it('applies education level, field and funding filters', async () => {
      const result = await search(guest!, {
        education_levels: ['bachelor'],
        fields: ['engineering'],
        funding: ['fully_funded'],
        limit: 50,
      });

      for (const row of result.rows) {
        expect(row.funding_type).toBe('fully_funded');
        expect(row.education_levels.length === 0 || row.education_levels.includes('bachelor')).toBe(
          true,
        );
        expect(
          row.fields_of_study.length === 0 ||
            row.fields_of_study.includes('any_field') ||
            row.fields_of_study.includes('engineering'),
        ).toBe(true);
      }
    });

    it('applies country, region and mode filters', async () => {
      const country = await search(guest!, { countries: ['DE'], limit: 50 });
      expect(country.rows.every((row) => row.country === 'DE')).toBe(true);

      const region = await search(guest!, { regions: ['online'], limit: 50 });
      expect(region.rows.every((row) => row.region === 'online')).toBe(true);

      const remote = await search(guest!, { modes: ['remote'], limit: 50 });
      expect(remote.rows.every((row) => row.is_remote)).toBe(true);

      const onsite = await search(guest!, { modes: ['onsite'], limit: 50 });
      expect(onsite.rows.every((row) => !row.is_remote && !row.is_hybrid)).toBe(true);
    });

    it('applies deadline presets and a custom range', async () => {
      const week = await search(guest!, { deadline: 'week', limit: 50 });
      expect(week.rows.every((row) => row.deadline_type === 'fixed')).toBe(true);

      const rolling = await search(guest!, { deadline: 'rolling', limit: 50 });
      expect(rolling.rows.length).toBeGreaterThan(0);
      expect(rolling.rows.every((row) => row.deadline_type === 'rolling')).toBe(true);

      const custom = await search(guest!, {
        deadline: 'custom',
        deadline_from: '2026-01-01',
        deadline_to: '2030-01-01',
        limit: 50,
      });
      expect(custom.rows.every((row) => row.deadline_type === 'fixed')).toBe(true);
    });

    it('applies the language test and score filters', async () => {
      const ielts = await search(guest!, {
        language_test: 'ielts',
        language_score: 7,
        limit: 50,
      });

      expect(ielts.total).toBeGreaterThan(0);
      for (const row of ielts.rows) {
        if (!entrySatisfies(row, 'ielts', 7)) {
          throw new Error(`unexpected row without a reachable IELTS requirement: ${row.slug}`);
        }
      }

      const none = await search(guest!, { language_test: 'none', limit: 50 });
      for (const row of none.rows) {
        if (!entrySatisfies(row, 'none')) {
          throw new Error(`unexpected row for the no-test filter: ${row.slug}`);
        }
      }
    });

    it('applies the verified filter', async () => {
      const result = await search(guest!, { verified_only: true, limit: 50 });
      expect(result.rows.length).toBeGreaterThan(0);
      expect(result.rows.every((row) => row.is_verified)).toBe(true);
    });
  });

  describe('eligibility pre-filter', () => {
    it('keeps a bachelor UZ user eligible for a UZ-only listing and drops master-only rows', async () => {
      const result = await search(userClient!, { eligible_only: true, limit: 50 });

      expect(result.total).toBeGreaterThan(0);
      expect(slugs(result)).toContain('demo-uzbekistan-government-masters');
      expect(slugs(result)).not.toContain('demo-albion-phd-scholarship');

      for (const row of result.rows) {
        expect(row.education_levels.length === 0 || row.education_levels.includes('bachelor')).toBe(
          true,
        );
      }
    });

    it('stays permissive for guests without a profile', async () => {
      const all = await search(guest!, { limit: 50 });
      const eligible = await search(guest!, { eligible_only: true, limit: 50 });
      expect(eligible.total).toBe(all.total);
    });
  });

  describe('facets', () => {
    it('counts each facet with its own filter group excluded', async () => {
      const all = await search(guest!, { limit: 1 });
      const internships = await search(guest!, { types: ['internship'], limit: 1 });

      expect(internships.facets.types).toEqual(all.facets.types);
      expect(internships.total).toBeLessThan(all.total);

      const funded = await search(guest!, { funding: ['fully_funded'], limit: 1 });
      const fundedInternships = await search(guest!, {
        types: ['internship'],
        funding: ['fully_funded'],
        limit: 1,
      });

      expect(fundedInternships.facets.types).toEqual(funded.facets.types);
      expect(fundedInternships.facets.funding).toEqual(internships.facets.funding);
    });
  });

  describe('sorting and pagination', () => {
    it('sorts by soonest deadline with undated rows last', async () => {
      const result = await search(guest!, { sort: 'deadline', limit: 50 });
      const dated = result.rows.filter((row) => row.deadline_date !== null);
      const undated = result.rows.filter((row) => row.deadline_date === null);

      expect(dated.length).toBeGreaterThan(0);
      expect(undated.length).toBeGreaterThan(0);
      for (let i = 1; i < dated.length; i += 1) {
        const previous = dated[i - 1]!;
        const current = dated[i]!;
        expect(current.deadline_date! >= previous.deadline_date!).toBe(true);
      }
      expect(result.rows.indexOf(undated[0]!)).toBeGreaterThan(result.rows.indexOf(dated.at(-1)!));
    });

    it('sorts by newest and by most saved', async () => {
      const newest = await search(guest!, { sort: 'newest', limit: 50 });
      for (let i = 1; i < newest.rows.length; i += 1) {
        const previous = newest.rows[i - 1]!;
        const current = newest.rows[i]!;
        expect(current.created_at <= previous.created_at).toBe(true);
      }

      const saved = await search(guest!, { sort: 'saved', limit: 50 });
      for (let i = 1; i < saved.rows.length; i += 1) {
        const previous = saved.rows[i - 1]!;
        const current = saved.rows[i]!;
        expect(current.saves_count <= previous.saves_count).toBe(true);
      }
      expect(saved.rows[0]!.saves_count).toBeGreaterThan(0);
    });

    it('walks every page exactly once with a keyset cursor', async () => {
      const params = { q: 'scholarship', sort: 'deadline' };
      const full = await search(guest!, { ...params, limit: 50 });

      const seen: string[] = [];
      let cursor: SearchCursor | null = null;
      let pages = 0;
      do {
        const current = await page(guest!, params, 3, cursor);
        seen.push(...slugs(current));
        cursor = current.next_cursor;
        pages += 1;
        expect(pages).toBeLessThan(20);
      } while (cursor);

      expect(seen).toEqual(slugs(full));
      expect(new Set(seen).size).toBe(seen.length);
      expect(seen.length).toBe(full.total);
    });
  });
});

function entrySatisfies(row: SearchHit, test: string, score?: number): boolean {
  const requirements = row.language_requirements ?? [];
  if (requirements.length === 0) return true;
  return requirements.some((requirement) => {
    if (requirement.test === 'none') return true;
    return (
      requirement.test === test && (score === undefined || (requirement.min_score ?? 0) <= score)
    );
  });
}

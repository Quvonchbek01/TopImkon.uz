import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

/**
 * Database-level tests for the Stage 2 schema and RLS.
 *
 * Start the local stack and run `npm test`:
 *   npm run supabase:start
 *   npm run db:reset
 *
 * `.env.local` supplies the URL and keys (vitest.config.ts loads it). The suite
 * is skipped when the stack is not configured, so a machine without Docker
 * still gets a green unit-test run.
 */

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const hasDatabase = Boolean(url && anonKey && serviceKey);
const PASSWORD = 'Test-password-123!';

type TestUser = { client: SupabaseClient; id: string; email: string };

type Fixtures = {
  suffix: string;
  organizationId: string;
  hiddenOrganizationId: string;
  publishedId: string;
  archivedId: string;
  draftId: string;
  holdId: string;
  nationalityIds: Record<'open' | 'onlyUz' | 'onlyDe' | 'excludedUz', string>;
};

const guest = hasDatabase
  ? createClient(url!, anonKey!, { auth: { persistSession: false, autoRefreshToken: false } })
  : null;

const admin = hasDatabase
  ? createClient(url!, serviceKey!, { auth: { persistSession: false, autoRefreshToken: false } })
  : null;

describe.skipIf(!hasDatabase)('database schema and RLS', () => {
  const users: TestUser[] = [];
  let fx: Fixtures;

  async function createUser(): Promise<TestUser> {
    const email = `db-${crypto.randomUUID()}@example.com`;
    const { data, error } = await admin!.auth.admin.createUser({
      email,
      password: PASSWORD,
      email_confirm: true,
    });
    if (error || !data.user) throw new Error(`createUser failed: ${error?.message}`);

    const client = createClient(url!, anonKey!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const signIn = await client.auth.signInWithPassword({ email, password: PASSWORD });
    if (signIn.error) throw new Error(`signIn failed: ${signIn.error.message}`);

    const user = { client, id: data.user.id, email };
    users.push(user);
    return user;
  }

  async function insertListing(overrides: Record<string, unknown> = {}) {
    const { data, error } = await admin!
      .from('opportunities')
      .insert({
        slug: `db-${crypto.randomUUID()}`,
        organization_id: fx.organizationId,
        type: 'internship',
        country: 'UZ',
        deadline_type: 'unknown',
        application_url: 'https://example.org/apply',
        source_url: 'https://example.org/source',
        status: 'published',
        ...overrides,
      })
      .select('id, status, uzbekistan_eligible')
      .single();

    if (error) throw new Error(`insertListing failed: ${error.message}`);
    return data as { id: string; status: string; uzbekistan_eligible: boolean };
  }

  beforeAll(async () => {
    const suffix = crypto.randomUUID();

    const organization = await admin!
      .from('organizations')
      .insert({ name: `DB test org ${suffix}` })
      .select('id')
      .single();
    if (organization.error || !organization.data) {
      throw new Error(`organization fixture failed: ${organization.error?.message}`);
    }

    const hiddenOrganization = await admin!
      .from('organizations')
      .insert({ name: `DB hidden org ${suffix}` })
      .select('id')
      .single();
    if (hiddenOrganization.error || !hiddenOrganization.data) {
      throw new Error(`hidden organization fixture failed: ${hiddenOrganization.error?.message}`);
    }

    fx = {
      suffix,
      organizationId: organization.data.id,
      hiddenOrganizationId: hiddenOrganization.data.id,
      publishedId: '',
      archivedId: '',
      draftId: '',
      holdId: '',
      nationalityIds: { open: '', onlyUz: '', onlyDe: '', excludedUz: '' },
    };

    fx.publishedId = (await insertListing({ status: 'published' })).id;
    fx.archivedId = (await insertListing({ status: 'archived' })).id;
    fx.draftId = (await insertListing({ status: 'draft' })).id;
    fx.holdId = (await insertListing({ status: 'reported_hold' })).id;

    fx.nationalityIds = {
      open: (await insertListing({ status: 'draft', nationality_rule: 'open_to_all' })).id,
      onlyUz: (
        await insertListing({
          status: 'draft',
          nationality_rule: 'only_listed',
          nationality_countries: ['UZ'],
        })
      ).id,
      onlyDe: (
        await insertListing({
          status: 'draft',
          nationality_rule: 'only_listed',
          nationality_countries: ['DE'],
        })
      ).id,
      excludedUz: (
        await insertListing({
          status: 'draft',
          nationality_rule: 'excluded_listed',
          nationality_countries: ['UZ'],
        })
      ).id,
    };

    await admin!.from('opportunities').insert({
      slug: `db-hidden-${suffix}`,
      organization_id: fx.hiddenOrganizationId,
      type: 'internship',
      country: 'UZ',
      deadline_type: 'unknown',
      application_url: 'https://example.org/apply',
      source_url: 'https://example.org/source',
      status: 'draft',
    });
  });

  afterAll(async () => {
    if (!fx) return;

    await admin!
      .from('opportunities')
      .delete()
      .in('organization_id', [fx.organizationId, fx.hiddenOrganizationId]);
    await admin!
      .from('organizations')
      .delete()
      .in('id', [fx.organizationId, fx.hiddenOrganizationId]);

    for (const user of users) {
      await admin!.auth.admin.deleteUser(user.id);
    }
  });

  it('shows guests published listings only', async () => {
    const { data, error } = await guest!
      .from('opportunities')
      .select('id, status')
      .eq('organization_id', fx.organizationId);

    expect(error).toBeNull();
    const statuses = new Set((data ?? []).map((row) => row.status));
    expect(statuses.has('published')).toBe(true);
    // Stage 8 (migration 0010): archived and held rows moved out of public
    // reads; staff still see them, the search RPC never returns them.
    expect(statuses.has('archived')).toBe(false);
    expect(statuses.has('draft')).toBe(false);
    expect(statuses.has('reported_hold')).toBe(false);
  });

  it('never leaks an organization that only has drafts', async () => {
    const { data, error } = await guest!
      .from('organizations')
      .select('id, name')
      .eq('id', fx.hiddenOrganizationId);

    expect(error).toBeNull();
    expect(data ?? []).toEqual([]);
  });

  it('denies guest writes and server-only tables', async () => {
    const insert = await guest!.from('opportunities').insert({
      slug: `guest-${crypto.randomUUID()}`,
      organization_id: fx.organizationId,
      type: 'internship',
      country: 'UZ',
      deadline_type: 'unknown',
      application_url: 'https://example.org/apply',
      source_url: 'https://example.org/source',
    });
    expect(insert.error?.code).toBe('42501');

    for (const table of ['admin_roles', 'audit_log'] as const) {
      const { data } = await guest!.from(table).select('*').limit(1);
      expect(data ?? []).toEqual([]);
    }

    const staff = await guest!.rpc('is_staff');
    expect(staff.error?.code).toBe('42501');
  });

  it('creates a profile with the UZ default and keeps it private', async () => {
    const owner = await createUser();
    const other = await createUser();

    const own = await owner.client.from('profiles').select('user_id, citizenship').single();
    expect(own.error).toBeNull();
    expect(own.data?.citizenship).toBe('UZ');

    const foreign = await other.client.from('profiles').select('user_id').eq('user_id', owner.id);
    expect(foreign.error).toBeNull();
    expect(foreign.data ?? []).toEqual([]);
  });

  it('keeps saved items owner-scoped', async () => {
    const owner = await createUser();
    const other = await createUser();

    const saved = await owner.client.from('saved_opportunities').insert({
      user_id: owner.id,
      opportunity_id: fx.publishedId,
    });
    expect(saved.error).toBeNull();

    const own = await owner.client.from('saved_opportunities').select('user_id');
    expect(own.data?.length).toBe(1);

    const foreign = await other.client.from('saved_opportunities').select('user_id');
    expect(foreign.data ?? []).toEqual([]);

    const spoofed = await other.client.from('saved_opportunities').insert({
      user_id: owner.id,
      opportunity_id: fx.publishedId,
    });
    expect(spoofed.error?.code).toBe('42501');
  });

  it('blocks the sixth report and the sixth suggestion in 24 hours', async () => {
    const reporter = await createUser();

    for (let index = 0; index < 5; index += 1) {
      const { error } = await reporter.client.from('reports').insert({
        user_id: reporter.id,
        opportunity_id: fx.publishedId,
        reason: 'wrong_info',
      });
      expect(error, `report ${index + 1}`).toBeNull();
    }

    const sixthReport = await reporter.client.from('reports').insert({
      user_id: reporter.id,
      opportunity_id: fx.publishedId,
      reason: 'expired',
    });
    expect(sixthReport.error?.code).toBe('23514');

    const other = await createUser();
    const hiddenReports = await other.client.from('reports').select('id');
    expect(hiddenReports.data ?? []).toEqual([]);

    const suggester = await createUser();
    for (let index = 0; index < 5; index += 1) {
      const { error } = await suggester.client.from('suggestions').insert({
        user_id: suggester.id,
        url: `https://example.org/suggest/${index}`,
      });
      expect(error, `suggestion ${index + 1}`).toBeNull();
    }

    const sixthSuggestion = await suggester.client.from('suggestions').insert({
      user_id: suggester.id,
      url: 'https://example.org/suggest/sixth',
    });
    expect(sixthSuggestion.error?.code).toBe('23514');
  });

  it('derives uzbekistan_eligible for all three nationality rules', async () => {
    const { data, error } = await admin!
      .from('opportunities')
      .select('id, uzbekistan_eligible')
      .in('id', Object.values(fx.nationalityIds));

    expect(error).toBeNull();
    const flags = new Map((data ?? []).map((row) => [row.id, row.uzbekistan_eligible]));

    expect(flags.get(fx.nationalityIds.open)).toBe(true);
    expect(flags.get(fx.nationalityIds.onlyUz)).toBe(true);
    expect(flags.get(fx.nationalityIds.onlyDe)).toBe(false);
    expect(flags.get(fx.nationalityIds.excludedUz)).toBe(false);
  });

  it('archives fixed deadlines only after seven full days', async () => {
    const isoDate = (offsetDays: number) =>
      new Date(Date.now() + offsetDays * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

    const oldListing = await insertListing({
      status: 'published',
      deadline_type: 'fixed',
      deadline_date: isoDate(-8),
    });
    const graceListing = await insertListing({
      status: 'published',
      deadline_type: 'fixed',
      deadline_date: isoDate(-3),
    });

    const { data: archivedCount, error } = await admin!.rpc('archive_expired');
    expect(error).toBeNull();
    expect(archivedCount).toBeGreaterThanOrEqual(1);

    const { data } = await admin!
      .from('opportunities')
      .select('id, status')
      .in('id', [oldListing.id, graceListing.id]);
    const statuses = new Map((data ?? []).map((row) => [row.id, row.status]));

    expect(statuses.get(oldListing.id)).toBe('archived');
    expect(statuses.get(graceListing.id)).toBe('published');
  });

  it('lets an editor write listings without making them an admin', async () => {
    const editor = await createUser();
    const plain = await createUser();

    const role = await admin!.from('admin_roles').insert({ user_id: editor.id, role: 'editor' });
    expect(role.error).toBeNull();

    const staff = await editor.client.rpc('is_staff');
    const adminOnly = await editor.client.rpc('is_admin');
    expect(staff.data).toBe(true);
    expect(adminOnly.data).toBe(false);

    const created = await editor.client.from('opportunities').insert({
      slug: `editor-${crypto.randomUUID()}`,
      organization_id: fx.organizationId,
      type: 'internship',
      country: 'UZ',
      deadline_type: 'unknown',
      application_url: 'https://example.org/apply',
      source_url: 'https://example.org/source',
      status: 'draft',
    });
    expect(created.error).toBeNull();

    const denied = await plain.client.from('opportunities').insert({
      slug: `plain-${crypto.randomUUID()}`,
      organization_id: fx.organizationId,
      type: 'internship',
      country: 'UZ',
      deadline_type: 'unknown',
      application_url: 'https://example.org/apply',
      source_url: 'https://example.org/source',
      status: 'draft',
    });
    expect(denied.error?.code).toBe('42501');
  });
});

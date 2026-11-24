import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { Database } from '@/lib/database.types';

/**
 * Row level security tests against a local Supabase instance.
 *
 * ```bash
 * npm run supabase:start
 * npm run db:reset
 * $env:NEXT_PUBLIC_SUPABASE_URL='http://127.0.0.1:54321'
 * $env:NEXT_PUBLIC_SUPABASE_ANON_KEY='<anon key>'
 * $env:SUPABASE_SERVICE_ROLE_KEY='<service role key>'
 * npm test
 * ```
 *
 * The guest suite needs only the anon key. Signed-in, cross-user and
 * draft-leakage tests need the service role key to create fixtures and test
 * users; they are skipped without it. Without any database both suites skip so
 * CI stays green on a machine that has no Docker.
 */

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const hasLocalDatabase = Boolean(url && anonKey);
const hasServiceRole = Boolean(url && serviceKey);

const PASSWORD = 'Test-password-123!';

function anonClient(): SupabaseClient<Database> {
  return createClient<Database>(url!, anonKey!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

const guest = hasLocalDatabase ? anonClient() : null;
const admin = hasServiceRole
  ? createClient<Database>(url!, serviceKey!, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
  : null;

async function publishedOpportunityId(): Promise<string> {
  const { data, error } = await guest!.from('opportunities').select('id').limit(1).single();
  if (error || !data) throw new Error(`No published opportunity in the seed: ${error?.message}`);
  return data.id;
}

describe.skipIf(!hasLocalDatabase)('RLS as a guest', () => {
  it('reads published listings only', async () => {
    const { data, error } = await guest!.from('opportunities').select('id, status').limit(10);

    expect(error).toBeNull();
    expect(data?.length ?? 0).toBeGreaterThan(0);
    expect(data?.every((row) => row.status === 'published')).toBe(true);
  });

  it('reads translations for published listings', async () => {
    const { data, error } = await guest!
      .from('opportunity_translations')
      .select('opportunity_id, locale, title')
      .limit(10);

    expect(error).toBeNull();
    expect(data?.length ?? 0).toBeGreaterThan(0);
    expect(data?.every((row) => ['uz', 'ru', 'en'].includes(row.locale))).toBe(true);
  });

  it('cannot read staff-only, server-only or owner tables', async () => {
    for (const table of [
      'admin_roles',
      'notification_queue',
      'audit_log',
      'notifications',
      'notification_settings',
      'opportunity_popularity',
      'saved_opportunities',
      'tracker_entries',
      'saved_searches',
      'dismissed_opportunities',
      'reports',
      'suggestions',
      'user_events',
    ] as const) {
      const { data } = await guest!.from(table).select('*').limit(1);
      // Either permission denied (data is null) or an RLS-filtered empty set.
      // A leaked row is the only real failure.
      expect(data ?? [], `${table} leaked rows to a guest`).toEqual([]);
    }

    // The internal delivery queue, audit log, roles and popularity table have no
    // grants at all, so guests get an explicit permission error.
    for (const table of ['admin_roles', 'notification_queue', 'audit_log', 'opportunity_popularity'] as const) {
      const { error } = await guest!.from(table).select('*').limit(1);
      expect(error, `${table} must deny guests`).not.toBeNull();
    }
  });

  it('cannot insert into user-owned tables', async () => {
    const opportunityId = await publishedOpportunityId();

    const saved = await guest!.from('saved_opportunities').insert({
      user_id: '00000000-0000-0000-0000-000000000000',
      opportunity_id: opportunityId,
    });
    expect(saved.error?.code).toBe('42501');

    const events = await guest!.from('user_events').insert({
      user_id: '00000000-0000-0000-0000-000000000000',
      opportunity_id: opportunityId,
      event: 'view',
    });
    expect(events.error?.code).toBe('42501');
  });

  it('cannot create listings', async () => {
    const { error } = await guest!.from('opportunities').insert({
      slug: 'rls-test-listing',
      type: 'internship',
      organization_id: '00000000-0000-0000-0000-000000000000',
      deadline_type: 'unknown',
      application_url: 'https://example.com/apply',
      source_url: 'https://example.com',
    });

    expect(error?.code).toBe('42501');
  });

  it('cannot call staff helpers', async () => {
    const { error } = await guest!.rpc('is_staff');
    expect(error?.code).toBe('42501');
  });

  it('can run the search RPC and get a page of results', async () => {
    const { data, error } = await guest!.rpc('search_opportunities', {
      p_params: { locale: 'en', limit: 5 },
    });

    expect(error).toBeNull();
    expect(data?.length).toBe(5);
    expect(data?.[0]?.total_count ?? 0).toBeGreaterThanOrEqual(5);
  });

  it('returns the derived Uzbekistan flag without a stored column', async () => {
    const { data, error } = await guest!.rpc('search_opportunities', {
      p_params: { locale: 'en', limit: 100 },
    });

    expect(error).toBeNull();
    expect(data?.some((row) => row.uzbekistan_eligible === true)).toBe(true);
    expect(data?.some((row) => row.uzbekistan_eligible === false)).toBe(true);
  });
});

describe.skipIf(!hasLocalDatabase || !hasServiceRole)('RLS signed-in and leakage', () => {
  type TestUser = { client: SupabaseClient<Database>; id: string; email: string };

  const users: TestUser[] = [];
  let opportunityId = '';

  async function createUser(): Promise<TestUser> {
    const client = anonClient();
    const email = `rls-${crypto.randomUUID()}@example.com`;
    const { data, error } = await client.auth.signUp({ email, password: PASSWORD });
    if (error || !data.user) throw new Error(`Could not create a test user: ${error?.message}`);

    const user = { client, id: data.user.id, email };
    users.push(user);
    return user;
  }

  beforeAll(async () => {
    opportunityId = await publishedOpportunityId();
  });

  afterAll(async () => {
    for (const user of users) {
      await admin!.auth.admin.deleteUser(user.id);
    }
  });

  it('creates a profile with unconfirmed citizenship on signup', async () => {
    const user = await createUser();
    const { data, error } = await user.client
      .from('profiles')
      .select('user_id, citizenship, full_name')
      .single();

    expect(error).toBeNull();
    expect(data?.user_id).toBe(user.id);
    expect(data?.citizenship).toBeNull();
  });

  it('keeps saved items, dismissals, tracker rows and searches private', async () => {
    const owner = await createUser();
    const other = await createUser();

    const saves = await owner.client.from('saved_opportunities').insert({
      user_id: owner.id,
      opportunity_id: opportunityId,
    });
    expect(saves.error).toBeNull();

    await owner.client.from('dismissed_opportunities').insert({
      user_id: owner.id,
      opportunity_id: opportunityId,
    });
    await owner.client.from('tracker_entries').insert({
      user_id: owner.id,
      opportunity_id: opportunityId,
      status: 'preparing',
    });
    await owner.client.from('saved_searches').insert({
      user_id: owner.id,
      name: 'RLS test search',
      filters: { types: ['internship'] },
    });

    for (const table of ['saved_opportunities', 'dismissed_opportunities', 'tracker_entries', 'saved_searches'] as const) {
      const own = await owner.client.from(table).select('user_id');
      expect(own.error, `${table} owner read`).toBeNull();
      expect(own.data?.every((row) => row.user_id === owner.id)).toBe(true);

      const foreign = await other.client.from(table).select('user_id');
      expect(foreign.error, `${table} other read`).toBeNull();
      expect(foreign.data ?? []).toEqual([]);
    }

    const spoofed = await other.client.from('saved_opportunities').insert({
      user_id: owner.id,
      opportunity_id: opportunityId,
    });
    expect(spoofed.error?.code).toBe('42501');
  });

  it('allows a user to read and mark only their own notifications read', async () => {
    const owner = await createUser();
    const other = await createUser();

    const inserted = await admin!.from('notifications').insert({
      user_id: owner.id,
      kind: 'system',
      title: 'RLS test',
      body: 'Only the owner may read this.',
      href: '/uz/alerts',
    });
    expect(inserted.error).toBeNull();

    const own = await owner.client.from('notifications').select('id, read_at');
    expect(own.error).toBeNull();
    expect(own.data?.length).toBe(1);

    const foreign = await other.client.from('notifications').select('id');
    expect(foreign.data ?? []).toEqual([]);

    const read = await owner.client
      .from('notifications')
      .update({ read_at: new Date().toISOString() })
      .eq('id', own.data![0]!.id);
    expect(read.error).toBeNull();

    const rewrite = await owner.client
      .from('notifications')
      .update({ title: 'Changed by the client' })
      .eq('id', own.data![0]!.id);
    expect(rewrite.error?.code).toBe('42501');
  });

  it('logs events only for the session user', async () => {
    const owner = await createUser();
    const other = await createUser();

    const own = await owner.client.from('user_events').insert({
      user_id: owner.id,
      opportunity_id: opportunityId,
      event: 'view',
    });
    expect(own.error).toBeNull();

    const spoofed = await other.client.from('user_events').insert({
      user_id: owner.id,
      opportunity_id: opportunityId,
      event: 'view',
    });
    expect(spoofed.error?.code).toBe('42501');
  });

  it('gives editors staff rights and keeps admin rights separate', async () => {
    const editor = await createUser();
    const plain = await createUser();

    await admin!.from('admin_roles').insert({ user_id: editor.id, role: 'editor' });

    const staff = await editor.client.rpc('is_staff');
    const adminOnly = await editor.client.rpc('is_admin');
    expect(staff.data).toBe(true);
    expect(adminOnly.data).toBe(false);

    const plainStaff = await plain.client.rpc('is_staff');
    expect(plainStaff.data).toBe(false);

    const created = await editor.client.from('opportunities').insert({
      slug: `rls-editor-${crypto.randomUUID()}`,
      type: 'internship',
      organization_id: await organizationId(),
      country: 'UZ',
      deadline_type: 'unknown',
      application_url: 'https://example.com/apply',
      source_url: 'https://example.com',
      status: 'draft',
    });
    expect(created.error).toBeNull();
  });

  it('never leaks drafts, reported_hold rows or their organizations', async () => {
    const suffix = crypto.randomUUID();
    const orgName = `RLS hidden org ${suffix}`;

    const org = await admin!.from('organizations').insert({ name: orgName }).select('id').single();
    expect(org.error).toBeNull();

    const drafts = await admin!
      .from('opportunities')
      .insert(
        (['draft', 'reported_hold'] as const).map((status) => ({
          slug: `rls-${status}-${suffix}`,
          type: 'internship' as const,
          organization_id: org.data!.id,
          country: 'UZ',
          deadline_type: 'unknown' as const,
          application_url: 'https://example.com/apply',
          source_url: 'https://example.com',
          status,
        })),
      )
      .select('id');

    expect(drafts.error).toBeNull();
    expect(drafts.data?.length).toBe(2);

    const visible = await guest!.from('opportunities').select('id').in('status', ['draft', 'reported_hold']);
    expect(visible.error).toBeNull();
    expect(visible.data ?? []).toEqual([]);

    const hiddenOrg = await guest!.from('organizations').select('id').eq('id', org.data!.id);
    expect(hiddenOrg.error).toBeNull();
    expect(hiddenOrg.data ?? []).toEqual([]);

    await admin!.from('opportunities').delete().eq('organization_id', org.data!.id);
    await admin!.from('organizations').delete().eq('id', org.data!.id);
  });
});

async function organizationId(): Promise<string> {
  const { data, error } = await guest!.from('organizations').select('id').limit(1).single();
  if (error || !data) throw new Error(`No organization in the seed: ${error?.message}`);
  return data.id;
}

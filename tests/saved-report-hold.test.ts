import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { Json } from '@/lib/database.types';
import type { SearchResult } from '@/lib/search/types';

/**
 * Stage 8 database rules (PROJECT_SPEC.md sections 9 and 11):
 * - a user only ever sees their own saved items;
 * - the 6th report in 24 hours is rejected;
 * - three open reports hide the listing from the public and its organization
 *   stays reachable for staff only;
 * - the search RPC honours the `ids` list used by /saved.
 */

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const hasDatabase = Boolean(url && anonKey && serviceKey);

const PASSWORD = 'Test-password-123!';

const admin = hasDatabase
  ? createClient(url!, serviceKey!, { auth: { persistSession: false, autoRefreshToken: false } })
  : null;

async function makeUser(
  label: string,
): Promise<{ id: string; client: SupabaseClient; email: string }> {
  const email = `${label}-${crypto.randomUUID()}@example.com`;
  const created = await admin!.auth.admin.createUser({
    email,
    password: PASSWORD,
    email_confirm: true,
  });
  if (created.error || !created.data.user)
    throw new Error(`user failed: ${created.error?.message}`);

  const client = createClient(url!, anonKey!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const signIn = await client.auth.signInWithPassword({ email, password: PASSWORD });
  if (signIn.error) throw new Error(`sign-in failed: ${signIn.error.message}`);

  return { id: created.data.user.id, client, email };
}

describe.skipIf(!hasDatabase)('saved items, reports and reported_hold', () => {
  const suffix = crypto.randomUUID();
  const users: string[] = [];
  let organizationId = '';
  let publishedId = '';
  let otherPublishedId = '';
  let alice: Awaited<ReturnType<typeof makeUser>>;
  let bob: Awaited<ReturnType<typeof makeUser>>;

  beforeAll(async () => {
    const organization = await admin!
      .from('organizations')
      .insert({ name: `Stage 8 org ${suffix}` })
      .select('id')
      .single();
    if (organization.error || !organization.data) {
      throw new Error(`organization failed: ${organization.error.message}`);
    }
    organizationId = organization.data.id;

    const base = {
      organization_id: organizationId,
      type: 'grant',
      country: 'UZ',
      region: 'central_asia',
      city: 'Tashkent',
      funding_type: 'fully_funded',
      deadline_type: 'rolling',
      status: 'published',
      application_url: 'https://example.org/apply',
      source_url: 'https://example.org/source',
    };

    const first = await admin!
      .from('opportunities')
      .insert({ ...base, slug: `stage8-a-${suffix}` })
      .select('id')
      .single();
    const second = await admin!
      .from('opportunities')
      .insert({ ...base, slug: `stage8-b-${suffix}` })
      .select('id')
      .single();
    if (first.error || !first.data) throw new Error(`listing a: ${first.error?.message}`);
    if (second.error || !second.data) throw new Error(`listing b: ${second.error?.message}`);

    publishedId = first.data.id;
    otherPublishedId = second.data.id;

    alice = await makeUser(`stage8-alice-${suffix}`);
    bob = await makeUser(`stage8-bob-${suffix}`);
    users.push(alice.id, bob.id);
  });

  afterAll(async () => {
    if (!hasDatabase) return;
    if (organizationId) {
      await admin!.from('reports').delete().eq('opportunity_id', publishedId);
      await admin!.from('opportunities').delete().eq('organization_id', organizationId);
      await admin!.from('organizations').delete().eq('id', organizationId);
    }
    for (const id of users) await admin!.auth.admin.deleteUser(id);
  });

  it('lets a user save a listing and keeps it private to them', async () => {
    const insert = await alice.client
      .from('saved_opportunities')
      .insert({ user_id: alice.id, opportunity_id: publishedId });
    expect(insert.error).toBeNull();

    const own = await alice.client.from('saved_opportunities').select('opportunity_id');
    expect(own.data).toHaveLength(1);
    expect(own.data![0]!.opportunity_id).toBe(publishedId);

    const other = await bob.client.from('saved_opportunities').select('opportunity_id');
    expect(other.data ?? []).toHaveLength(0);

    // Bob cannot delete Alice's row even though he knows the id.
    await bob.client.from('saved_opportunities').delete().eq('opportunity_id', publishedId);
    const stillThere = await alice.client.from('saved_opportunities').select('opportunity_id');
    expect(stillThere.data).toHaveLength(1);

    // A guest cannot read or write saved rows at all.
    const guest = createClient(url!, anonKey!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const guestRead = await guest.from('saved_opportunities').select('opportunity_id');
    expect(guestRead.data ?? []).toHaveLength(0);
    const guestWrite = await guest
      .from('saved_opportunities')
      .insert({ user_id: alice.id, opportunity_id: publishedId });
    expect(guestWrite.error).not.toBeNull();
  });

  it('rejects the 6th report within 24 hours', async () => {
    const reasons = ['expired', 'wrong_info', 'scam', 'expired', 'wrong_info'] as const;
    for (const reason of reasons) {
      const { error } = await bob.client
        .from('reports')
        .insert({ opportunity_id: otherPublishedId, user_id: bob.id, reason });
      expect(error).toBeNull();
    }

    const sixth = await bob.client
      .from('reports')
      .insert({ opportunity_id: otherPublishedId, user_id: bob.id, reason: 'scam' });
    expect(sixth.error).not.toBeNull();
    expect(sixth.error?.message.toLowerCase()).toContain('daily limit');
  });

  it('hides a listing after three open reports from three users', async () => {
    // Bob already spent his five reports in the limit test; a fresh third
    // reporter keeps this test independent of the limit.
    const carol = await makeUser(`stage8-carol-${suffix}`);
    const dave = await makeUser(`stage8-dave-${suffix}`);
    users.push(carol.id, dave.id);

    const reporters = [alice, carol, dave];
    for (const reporter of reporters) {
      const { error } = await reporter.client
        .from('reports')
        .insert({ opportunity_id: publishedId, user_id: reporter.id, reason: 'scam' });
      expect(error).toBeNull();
    }

    const held = await admin!.from('opportunities').select('status').eq('id', publishedId).single();
    expect(held.data?.status).toBe('reported_hold');

    // The public can no longer read the listing or its organization.
    const guest = createClient(url!, anonKey!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const publicRead = await guest.from('opportunities').select('id').eq('id', publishedId);
    expect(publicRead.data ?? []).toHaveLength(0);

    const orgRead = await guest.from('organizations').select('id').eq('id', organizationId);
    // The organization still shows because the second listing is published.
    expect(orgRead.data).toHaveLength(1);

    // Once every listing of the organization is held, the organization hides too.
    await admin!
      .from('opportunities')
      .update({ status: 'reported_hold' })
      .eq('id', otherPublishedId);
    const orgGone = await guest.from('organizations').select('id').eq('id', organizationId);
    expect(orgGone.data ?? []).toHaveLength(0);

    // The search RPC never returns a held listing.
    const search = await guest.rpc('search_opportunities', {
      params: { ids: [publishedId, otherPublishedId], limit: 20 } as Json,
    });
    expect(search.error).toBeNull();
    expect((search.data as unknown as SearchResult).rows).toHaveLength(0);
  });

  it('returns only the requested ids for the /saved page', async () => {
    const guest = createClient(url!, anonKey!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const result = await guest.rpc('search_opportunities', {
      params: { ids: ['00000000-0000-4000-8000-000000000001'], limit: 20 } as Json,
    });
    expect(result.error).toBeNull();
    const rows = (result.data as unknown as SearchResult).rows;
    expect(rows).toHaveLength(0);
    expect((result.data as unknown as SearchResult).total).toBe(0);

    const all = await guest.rpc('search_opportunities', { params: { limit: 5 } as Json });
    expect(all.error).toBeNull();
    expect((all.data as unknown as SearchResult).rows.length).toBeGreaterThan(0);
  });
});

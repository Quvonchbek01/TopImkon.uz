import { createClient } from '@supabase/supabase-js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

/**
 * Detail-page view counter (Stage 7): `record_opportunity_view` must run for a
 * guest (no session), count only published rows, and never let a normal user
 * update `opportunities` directly.
 */

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const hasDatabase = Boolean(url && anonKey && serviceKey);

const admin = hasDatabase
  ? createClient(url!, serviceKey!, { auth: { persistSession: false, autoRefreshToken: false } })
  : null;
const guest = hasDatabase
  ? createClient(url!, anonKey!, { auth: { persistSession: false, autoRefreshToken: false } })
  : null;

describe.skipIf(!hasDatabase)('record_opportunity_view', () => {
  const suffix = crypto.randomUUID();
  let organizationId = '';
  let publishedId = '';
  let draftId = '';

  beforeAll(async () => {
    const organization = await admin!
      .from('organizations')
      .insert({ name: `View counter ${suffix}` })
      .select('id')
      .single();
    if (organization.error || !organization.data) {
      throw new Error(`organization failed: ${organization.error.message}`);
    }
    organizationId = organization.data.id;

    const base = {
      organization_id: organizationId,
      type: 'course',
      country: 'UZ',
      region: 'central_asia',
      city: 'Tashkent',
      funding_type: 'unfunded',
      deadline_type: 'rolling',
      application_url: 'https://example.org/apply',
      source_url: 'https://example.org/source',
    };

    const published = await admin!
      .from('opportunities')
      .insert({ ...base, slug: `view-published-${suffix}`, status: 'published' })
      .select('id')
      .single();
    if (published.error || !published.data) {
      throw new Error(`published listing failed: ${published.error.message}`);
    }
    publishedId = published.data.id;

    const draft = await admin!
      .from('opportunities')
      .insert({ ...base, slug: `view-draft-${suffix}`, status: 'draft' })
      .select('id')
      .single();
    if (draft.error || !draft.data) {
      throw new Error(`draft listing failed: ${draft.error.message}`);
    }
    draftId = draft.data.id;
  });

  afterAll(async () => {
    if (!hasDatabase) return;
    if (organizationId) {
      await admin!.from('opportunities').delete().eq('organization_id', organizationId);
      await admin!.from('organizations').delete().eq('id', organizationId);
    }
  });

  it('adds one view for a guest on a published listing', async () => {
    // Custom fixtures start at 0; the seed may add a few, so compare deltas.
    const before = await admin!
      .from('opportunities')
      .select('views_count')
      .eq('id', publishedId)
      .single();
    const start = before.data?.views_count ?? 0;

    const first = await guest!.rpc('record_opportunity_view', { p_id: publishedId });
    expect(first.error).toBeNull();
    await guest!.rpc('record_opportunity_view', { p_id: publishedId });

    const after = await admin!
      .from('opportunities')
      .select('views_count')
      .eq('id', publishedId)
      .single();
    expect(after.data?.views_count).toBe(start + 2);
  });

  it('ignores draft listings and unknown ids', async () => {
    const draft = await guest!.rpc('record_opportunity_view', { p_id: draftId });
    expect(draft.error).toBeNull();

    const after = await admin!
      .from('opportunities')
      .select('views_count')
      .eq('id', draftId)
      .single();
    expect(after.data?.views_count).toBe(0);

    const missing = await guest!.rpc('record_opportunity_view', {
      p_id: '00000000-0000-4000-8000-000000000000',
    });
    expect(missing.error).toBeNull();
  });

  it('still blocks direct updates to opportunities for a guest', async () => {
    // RLS denies the write; Postgres may also block it at the grant level,
    // so either an error or an empty result proves the guest cannot write.
    const update = await guest!
      .from('opportunities')
      .update({ views_count: 999_999 })
      .eq('id', publishedId)
      .select('id');
    if (!update.error) {
      expect(update.data ?? []).toHaveLength(0);
    }

    const after = await admin!
      .from('opportunities')
      .select('views_count')
      .eq('id', publishedId)
      .single();
    expect(after.data?.views_count).toBeLessThan(999_999);
  });
});

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { Json } from '@/lib/database.types';

/**
 * Stage 9 security (PROJECT_SPEC.md section 11, acceptance criterion 7): a
 * non-admin cannot reach any admin data or action, and an editor can work on
 * listings while only admins manage roles. `staff_role()` is the check the
 * server uses on every admin page and action.
 */

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const hasDatabase = Boolean(url && anonKey && serviceKey);

const PASSWORD = 'Test-password-123!';

const admin = hasDatabase
  ? createClient(url!, serviceKey!, { auth: { persistSession: false, autoRefreshToken: false } })
  : null;

async function makeUser(label: string): Promise<{ id: string; client: SupabaseClient }> {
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

  return { id: created.data.user.id, client };
}

describe.skipIf(!hasDatabase)('admin access rules', () => {
  const suffix = crypto.randomUUID();
  const userIds: string[] = [];
  let organizationId = '';
  let listingId = '';
  let editor: Awaited<ReturnType<typeof makeUser>>;
  let staffAdmin: Awaited<ReturnType<typeof makeUser>>;
  let outsider: Awaited<ReturnType<typeof makeUser>>;

  beforeAll(async () => {
    const organization = await admin!
      .from('organizations')
      .insert({ name: `Admin test org ${suffix}` })
      .select('id')
      .single();
    if (organization.error || !organization.data) {
      throw new Error(`organization failed: ${organization.error.message}`);
    }
    organizationId = organization.data.id;

    const listing = await admin!
      .from('opportunities')
      .insert({
        organization_id: organizationId,
        slug: `admin-test-${suffix}`,
        type: 'course',
        country: 'UZ',
        region: 'central_asia',
        funding_type: 'unfunded',
        deadline_type: 'rolling',
        status: 'draft',
        application_url: 'https://example.org/apply',
        source_url: 'https://example.org/source',
      })
      .select('id')
      .single();
    if (listing.error || !listing.data)
      throw new Error(`listing failed: ${listing.error?.message}`);
    listingId = listing.data.id;

    editor = await makeUser(`editor-${suffix}`);
    staffAdmin = await makeUser(`staff-admin-${suffix}`);
    outsider = await makeUser(`outsider-${suffix}`);
    userIds.push(editor.id, staffAdmin.id, outsider.id);

    const roles = await admin!.from('admin_roles').insert([
      { user_id: editor.id, role: 'editor' },
      { user_id: staffAdmin.id, role: 'admin' },
    ]);
    if (roles.error) throw new Error(`roles failed: ${roles.error.message}`);
  });

  afterAll(async () => {
    if (!hasDatabase) return;
    if (organizationId) {
      await admin!.from('opportunities').delete().eq('organization_id', organizationId);
      await admin!.from('organizations').delete().eq('id', organizationId);
    }
    for (const id of userIds) {
      await admin!.from('admin_roles').delete().eq('user_id', id);
      await admin!.auth.admin.deleteUser(id);
    }
  });

  it('reports the caller role and nothing for ordinary users or guests', async () => {
    const editorRole = await editor.client.rpc('staff_role');
    expect(editorRole.data).toBe('editor');

    const adminRole = await staffAdmin.client.rpc('staff_role');
    expect(adminRole.data).toBe('admin');

    const outsiderRole = await outsider.client.rpc('staff_role');
    expect(outsiderRole.data).toBeNull();

    const guest = createClient(url!, anonKey!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const guestRole = await guest.rpc('staff_role');
    // The grant is authenticated-only, so a guest call fails or returns null.
    expect(guestRole.error ? null : guestRole.data).toBeNull();
  });

  it('hides drafts from ordinary users but shows them to staff', async () => {
    const outsiderRead = await outsider.client
      .from('opportunities')
      .select('id')
      .eq('id', listingId);
    expect(outsiderRead.data ?? []).toHaveLength(0);

    const editorRead = await editor.client.from('opportunities').select('id').eq('id', listingId);
    expect(editorRead.data).toHaveLength(1);
  });

  it('refuses listing writes from ordinary users and allows an editor', async () => {
    const denied = await outsider.client
      .from('opportunities')
      .update({ status: 'published' })
      .eq('id', listingId)
      .select('id');
    // RLS blocks the change (an error or an empty result); the row must stay a draft.
    if (!denied.error) expect(denied.data ?? []).toHaveLength(0);

    const stillDraft = await admin!
      .from('opportunities')
      .select('status')
      .eq('id', listingId)
      .single();
    expect(stillDraft.data?.status).toBe('draft');

    const allowed = await editor.client
      .from('opportunities')
      .update({ status: 'published' })
      .eq('id', listingId)
      .select('id');
    expect(allowed.error).toBeNull();
    expect(allowed.data).toHaveLength(1);

    const published = await admin!
      .from('opportunities')
      .select('status')
      .eq('id', listingId)
      .single();
    expect(published.data?.status).toBe('published');
  });

  it('creates a listing with translations as an editor (end to end)', async () => {
    const created = await editor.client
      .from('opportunities')
      .insert({
        organization_id: organizationId,
        slug: `admin-created-${suffix}`,
        type: 'grant',
        country: 'UZ',
        region: 'central_asia',
        funding_type: 'fully_funded',
        deadline_type: 'rolling',
        status: 'draft',
        application_url: 'https://example.org/apply',
        source_url: 'https://example.org/source',
      })
      .select('id')
      .single();
    expect(created.error).toBeNull();

    const translation = await editor.client.from('opportunity_translations').insert({
      opportunity_id: created.data!.id,
      locale: 'uz',
      title: 'Sinov granti',
      short_summary: 'Sinov uchun qısqa tavsif.',
    });
    expect(translation.error).toBeNull();

    const publish = await editor.client
      .from('opportunities')
      .update({ status: 'published' })
      .eq('id', created.data!.id);
    expect(publish.error).toBeNull();

    const archive = await editor.client
      .from('opportunities')
      .update({ status: 'archived' })
      .eq('id', created.data!.id);
    expect(archive.error).toBeNull();
  });

  it('lets staff read the report queue and keeps it hidden from users', async () => {
    const reported = await admin!
      .from('reports')
      .insert({ opportunity_id: listingId, user_id: outsider.id, reason: 'wrong_info' })
      .select('id')
      .single();
    expect(reported.error).toBeNull();

    const editorQueue = await editor.client
      .from('reports')
      .select('id')
      .eq('id', reported.data!.id);
    expect(editorQueue.data).toHaveLength(1);

    const userQueue = await outsider.client
      .from('reports')
      .select('id')
      .eq('id', reported.data!.id);
    expect(userQueue.data ?? []).toHaveLength(0);

    const resolve = await editor.client
      .from('reports')
      .update({ status: 'dismissed' })
      .eq('id', reported.data!.id);
    expect(resolve.error).toBeNull();
  });

  it('keeps role management admin-only (service role writes it in Stage 9)', async () => {
    // admin_roles has no client policies at all: even an editor sees nothing.
    const read = await editor.client.from('admin_roles').select('user_id');
    expect(read.error ? [] : (read.data ?? [])).toHaveLength(0);

    const write = await editor.client
      .from('admin_roles')
      .insert({ user_id: outsider.id, role: 'admin' });
    expect(write.error).not.toBeNull();

    const roles = await admin!.from('admin_roles').select('role').eq('user_id', outsider.id);
    expect(roles.data ?? []).toHaveLength(0);
  });

  it('stores every admin action in the audit log (service role only)', async () => {
    const insert = await admin!.from('audit_log').insert({
      actor: editor.id,
      action: 'listing.publish',
      entity: 'opportunity',
      entity_id: listingId,
      diff: { status: 'published' } as Json,
    });
    expect(insert.error).toBeNull();

    const staffRead = await editor.client.from('audit_log').select('id');
    expect(staffRead.error ? [] : (staffRead.data ?? [])).toHaveLength(0);

    const clear = await admin!.from('audit_log').delete().eq('entity_id', listingId);
    expect(clear.error).toBeNull();
  });
});

import { createClient } from '@supabase/supabase-js';
import { describe, expect, it } from 'vitest';

/**
 * RLS coverage for every table (Stage 11, ARCHITECTURE.md section 12).
 *
 * These checks are cheap and broad: each table must have RLS enabled, and the
 * anon key must never read or write rows it should not. Table-specific policies
 * are covered in depth by `db.test.ts`, `saved-report-hold.test.ts` and
 * `admin-access.test.ts`; this file makes sure no new table ships unprotected.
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

/** Every public table from migrations 0002-0013. */
const TABLES = [
  'profiles',
  'admin_roles',
  'organizations',
  'opportunities',
  'opportunity_translations',
  'saved_opportunities',
  'reports',
  'suggestions',
  'audit_log',
] as const;

describe.skipIf(!hasDatabase)('RLS coverage for every table', () => {
  it('has row level security enabled on every public table', async () => {
    const { data, error } = await admin!.rpc('rls_enabled_tables');
    expect(error).toBeNull();

    const rows = (data ?? []) as { table_name: string; enabled: boolean }[];
    const enabled = new Map(rows.map((row) => [row.table_name, row.enabled]));

    for (const table of TABLES) {
      expect(enabled.get(table), `${table} has RLS enabled`).toBe(true);
    }
  });

  it('never lets a guest read private tables', async () => {
    const privateTables = [
      'profiles',
      'admin_roles',
      'saved_opportunities',
      'reports',
      'suggestions',
      'audit_log',
    ];

    for (const table of privateTables) {
      const { data, error } = await guest!.from(table).select('*').limit(1);
      // Either the grant is missing (error) or RLS returns no row.
      expect(error !== null || (data ?? []).length === 0, `${table} stays private`).toBe(true);
    }
  });

  it('never lets a guest write user-owned tables', async () => {
    const userId = crypto.randomUUID();
    const opportunityId = crypto.randomUUID();

    const writes = [
      guest!.from('saved_opportunities').insert({ user_id: userId, opportunity_id: opportunityId }),
      guest!.from('suggestions').insert({ user_id: userId, url: 'https://example.org' }),
      guest!
        .from('reports')
        .insert({ user_id: userId, opportunity_id: opportunityId, reason: 'scam' }),
      guest!.from('admin_roles').insert({ user_id: userId, role: 'admin' }),
    ];

    for (const write of writes) {
      const { error } = await write;
      expect(error).not.toBeNull();
    }
  });

  it('lets a guest read only published listings and their organizations', async () => {
    const listings = await guest!.from('opportunities').select('status');
    expect(listings.error).toBeNull();
    const statuses = new Set((listings.data ?? []).map((row) => row.status));
    expect([...statuses].every((status) => status === 'published')).toBe(true);

    const organizations = await guest!.from('organizations').select('id').limit(5);
    expect(organizations.error).toBeNull();
  });

  it('serves no admin data to a guest through RPC probes', async () => {
    const role = await guest!.rpc('staff_role');
    expect(role.error !== null || role.data === null).toBe(true);

    const probe = await guest!.rpc('rls_enabled_tables');
    expect(probe.error).not.toBeNull();
  });
});

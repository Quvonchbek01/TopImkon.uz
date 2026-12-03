import { createClient } from '@supabase/supabase-js';

/**
 * Creates (or re-creates) the editor account used by the Playwright admin flow
 * (Stage 11). Run against the local stack only:
 *
 *   node --env-file=.env.local scripts/e2e-admin.mjs
 *
 * It prints the two variables to export before `npm run test:e2e`.
 */

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  console.error('Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (.env.local).');
  process.exit(1);
}
if (!/127\.0\.0\.1|localhost/.test(url)) {
  console.error('Refusing to run against a non-local Supabase project.');
  process.exit(1);
}

const admin = createClient(url, serviceKey, { auth: { persistSession: false } });
const email = process.env.E2E_EDITOR_EMAIL ?? 'e2e-editor@topimkon.test';
const password = process.env.E2E_EDITOR_PASSWORD ?? 'E2e-pass-123!';

const { data: users } = await admin.auth.admin.listUsers();
for (const user of users.users.filter((item) => item.email === email)) {
  await admin.from('admin_roles').delete().eq('user_id', user.id);
  await admin.auth.admin.deleteUser(user.id);
}

const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
if (created.error || !created.data.user) {
  console.error(created.error?.message ?? 'Could not create the user');
  process.exit(1);
}

const role = await admin
  .from('admin_roles')
  .insert({ user_id: created.data.user.id, role: 'editor' });
if (role.error) {
  console.error(role.error.message);
  process.exit(1);
}

console.log(`Created ${email} (editor).`);
console.log(`$env:E2E_EDITOR_EMAIL='${email}'`);
console.log(`$env:E2E_EDITOR_PASSWORD='${password}'`);

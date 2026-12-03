import { expect, test } from '@playwright/test';

/**
 * MVP flow 2 (acceptance criterion 6): an editor imports a 100-row CSV, sees
 * the row errors, and commits only the valid rows as drafts.
 *
 * The account is created by `e2e/helpers/admin-account.ts` against the local
 * Supabase (service role from `.env.local`); without that config the test is
 * skipped rather than failing a laptop without a database.
 */
const EMAIL = process.env.E2E_EDITOR_EMAIL;
const PASSWORD = process.env.E2E_EDITOR_PASSWORD ?? 'E2e-pass-123!';

test.describe('editor imports a CSV', () => {
  test.skip(!EMAIL, 'E2E_EDITOR_EMAIL is not set (see e2e/README.md)');

  test('previews 100 rows, shows the errors and imports the valid ones', async ({ page }) => {
    await page.goto('/uz/auth/login');
    // Ids are stable regardless of the translated label text.
    await expect(page.locator('#login-email')).toBeVisible();
    await page.locator('#login-email').fill(EMAIL!);
    await page.locator('#login-password').fill(PASSWORD);
    await page.getByRole('button', { name: /^Kir/ }).click();
    await page.waitForURL(/\/(uz\/)?(profile|admin)/);

    await page.goto('/uz/admin/import');
    await expect(page.getByRole('heading', { name: 'CSV import' })).toBeVisible();

    // Take the sample through the authenticated download route, then upload the
    // same bytes with a unique slug prefix so the run is repeatable (the demo
    // rows from an earlier run cannot make every row a duplicate).
    const sample = await page.request.get('/uz/admin/import/template/sample');
    expect(sample.ok()).toBeTruthy();
    expect(sample.headers()['content-type']).toContain('text/csv');

    const prefix = `e2e-${Date.now()}`;
    const csv = (await sample.text()).split('sample-listing').join(`${prefix}-listing`);

    await page.locator('input[type="file"]').setInputFiles({
      name: 'sample.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from(csv, 'utf8'),
    });

    await expect(page.getByText(/tasida xato bor/)).toBeVisible();
    await expect(page.getByText(/töğri qatorni import qiliş/)).toBeVisible();

    // Only valid rows are written; the result names the count.
    await page.getByRole('button', { name: /töğri qatorni import qiliş/ }).click();
    await expect(page.getByText(/qoralama sifatida import qilindi/)).toBeVisible();
  });
});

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
    await page.getByLabel('Email').fill(EMAIL!);
    await page.getByLabel('Parol').fill(PASSWORD);
    await page.getByRole('button', { name: 'Kiriş', exact: true }).click();
    await page.waitForURL(/\/uz\/profile|next=%2Fuz/);

    await page.goto('/uz/admin/import');
    await expect(page.getByRole('heading', { name: 'CSV import' })).toBeVisible();

    // Download the sample (the same 100 rows with eight deliberate errors).
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('link', { name: /100 qatorli namunani/ }).click();
    const download = await downloadPromise;

    const samplePath = await download.path();
    if (!samplePath) throw new Error('The sample download produced no file.');
    await page.locator('input[type="file"]').setInputFiles(samplePath);

    await expect(page.getByText(/tasida xato bor/)).toBeVisible();
    await expect(page.getByText(/töğri qatorni import qiliş/)).toBeVisible();

    // Only valid rows are written; the result names the count.
    await page.getByRole('button', { name: /töğri qatorni import qiliş/ }).click();
    await expect(page.getByText(/qoralama sifatida import qilindi/)).toBeVisible();
  });
});

import { expect, test, type Page } from '@playwright/test';

/**
 * MVP flow 1 (acceptance criteria 1 and 2): a guest narrows the catalogue with
 * filters on a 360px screen, and a shared URL reproduces the same results.
 *
 * The chips are toggle buttons that rewrite the URL; the results counter is the
 * `role="status"` line above the grid.
 */
const counter = (page: Page) => page.getByRole('status').filter({ hasText: /\d+ ta imkoniyat/ });

test.describe('guest finds a listing with filters', () => {
  test('applies the fully funded chip and keeps the filter in the URL', async ({ page }) => {
    await page.goto('/uz/explore');

    await expect(counter(page)).toBeVisible();
    const before = await counter(page).textContent();

    await page.getByRole('button', { name: 'Töliq moliyalaş', exact: true }).click();
    await expect(page).toHaveURL(/funding=fully_funded/);

    await expect(counter(page)).not.toHaveText(before ?? '');
    await expect(page.locator('a[href*="/opportunities/"]').first()).toBeVisible();
  });

  test('combines a type and a funding filter and survives a reload', async ({ page }) => {
    await page.goto('/uz/explore?type=scholarship_master&funding=fully_funded');

    await expect(counter(page)).toBeVisible();
    await expect(counter(page)).toContainText('3');
    expect(await page.locator('a[href*="/opportunities/"]').count()).toBeGreaterThan(0);

    // The shared URL keeps both filters and the same result count.
    await page.reload();
    await expect(page).toHaveURL(/type=scholarship_master/);
    await expect(page).toHaveURL(/funding=fully_funded/);
    await expect(counter(page)).toContainText('3');
    expect(await page.locator('a[href*="/opportunities/"]').count()).toBeGreaterThan(0);
  });

  test('opens a listing from a card', async ({ page }) => {
    await page.goto('/uz/explore');
    const link = page.locator('a[href*="/opportunities/"]').first();
    await expect(link).toBeVisible();
    const href = await link.getAttribute('href');
    await link.click();
    await expect(page).toHaveURL(new RegExp(href!.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    await expect(page.locator('h1')).toBeVisible();
  });
});

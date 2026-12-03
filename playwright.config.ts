import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end tests for the two MVP flows (Stage 11, ARCHITECTURE.md section 15):
 * a guest finding a listing with filters, and an admin importing a CSV.
 *
 * The suite needs a running app with a seeded local Supabase. It starts
 * `next start` itself and reuses an already running server on port 3000.
 */
export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://127.0.0.1:3000',
    trace: 'on-first-retry',
    // Mobile-first product: run at a 360px viewport by default.
    viewport: { width: 360, height: 800 },
    locale: 'uz-UZ',
  },
  projects: [{ name: 'mobile-chromium', use: { ...devices['Pixel 7'] } }],
  webServer: {
    command: 'npm run start',
    url: 'http://127.0.0.1:3000/uz',
    reuseExistingServer: true,
    timeout: 120_000,
  },
});

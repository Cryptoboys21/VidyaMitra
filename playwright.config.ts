import { defineConfig, devices } from '@playwright/test';

/**
 * Playwright E2E configuration.
 *
 * Environment variables required:
 *   E2E_BASE_URL                  Preview URL of the app (e.g. https://...lovable.app)
 *   SUPABASE_URL                  Project URL
 *   SUPABASE_SERVICE_ROLE_KEY     Service role key (for seeding/cleanup; NEVER ship to client)
 *   SUPABASE_ANON_KEY             Anon key (for client-side sign-up/login)
 *   E2E_TEST_EMAIL_DOMAIN         Optional, defaults to "e2e.test"
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: false, // journey tests share seeded users; keep sequential per file
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  reporter: [['list'], ['html', { outputFolder: 'playwright-report', open: 'never' }]],
  timeout: 60_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL: process.env.E2E_BASE_URL || 'http://localhost:5173',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],
});

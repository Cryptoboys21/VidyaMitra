import { defineConfig, devices } from '@playwright/test';

/**
 * Playwright E2E configuration.
 *
 * Required env vars (NO service-role key needed):
 *   E2E_BASE_URL                  Preview URL of the app (e.g. https://...lovable.app)
 *   SUPABASE_URL                  Project URL
 *   SUPABASE_ANON_KEY             Anon / publishable key (the same one the web client uses)
 *   E2E_TEST_EMAIL_DOMAIN         Optional, defaults to "e2e.test"
 *
 * Users are seeded through the public supabase.auth.signUp endpoint — the
 * same path the real /auth page uses. Tests skip themselves automatically
 * if the project requires email confirmation for the test domain.
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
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
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});

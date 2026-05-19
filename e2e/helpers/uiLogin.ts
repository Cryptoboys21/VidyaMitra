import { Page, expect } from '@playwright/test';

/**
 * Logs in via the /auth page UI. Selectors are intentionally semantic;
 * if the Auth page changes, only this helper needs updating.
 */
export async function loginViaUi(page: Page, email: string, password: string) {
  await page.goto('/auth');
  await page.getByRole('textbox', { name: /email/i }).fill(email);
  await page.getByRole('textbox', { name: /password/i }).fill(password);
  // Submit – try common button texts
  const signIn = page.getByRole('button', { name: /sign in|log in|login/i }).first();
  await signIn.click();
  await page.waitForURL(/\/dashboard/, { timeout: 20_000 });
  await expect(page).toHaveURL(/\/dashboard/);
}

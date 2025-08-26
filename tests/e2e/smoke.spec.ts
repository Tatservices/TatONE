import { test, expect } from '@playwright/test';

const USER = process.env.ADMIN_USER || 'admin';
const PASS = process.env.ADMIN_PASS || 'TATAdmin@2025!';

test('login and open Car Rentals', async ({ page }) => {
  await page.goto(process.env.E2E_BASE_URL || 'http://localhost:5173');

  await page.fill('input[name="username"], #username', USER);
  await page.fill('input[name="password"], #password', PASS);
  await page.click('button:has-text("Login"), [data-testid="login-submit"]');

  // Car Rentals
  await page.getByRole('link', { name: /car rentals/i }).click();
  await expect(page.getByText(/Pending Action/i)).toBeVisible();
});

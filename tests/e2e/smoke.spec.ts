import { test, expect } from '@playwright/test';

test('login and open Car Rentals', async ({ page }) => {
  await page.goto(process.env.E2E_BASE_URL || 'http://localhost:5000');
  await page.fill('input[name="username"]', process.env.ADMIN_USER || 'admin');
  await page.fill('input[name="password"]', process.env.ADMIN_PASS || 'TATAdmin@2025!');
  await page.click('button:has-text("Login")');
  await page.getByRole('link', { name: /tatgo services/i }).click();
  await expect(page.getByText(/Total Bookings/i)).toBeVisible();
});
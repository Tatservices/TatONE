import { Page, expect } from "@playwright/test";

export async function login(page: Page) {
  await page.goto("https://tatifmservices.replit.app/");
  await page.getByTestId("login-username").fill("admin");
  await page.getByTestId("login-password").fill("TATAdmin@2025!");
  await page.getByTestId("login-submit").click();
  // wait for dashboard to appear
  await expect(page.getByText(/Dashboard|Workflow Progress/i)).toBeVisible({ timeout: 10000 });
}
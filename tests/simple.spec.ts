import { test, expect } from "@playwright/test";

test("basic page loads", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText(/TAT|Login/i)).toBeVisible();
});
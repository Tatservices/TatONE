import { test, expect } from "@playwright/test";
import { routes } from "./routeManifest";
import { login } from "./utils";

test("protected routes load directly after login (no 404/blank)", async ({ page }) => {
  await login(page);
  for (const r of routes) {
    await page.goto(`https://tatifmservices.replit.app${r.path}`);
    await expect(page.getByText(r.expectText)).toBeVisible();
  }
});

test("unauthenticated user is redirected to login", async ({ page }) => {
  await page.goto("https://tatifmservices.replit.app/service-tickets");
  await expect(page.getByTestId("login-submit")).toBeVisible();
});
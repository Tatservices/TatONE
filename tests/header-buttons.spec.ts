import { test, expect } from "@playwright/test";
import { login } from "./utils";

test("header buttons render and respond without errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", e => errors.push("pageerror: " + e.message));
  page.on("console", msg => { if (msg.type()==="error") errors.push(msg.text()); });

  await login(page);

  await expect(page.getByTestId("btn-export")).toBeVisible();
  await expect(page.getByTestId("btn-import")).toBeVisible();
  await expect(page.getByTestId("btn-profile")).toBeVisible();

  // Clicks should not throw errors even if no-op
  await page.getByTestId("btn-export").click();
  await page.getByTestId("btn-import").click();
  await page.getByTestId("btn-profile").click();

  expect(errors, errors.join("\n")).toHaveLength(0);
});
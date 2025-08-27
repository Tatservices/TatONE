import { test, expect } from "@playwright/test";
import { routes } from "./routeManifest";
import { login } from "./utils";

test.describe("Navigation & routing", () => {
  test("all sidebar items route correctly", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", e => errors.push("pageerror: " + e.message));
    page.on("console", msg => {
      if (["error"].includes(msg.type())) errors.push(`console:${msg.text()}`);
    });

    await login(page);

    for (const r of routes) {
      // Click via sidebar
      await page.getByTestId(r.testid).click();
      await expect(page).toHaveURL(new RegExp(`${r.path.replace(/\//g, "\\/")}$`));
      await expect(page.getByText(r.expectText)).toBeVisible();
    }

    // Basic sanity checks: no JS errors during nav
    expect(errors, errors.join("\n")).toHaveLength(0);
  });
});
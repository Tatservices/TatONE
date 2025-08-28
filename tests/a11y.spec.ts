import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const BASE = process.env.APP_URL ?? "https://tatifmservices.replit.app";

const pages = [
  "/", "/dashboard", "/partners", "/enquiries", 
  "/active-clients", "/client-billing", "/vendor-billing",
  "/service-tickets", "/analytics", "/admin"
];

test("pages have no critical accessibility violations", async ({ page }) => {
  // Login first
  await page.goto(BASE);
  await page.getByPlaceholder(/username/i).fill("admin");
  await page.getByPlaceholder(/password/i).fill("TATAdmin@2025!");
  await page.getByRole("button", { name: /login/i }).click();
  
  for (const p of pages) {
    await page.goto(`${BASE}${p}`);
    
    // Wait for page to load
    await page.waitForLoadState('networkidle');
    
    const accessibilityScanResults = await new AxeBuilder({ page }).analyze();
    
    const critical = accessibilityScanResults.violations.filter(v => v.impact === "critical");
    expect(critical, `${p} has critical a11y issues: ${critical.map(v => v.description).join(', ')}`).toHaveLength(0);
    
    const serious = accessibilityScanResults.violations.filter(v => v.impact === "serious");
    // Log serious issues but don't fail
    if (serious.length > 0) {
      console.log(`${p} has ${serious.length} serious a11y issues`);
    }
  }
});
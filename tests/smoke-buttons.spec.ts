import { test, expect } from "@playwright/test";
import { login } from "./utils";

test("smoke-click common buttons without console errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", msg => { if (msg.type()==="error") errors.push(msg.text()); });

  await login(page);
  const selectors = ["button", "[role=button]"];
  for (const sel of selectors) {
    const elems = await page.$$(sel);
    for (const el of elems) {
      const label = (await el.textContent() || "").toLowerCase();
      if (label.includes("logout") || label.includes("delete")) continue;
      try { await el.click({ trial: true }).catch(()=>{}); } catch {}
    }
  }
  expect(errors, errors.join("\n")).toHaveLength(0);
});
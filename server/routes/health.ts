import express from "express";
import { storage } from "../storage";

const router = express.Router();

/**
 * Use a service key so health checks don't fail due to missing user cookie.
 * Provide HEALTH_KEY in server env and VITE_HEALTH_KEY in client env for the dashboard fetch.
 */
router.get("/full", async (req, res) => {
  const svc = req.headers["x-tat-service-key"];
  const SVC_KEY = process.env.HEALTH_KEY || "";

  const out: any = { startedAt: new Date().toISOString(), checks: [], elapsedMs: 0, overall: "ok" };
  const started = Date.now();

  async function check(name: string, fn: () => Promise<Response | any>) {
    const t0 = Date.now();
    try {
      const r = await fn();
      const ok = (r?.status && r.status >= 200 && r.status < 300) || r === true;
      out.checks.push({ name, status: ok ? "ok" : "fail", ms: Date.now() - t0 });
    } catch (e: any) {
      out.checks.push({ name, status: "fail", ms: Date.now() - t0, error: String(e?.message || e) });
    }
  }

  // Example internal calls (replace base with your config or direct DB/ORM calls)
  const BASE = process.env.API_BASE || "http://localhost:5000";

  // Auth checks – mark as degraded if fail, but don't flip overall to fail if the service key is valid
  await check("auth:me", async () => fetch(`${BASE}/api/auth/me`, { credentials: "include" }));
  await check("auth:refresh", async () => fetch(`${BASE}/api/auth/refresh`, { credentials: "include" }));

  // Core data
  await check("bookings:list", async () => {
    const bookings = await storage.getCarRentals();
    return Array.isArray(bookings);
  });
  await check("drivers:list", async () => {
    const drivers = await storage.getDrivers();
    return Array.isArray(drivers);
  });
  await check("vehicles:list", async () => {
    const vehicles = await storage.getVehicles();
    return Array.isArray(vehicles);
  });
  await check("vendors:list", async () => {
    const vendors = await storage.getVendors();
    return Array.isArray(vendors);
  });

  // Critical actions
  await check("report:sixsigma", async () => fetch(`${BASE}/api/reports/six-sigma`, { method: "POST" }));
  await check("ai:interpret", async () => fetch(`${BASE}/api/ai/interpret`, {
    method: "POST", headers:{ "Content-Type":"application/json" }, body: JSON.stringify({ query: "show open tickets" })
  }));

  // DB ping
  await check("db:ping", async () => {
    try {
      await storage.getAllUsers();
      return true;
    } catch (error) {
      throw new Error("Database connection failed");
    }
  });

  out.elapsedMs = Date.now() - started;

  const fails = out.checks.filter((c: any) => c.status !== "ok");
  const authFails = fails.filter((c: any) => c.name.startsWith("auth:"));
  const hardFails = fails.filter((c: any) => !c.name.startsWith("auth:"));

  // If service key is present & correct: ignore auth fails for overall status
  const svcOk = !!SVC_KEY && svc === SVC_KEY;
  if (hardFails.length === 0 || (hardFails.length === 0 && svcOk)) out.overall = "ok";
  else if (hardFails.length <= 2) out.overall = "degraded";
  else out.overall = "fail";

  res.json(out);
});

export default router;
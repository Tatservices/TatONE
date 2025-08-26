import express from "express";
import { storage } from "../storage";

const router = express.Router();

router.get("/full", async (req, res) => {
  const started = Date.now();
  const out: any = { startedAt: new Date().toISOString(), checks: [] };

  async function check(name: string, fn: () => Promise<Response | any>) {
    const t0 = Date.now();
    try {
      const r = await fn();
      const status = (r?.status && r.status >= 200 && r.status < 300) || r === true;
      out.checks.push({ name, status: status ? "ok" : "fail", ms: Date.now() - t0 });
    } catch (e: any) {
      out.checks.push({ name, status: "fail", ms: Date.now() - t0, error: String(e?.message || e) });
    }
  }

  // Auth checks
  await check("auth:token", async () => {
    const token = req.headers.authorization;
    return token ? true : false;
  });

  // Core data endpoints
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

  await check("bookings:list", async () => {
    const bookings = await storage.getCarRentals();
    return Array.isArray(bookings);
  });

  await check("enquiries:list", async () => {
    const enquiries = await storage.getEnquiries();
    return Array.isArray(enquiries);
  });

  await check("clients:list", async () => {
    const clients = await storage.getActiveClients();
    return Array.isArray(clients);
  });

  await check("partners:list", async () => {
    const partners = await storage.getServicePartners();
    return Array.isArray(partners);
  });

  // Database connectivity
  await check("db:ping", async () => {
    try {
      // Test database connection with a simple query
      await storage.getAllUsers();
      return true;
    } catch (error) {
      throw new Error("Database connection failed");
    }
  });

  out.elapsedMs = Date.now() - started;
  
  // Exclude auth failures from hard fails - auth token failures are expected for health checks
  const hardFails = out.checks.filter((c: any) => c.status === "fail" && !c.name.startsWith("auth:")).length;
  const degradedChecks = out.checks.filter((c: any) => c.status === "degraded").length;
  
  if (hardFails > 0) {
    out.overall = "fail";
  } else if (hardFails === 0 && (degradedChecks > 0 || out.checks.some((c: any) => c.name.startsWith("auth:") && c.status === "fail"))) {
    out.overall = degradedChecks > 2 ? "degraded" : "ok";
  } else {
    out.overall = "ok";
  }
  
  res.json(out);
});

export default router;
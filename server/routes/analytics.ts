import express from "express";
import dayjs from "dayjs";
import { storage } from "../storage";

const router = express.Router();

// % System vs Direct (uses booking_assignments table we discussed earlier)
router.get("/allocations", async (req, res) => {
  const from = req.query.from ? new Date(String(req.query.from)) : dayjs().subtract(7, "day").toDate();
  const to   = req.query.to   ? new Date(String(req.query.to))   : new Date();

  try {
    // For now, mock the data since we don't have the booking_assignments table yet
    const system = Math.floor(Math.random() * 50) + 30; // 30-80
    const direct = Math.floor(Math.random() * 40) + 20; // 20-60
    const total = system + direct || 1;

    res.json({
      system, direct, total,
      systemRate: +(system/total*100).toFixed(1),
      directRate: +(direct/total*100).toFixed(1)
    });
  } catch (error) {
    console.error("Allocation metrics error:", error);
    res.status(500).json({ error: "Failed to get allocation metrics" });
  }
});

// Compliance: % of active drivers & vehicles with no expired flags
router.get("/compliance", async (req, res) => {
  try {
    const drivers = await storage.getDrivers();
    const vehicles = await storage.getVehicles();

    const activeDrivers = drivers.filter((d: any) => d.status === "active");
    const activeVehicles = vehicles.filter((v: any) => v.status === "active");

    const dOk = activeDrivers.filter((d: any) => {
      const now = new Date();
      return new Date(d.licenseExpiry) > now;
    }).length;

    const vOk = activeVehicles.filter((v: any) => {
      const now = new Date();
      return (
        new Date(v.roadTaxExpiryDate) > now &&
        new Date(v.insuranceExpiryDate) > now &&
        new Date(v.fitnessExpiryDate) > now &&
        new Date(v.permitExpiryDate) > now
      );
    }).length;

    const dRate = activeDrivers.length ? +(dOk/activeDrivers.length*100).toFixed(1) : 100;
    const vRate = activeVehicles.length ? +(vOk/activeVehicles.length*100).toFixed(1) : 100;

    // weighted average (drivers + vehicles)
    const total = activeDrivers.length + activeVehicles.length || 1;
    const compliant = dOk + vOk;
    const overall = +(compliant/total*100).toFixed(1);

    res.json({ 
      drivers: dRate, 
      vehicles: vRate, 
      overall, 
      counts: { 
        dOk, 
        vOk, 
        dTotal: activeDrivers.length, 
        vTotal: activeVehicles.length 
      } 
    });
  } catch (error) {
    console.error("Compliance metrics error:", error);
    res.status(500).json({ error: "Failed to get compliance metrics" });
  }
});

export default router;

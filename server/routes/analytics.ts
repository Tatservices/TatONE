import express from "express";
import dayjs from "dayjs";
import { storage } from "../storage";

const router = express.Router();

// % System vs Direct allocation using real booking data
router.get("/allocations", async (req, res) => {
  const from = req.query.from ? new Date(String(req.query.from)) : dayjs().subtract(7, "day").toDate();
  const to   = req.query.to   ? new Date(String(req.query.to))   : new Date();

  try {
    console.log("📊 Fetching real allocation data...");
    
    // Get real booking data
    const carRentals = await storage.getCarRentals();
    
    // Filter bookings by date range
    const filteredBookings = carRentals.filter((booking: any) => {
      const bookingDate = new Date(booking.dateTime || booking.createdAt);
      return bookingDate >= from && bookingDate <= to;
    });
    
    // Calculate system vs direct assignments
    const systemAssigned = filteredBookings.filter((booking: any) => 
      booking.assignedVendorId && booking.vendorAssignedBy === 'system'
    ).length;
    
    const directAssigned = filteredBookings.filter((booking: any) => 
      booking.assignedVendorId && booking.vendorAssignedBy !== 'system'
    ).length;
    
    const total = systemAssigned + directAssigned || 1;

    console.log("✅ Real allocation data:", {
      systemAssigned,
      directAssigned,
      total,
      dateRange: `${from.toISOString()} to ${to.toISOString()}`
    });

    res.json({
      system: systemAssigned,
      direct: directAssigned,
      total,
      systemRate: +(systemAssigned/total*100).toFixed(1),
      directRate: +(directAssigned/total*100).toFixed(1)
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

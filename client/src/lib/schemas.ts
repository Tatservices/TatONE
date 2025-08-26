import { z } from "zod";

// Runtime validation schemas for API responses
export const VehicleSchema = z.object({
  id: z.string(),
  registrationNumber: z.string(),
  make: z.string(),
  model: z.string(),
  ownerName: z.string(),
  ownerContactNumber: z.string(),
  vehicleClass: z.string(),
  fuelType: z.string(),
  dateOfInduction: z.string(),
  rcExpiryDate: z.string().nullable().optional(),
  fitnessExpiryDate: z.string().nullable().optional(),
  permitExpiryDate: z.string().nullable().optional(),
  insuranceExpiryDate: z.string().nullable().optional(),
  pucExpiryDate: z.string().nullable().optional(),
  roadTaxExpiryDate: z.string().nullable().optional(),
  vendorId: z.string(),
  status: z.enum(["available", "in_use", "maintenance", "suspended"]),
  expiredFlags: z.array(z.string()).optional().default([])
});

export const DriverSchema = z.object({
  id: z.string(),
  name: z.string(),
  phone: z.string(),
  licenseNumber: z.string(),
  licenseExpiry: z.string(),
  experience: z.number(),
  vehicleAssigned: z.string().nullable().optional(),
  vendorId: z.string().nullable().optional(),
  status: z.enum(["available", "busy", "offline", "suspended"]),
  rating: z.number(),
  address: z.string().nullable().optional(),
  totalTrips: z.number().optional().default(0),
  monthlyEarnings: z.number().optional().default(0),
  joinDate: z.string(),
  expiredFlags: z.array(z.string()).optional().default([])
});

export const VendorSchema = z.object({
  id: z.string(),
  name: z.string(),
  contactPerson: z.string(),
  phone: z.string(),
  email: z.string(),
  address: z.string(),
  vehicleTypes: z.array(z.string()),
  rating: z.number(),
  status: z.enum(["active", "inactive", "suspended"]),
  pricePerKm: z.number(),
  commission: z.number(),
  totalBookings: z.number().optional().default(0),
  monthlyRevenue: z.number().optional().default(0),
  joinDate: z.string()
});

export type TVehicle = z.infer<typeof VehicleSchema>;
export type TDriver = z.infer<typeof DriverSchema>;
export type TVendor = z.infer<typeof VendorSchema>;
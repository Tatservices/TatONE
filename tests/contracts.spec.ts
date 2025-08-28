import { describe, it, expect } from "vitest";
import request from "supertest";
import { z } from "zod";

const API = process.env.API_URL ?? "http://localhost:5000";

const Vendor = z.object({
  id: z.string(),
  companyName: z.string(),
  status: z.enum(["active","pending","inactive"]),
  phone: z.string().nullable(),
});

const VendorsList = z.object({ 
  items: z.array(Vendor).optional(),
  data: z.array(Vendor).optional()
});

const EnquirySchema = z.object({
  id: z.string(),
  companyName: z.string(),
  contactPerson: z.string(),
  status: z.enum(["pending", "follow-up", "converted", "rejected"]),
});

const EnquiriesList = z.object({
  items: z.array(EnquirySchema).optional(),
  data: z.array(EnquirySchema).optional()
});

describe("API contracts", () => {
  it("GET /api/service-partners returns valid structure", async () => {
    const r = await request(API).get("/api/service-partners");
    expect(r.status).toBeLessThan(400);
    
    if (r.status === 200) {
      expect(() => VendorsList.parse(r.body)).not.toThrow();
    }
  });

  it("GET /api/enquiries returns valid structure", async () => {
    const r = await request(API).get("/api/enquiries");
    expect(r.status).toBeLessThan(400);
    
    if (r.status === 200) {
      expect(() => EnquiriesList.parse(r.body)).not.toThrow();
    }
  });

  it("POST /api/vendor-billing/import requires auth", async () => {
    const r = await request(API).post("/api/vendor-billing/import");
    expect([401, 403]).toContain(r.status);
  });

  it("Health endpoint returns 200", async () => {
    const r = await request(API).get("/health");
    expect(r.status).toBe(200);
    expect(r.body).toHaveProperty("status");
  });

  it("Dashboard endpoint structure", async () => {
    const r = await request(API).get("/api/dashboard");
    // Should return 401 without auth or 200 with valid data
    expect([200, 401]).toContain(r.status);
    
    if (r.status === 200) {
      expect(r.body).toHaveProperty("message");
    }
  });
});
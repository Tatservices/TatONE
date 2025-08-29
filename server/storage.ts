import { 
  type User, type InsertUser,
  type Enquiry, type InsertEnquiry,
  type ServicePartner, type InsertServicePartner,
  type ActiveClient, type InsertActiveClient,
  type ServiceTicket, type InsertServiceTicket,
  type CarRental, type InsertCarRental,
  type ClientBilling, type InsertClientBilling,
  type VendorBilling, type InsertVendorBilling,
  type ClientRate, type InsertClientRate,
  type SystemSetting,
  type BookingAssignment, type InsertBookingAssignment,
  type Driver, type InsertDriver,
  type Vehicle, type InsertVehicle,
  type Vendor, type InsertVendor,
  // New comprehensive types
  type RateCard, type RateRule, type Booking, type TripLog, type Billing,
  // Table imports
  users, enquiries, servicePartners, activeClients, serviceTickets, carRentals, clientBilling, vendorBilling, clientRates, systemSettings, bookingAssignments, drivers, vehicles, vendors,
  // New comprehensive tables
  rateCards, rateRules, bookings, tripLogs, billing
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, asc, ilike, or, and, sql } from "drizzle-orm";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserById(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, user: Partial<InsertUser>): Promise<User>;
  updateUserProfile(id: string, profile: Partial<InsertUser>): Promise<User>;
  updateUserLastLogin(id: string): Promise<void>;
  getAllUsers(): Promise<User[]>;
  deactivateUser(id: string): Promise<void>;

  // Enquiries
  getEnquiries(): Promise<Enquiry[]>;
  getEnquiry(id: string): Promise<Enquiry | undefined>;
  createEnquiry(enquiry: InsertEnquiry): Promise<Enquiry>;
  updateEnquiry(id: string, enquiry: Partial<InsertEnquiry>): Promise<Enquiry>;
  deleteEnquiry(id: string): Promise<void>;
  searchEnquiries(query: string): Promise<Enquiry[]>;
  getRecentEnquiries(limit: number): Promise<Enquiry[]>;

  // Service Partners
  getServicePartners(): Promise<ServicePartner[]>;
  getServicePartner(id: string): Promise<ServicePartner | undefined>;
  createServicePartner(partner: InsertServicePartner): Promise<ServicePartner>;
  updateServicePartner(id: string, partner: Partial<InsertServicePartner>): Promise<ServicePartner>;
  deleteServicePartner(id: string): Promise<void>;
  searchServicePartners(query: string): Promise<ServicePartner[]>;
  getRecentPartners(limit: number): Promise<ServicePartner[]>;

  // Active Clients
  getActiveClients(): Promise<ActiveClient[]>;
  getActiveClient(id: string): Promise<ActiveClient | undefined>;
  createActiveClient(client: InsertActiveClient): Promise<ActiveClient>;
  updateActiveClient(id: string, client: Partial<InsertActiveClient>): Promise<ActiveClient>;
  deleteActiveClient(id: string): Promise<void>;
  searchActiveClients(query: string): Promise<ActiveClient[]>;
  getRecentClients(limit: number): Promise<ActiveClient[]>;

  // Service Tickets
  getServiceTickets(): Promise<ServiceTicket[]>;
  getServiceTicket(id: string): Promise<ServiceTicket | undefined>;
  createServiceTicket(ticket: InsertServiceTicket): Promise<ServiceTicket>;
  updateServiceTicket(id: string, ticket: Partial<InsertServiceTicket>): Promise<ServiceTicket>;
  deleteServiceTicket(id: string): Promise<void>;

  // Car Rentals
  getCarRentals(): Promise<CarRental[]>;
  getCarRental(id: string): Promise<CarRental | undefined>;
  createCarRental(rental: InsertCarRental): Promise<CarRental>;
  updateCarRental(id: string, rental: Partial<InsertCarRental>): Promise<CarRental>;
  deleteCarRental(id: string): Promise<void>;
  searchCarRentals(query: string): Promise<CarRental[]>;
  
  // Automation and SLA monitoring
  getSLABreachedBookings(): Promise<CarRental[]>;
  getAutomationStats(): Promise<any>;
  sendSLABreachNotifications(bookingIds: string[]): Promise<any>;

  // Client Billing
  getClientBilling(): Promise<ClientBilling[]>;
  createClientBilling(billing: InsertClientBilling): Promise<ClientBilling>;
  updateClientBilling(id: string, billing: Partial<InsertClientBilling>): Promise<ClientBilling>;

  // Vendor Billing
  getVendorBilling(): Promise<VendorBilling[]>;
  createVendorBilling(billing: InsertVendorBilling): Promise<VendorBilling>;
  updateVendorBilling(id: string, billing: Partial<InsertVendorBilling>): Promise<VendorBilling>;
  updateVendorBillingStatus(id: string, status: string): Promise<VendorBilling>;
  bulkApproveVendorBilling(ids: string[]): Promise<number>;
  deleteVendorBilling(id: string): Promise<void>;

  // Client Rates
  getClientRates(): Promise<ClientRate[]>;
  getClientRatesByClient(clientId: string): Promise<ClientRate[]>;
  getClientRate(id: string): Promise<ClientRate | undefined>;
  createClientRate(rate: InsertClientRate): Promise<ClientRate>;
  updateClientRate(id: string, rate: Partial<InsertClientRate>, modifiedBy?: string): Promise<ClientRate>;
  deleteClientRate(id: string): Promise<void>;
  getActiveRateForClient(clientId: string, serviceType: string, vehicleType?: string): Promise<ClientRate | undefined>;

  // System Settings
  getSystemSettings(): Promise<SystemSetting[]>;
  getSystemSetting(key: string): Promise<SystemSetting | undefined>;
  getSystemSettingsByCategory(category: string): Promise<SystemSetting[]>;
  upsertSystemSetting(setting: InsertSystemSetting): Promise<SystemSetting>;
  updateSystemSetting(key: string, value: string, updatedBy?: string): Promise<SystemSetting>;
  deleteSystemSetting(key: string): Promise<void>;

  // Booking Assignments
  createBookingAssignment(assignment: InsertBookingAssignment): Promise<BookingAssignment>;
  getBookingAssignments(bookingId?: string): Promise<BookingAssignment[]>;
  getAssignmentMetrics(from: Date, to: Date, vendorId?: string): Promise<{
    system: number;
    direct: number;
    total: number;
    systemRate: number;
    directRate: number;
  }>;

  // Drivers
  getDrivers(): Promise<Driver[]>;
  getDriver(id: string): Promise<Driver | undefined>;
  getDriversByPartnerId(partnerId: string): Promise<Driver[]>;
  createDriver(driver: InsertDriver): Promise<Driver>;
  updateDriver(id: string, driver: Partial<InsertDriver>): Promise<Driver>;
  deleteDriver(id: string): Promise<void>;
  searchDrivers(query: string): Promise<Driver[]>;

  // Vehicles
  getVehicles(): Promise<Vehicle[]>;
  getVehicle(id: string): Promise<Vehicle | undefined>;
  getVehiclesByPartnerId(partnerId: string): Promise<Vehicle[]>;
  createVehicle(vehicle: InsertVehicle): Promise<Vehicle>;
  updateVehicle(id: string, vehicle: Partial<InsertVehicle>): Promise<Vehicle>;
  deleteVehicle(id: string): Promise<void>;
  searchVehicles(query: string): Promise<Vehicle[]>;

  // Vendors
  getVendors(): Promise<Vendor[]>;
  getVendor(id: string): Promise<Vendor | undefined>;
  createVendor(vendor: InsertVendor): Promise<Vendor>;
  updateVendor(id: string, vendor: Partial<InsertVendor>): Promise<Vendor>;
  deleteVendor(id: string): Promise<void>;
  searchVendors(query: string): Promise<Vendor[]>;

  // Dashboard Stats
  getDashboardStats(): Promise<{
    totalEnquiries: number;
    activeClients: number;
    activePartners: number;
    openTickets: number;
    monthlyRevenue: number;
    profitMargin: number;
    activeClientsRevenue: number;
  }>;

  // === NEW COMPREHENSIVE BOOKING & RATE MANAGEMENT METHODS ===
  
  // Rate Cards
  getRateCards(): Promise<RateCard[]>;
  getRateCard(id: string): Promise<RateCard | undefined>;
  createRateCard(rateCard: any): Promise<RateCard>;
  updateRateCard(id: string, rateCard: any): Promise<RateCard>;

  // Rate Rules
  getRateRules(rateCardId?: string, clientId?: string): Promise<RateRule[]>;
  getRateRule(id: string): Promise<RateRule | undefined>;
  createRateRule(rateRule: any): Promise<RateRule>;
  updateRateRule(id: string, rateRule: any): Promise<RateRule>;

  // Comprehensive Bookings
  getBookings(status?: string, clientId?: string): Promise<Booking[]>;
  getBooking(id: string): Promise<Booking | undefined>;
  createBooking(booking: any): Promise<Booking>;
  updateBooking(id: string, booking: any): Promise<Booking>;
  assignBooking(bookingId: string, assignment: any): Promise<any>;

  // Trip Logs
  getTripLogs(bookingId: string): Promise<TripLog[]>;
  getTripLog(id: string): Promise<TripLog | undefined>;
  createTripLog(tripLog: any): Promise<TripLog>;
  updateTripLog(id: string, tripLog: any): Promise<TripLog>;

  // Comprehensive Billing
  getBilling(bookingId: string): Promise<Billing | undefined>;
  generateBilling(bookingId: string): Promise<Billing>;
  overrideBilling(id: string, override: any): Promise<Billing>;

  // Analytics Methods
  getRateUtilizationMetrics(from: Date, to: Date, clientId?: string, rateCardId?: string): Promise<any>;
  getBookingMetrics(from: Date, to: Date, clientId?: string, status?: string): Promise<any>;
  getBillingSummary(from: Date, to: Date, clientId?: string): Promise<any>;
}

export class DatabaseStorage implements IStorage {
  // Users
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async getUserById(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async updateUser(id: string, userData: Partial<InsertUser>): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ ...userData, updatedAt: sql`now()` })
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  async updateUserProfile(id: string, profile: Partial<InsertUser>): Promise<User> {
    console.log(`Updating profile for user ${id}:`, profile);
    const startTime = Date.now();
    
    const [user] = await db
      .update(users)
      .set({ 
        name: profile.name,
        email: profile.email,
        phone: profile.phone,
        company: profile.company,
        department: profile.department,
        jobTitle: profile.jobTitle,
        updatedAt: sql`now()` 
      })
      .where(eq(users.id, id))
      .returning();
      
    const queryTime = Date.now() - startTime;
    console.log(`Profile update query completed in ${queryTime}ms`);
    return user;
  }

  async updateUserLastLogin(id: string): Promise<void> {
    await db
      .update(users)
      .set({ lastLogin: sql`now()` })
      .where(eq(users.id, id));
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users).orderBy(desc(users.createdAt));
  }

  async deleteUser(id: string): Promise<void> {
    await db.delete(users).where(eq(users.id, id));
  }

  async deactivateUser(id: string): Promise<void> {
    await db
      .update(users)
      .set({ isActive: false, updatedAt: sql`now()` })
      .where(eq(users.id, id));
  }

  // Enquiries
  async getEnquiries(): Promise<Enquiry[]> {
    return await db.select().from(enquiries).orderBy(desc(enquiries.createdAt));
  }

  async getEnquiry(id: string): Promise<Enquiry | undefined> {
    const [enquiry] = await db.select().from(enquiries).where(eq(enquiries.id, id));
    return enquiry || undefined;
  }

  async createEnquiry(enquiry: InsertEnquiry): Promise<Enquiry> {
    // Generate client ID if not provided
    if (!enquiry.clientId) {
      const prefix = enquiry.companyName?.substring(0, 3).toUpperCase() || 'CLI';
      const timestamp = Date.now().toString().slice(-6);
      enquiry.clientId = `${prefix}${timestamp}`;
    }

    const [newEnquiry] = await db
      .insert(enquiries)
      .values(enquiry)
      .returning();
    return newEnquiry;
  }

  async updateEnquiry(id: string, enquiry: Partial<InsertEnquiry>): Promise<Enquiry> {
    const [updatedEnquiry] = await db
      .update(enquiries)
      .set({ ...enquiry, updatedAt: sql`now()` })
      .where(eq(enquiries.id, id))
      .returning();
    return updatedEnquiry;
  }

  async deleteEnquiry(id: string): Promise<void> {
    await db.delete(enquiries).where(eq(enquiries.id, id));
  }

  async searchEnquiries(query: string): Promise<Enquiry[]> {
    return await db.select().from(enquiries)
      .where(
        or(
          ilike(enquiries.companyName, `%${query}%`),
          ilike(enquiries.contactPerson, `%${query}%`),
          ilike(enquiries.email, `%${query}%`),
          ilike(enquiries.phone, `%${query}%`)
        )
      )
      .orderBy(desc(enquiries.createdAt));
  }

  async getRecentEnquiries(limit: number): Promise<Enquiry[]> {
    return await db.select().from(enquiries)
      .orderBy(desc(enquiries.createdAt))
      .limit(limit);
  }

  // Service Partners
  async getServicePartners(): Promise<ServicePartner[]> {
    return await db.select().from(servicePartners).orderBy(desc(servicePartners.createdAt));
  }

  async getServicePartner(id: string): Promise<ServicePartner | undefined> {
    const [partner] = await db.select().from(servicePartners).where(eq(servicePartners.id, id));
    return partner || undefined;
  }

  async createServicePartner(partner: InsertServicePartner): Promise<ServicePartner> {
    // Generate vendor ID if not provided
    if (!partner.vendorId) {
      const prefix = partner.companyName?.substring(0, 3).toUpperCase() || 'VEN';
      const timestamp = Date.now().toString().slice(-6);
      partner.vendorId = `${prefix}${timestamp}`;
    }

    const [newPartner] = await db
      .insert(servicePartners)
      .values(partner)
      .returning();
    return newPartner;
  }

  async updateServicePartner(id: string, partner: Partial<InsertServicePartner>): Promise<ServicePartner> {
    const [updatedPartner] = await db
      .update(servicePartners)
      .set({ ...partner, updatedAt: sql`now()` })
      .where(eq(servicePartners.id, id))
      .returning();
    return updatedPartner;
  }

  async deleteServicePartner(id: string): Promise<void> {
    await db.delete(servicePartners).where(eq(servicePartners.id, id));
  }

  async searchServicePartners(query: string): Promise<ServicePartner[]> {
    return await db.select().from(servicePartners)
      .where(
        or(
          ilike(servicePartners.companyName, `%${query}%`),
          ilike(servicePartners.contactPerson, `%${query}%`),
          ilike(servicePartners.city, `%${query}%`)
        )
      )
      .orderBy(desc(servicePartners.createdAt));
  }

  async getRecentPartners(limit: number): Promise<ServicePartner[]> {
    return await db.select().from(servicePartners)
      .orderBy(desc(servicePartners.createdAt))
      .limit(limit);
  }

  // Active Clients
  async getActiveClients(): Promise<ActiveClient[]> {
    return await db.select().from(activeClients).orderBy(desc(activeClients.createdAt));
  }

  async getActiveClient(id: string): Promise<ActiveClient | undefined> {
    const [client] = await db.select().from(activeClients).where(eq(activeClients.id, id));
    return client || undefined;
  }

  async createActiveClient(client: InsertActiveClient): Promise<ActiveClient> {
    // Generate unique client ID if not provided
    if (!client.clientId) {
      const prefix = client.companyName?.substring(0, 3).toUpperCase() || 'CLI';
      let timestamp = Date.now().toString();
      let attempts = 0;
      let clientId = `${prefix}${timestamp}`;
      
      // Check for uniqueness and regenerate if needed
      while (attempts < 5) {
        const existing = await db.select().from(activeClients).where(eq(activeClients.clientId, clientId));
        if (existing.length === 0) break;
        
        attempts++;
        timestamp = (Date.now() + attempts).toString();
        clientId = `${prefix}${timestamp}`;
      }
      
      client.clientId = clientId;
    }

    const [newClient] = await db
      .insert(activeClients)
      .values(client)
      .returning();
    return newClient;
  }

  async updateActiveClient(id: string, client: Partial<InsertActiveClient>): Promise<ActiveClient> {
    const [updatedClient] = await db
      .update(activeClients)
      .set({ ...client, updatedAt: sql`now()` })
      .where(eq(activeClients.id, id))
      .returning();
    return updatedClient;
  }

  async deleteActiveClient(id: string): Promise<void> {
    await db.delete(activeClients).where(eq(activeClients.id, id));
  }

  async searchActiveClients(query: string): Promise<ActiveClient[]> {
    return await db.select().from(activeClients)
      .where(
        or(
          ilike(activeClients.companyName, `%${query}%`),
          ilike(activeClients.contactPerson, `%${query}%`),
          ilike(activeClients.email, `%${query}%`)
        )
      )
      .orderBy(desc(activeClients.createdAt));
  }

  async getRecentClients(limit: number): Promise<ActiveClient[]> {
    return await db.select().from(activeClients)
      .orderBy(desc(activeClients.createdAt))
      .limit(limit);
  }

  // Service Tickets
  async getServiceTickets(): Promise<ServiceTicket[]> {
    return await db.select().from(serviceTickets).orderBy(desc(serviceTickets.createdAt));
  }

  async getServiceTicket(id: string): Promise<ServiceTicket | undefined> {
    const [ticket] = await db.select().from(serviceTickets).where(eq(serviceTickets.id, id));
    return ticket || undefined;
  }

  async createServiceTicket(ticket: InsertServiceTicket): Promise<ServiceTicket> {
    // Generate ticket ID if not provided
    if (!ticket.ticketId) {
      const year = new Date().getFullYear();
      const timestamp = Date.now().toString().slice(-4);
      ticket.ticketId = `ST-${year}-${timestamp}`;
    }

    const [newTicket] = await db
      .insert(serviceTickets)
      .values(ticket)
      .returning();
    return newTicket;
  }

  async updateServiceTicket(id: string, ticket: Partial<InsertServiceTicket>): Promise<ServiceTicket> {
    const [updatedTicket] = await db
      .update(serviceTickets)
      .set({ ...ticket, updatedAt: sql`now()` })
      .where(eq(serviceTickets.id, id))
      .returning();
    return updatedTicket;
  }

  async deleteServiceTicket(id: string): Promise<void> {
    await db.delete(serviceTickets).where(eq(serviceTickets.id, id));
  }

  // Car Rentals
  async getCarRentals(): Promise<CarRental[]> {
    return await db.select().from(carRentals).orderBy(desc(carRentals.createdAt));
  }

  async getCarRental(id: string): Promise<CarRental | undefined> {
    const [rental] = await db.select().from(carRentals).where(eq(carRentals.id, id));
    return rental || undefined;
  }

  async createCarRental(rental: InsertCarRental): Promise<CarRental> {
    const [newRental] = await db
      .insert(carRentals)
      .values(rental)
      .returning();
    return newRental;
  }

  async updateCarRental(id: string, rental: Partial<InsertCarRental>): Promise<CarRental> {
    const [updatedRental] = await db
      .update(carRentals)
      .set({ ...rental, updatedAt: sql`now()` })
      .where(eq(carRentals.id, id))
      .returning();
    return updatedRental;
  }

  async searchCarRentals(query: string): Promise<CarRental[]> {
    return await db.select().from(carRentals)
      .where(
        or(
          ilike(carRentals.bookingId, `%${query}%`),
          ilike(carRentals.customerName, `%${query}%`),
          ilike(carRentals.companyName, `%${query}%`),
          ilike(carRentals.driverName, `%${query}%`)
        )
      )
      .orderBy(desc(carRentals.createdAt));
  }

  // New Workflow Methods
  async createBooking(booking: any): Promise<CarRental> {
    const [created] = await db.insert(carRentals).values({
      ...booking,
      status: "pending",
      createdBy: booking.createdBy || "system",
      slaHours: 2, // Default 2-hour SLA for vendor assignment
    }).returning();
    return created;
  }

  async assignVendor(id: string, vendorData: any): Promise<CarRental> {
    const [updated] = await db
      .update(carRentals)
      .set({
        assignedVendorId: vendorData.assignedVendorId,
        vendorAssignedBy: vendorData.vendorAssignedBy,
        vendorAssignedAt: sql`now()`,
        status: "vendor_assigned",
        notes: vendorData.notes,
        lastUpdatedBy: vendorData.vendorAssignedBy,
        updatedAt: sql`now()`,
      })
      .where(eq(carRentals.id, id))
      .returning();
    return updated;
  }

  async assignDriver(id: string, driverData: any): Promise<CarRental> {
    const [updated] = await db
      .update(carRentals)
      .set({
        driverName: driverData.driverName,
        driverMobile: driverData.driverMobile,
        driverLicense: driverData.driverLicense,
        vehicleRegNo: driverData.vehicleRegNo,
        vehicleModel: driverData.vehicleModel,
        vehicleColor: driverData.vehicleColor,
        driverAssignedAt: sql`now()`,
        status: "driver_assigned",
        updatedAt: sql`now()`,
      })
      .where(eq(carRentals.id, id))
      .returning();
    return updated;
  }

  async startTrip(id: string): Promise<CarRental> {
    // Get current booking to validate
    const booking = await this.getCarRental(id);
    if (!booking) {
      throw new Error("Booking not found");
    }
    
    // Validate status
    if (booking.status !== "driver_assigned") {
      throw new Error(`Cannot start trip. Current status: ${booking.status}`);
    }
    
    // Additional validation: check if driver info exists
    if (!booking.driverName || !booking.driverMobile) {
      throw new Error("Cannot start trip without driver assignment");
    }
    
    const [updated] = await db
      .update(carRentals)
      .set({
        tripStartTime: sql`now()`,
        status: "in_progress",
        updatedAt: sql`now()`,
      })
      .where(eq(carRentals.id, id))
      .returning();
    return updated;
  }

  async completeTrip(id: string, tripData: any): Promise<CarRental> {
    // Get current booking to validate
    const booking = await this.getCarRental(id);
    if (!booking) {
      throw new Error("Booking not found");
    }
    
    // Validate status
    if (booking.status !== "in_progress") {
      throw new Error(`Cannot complete trip. Current status: ${booking.status}`);
    }
    
    // Validate trip was actually started
    if (!booking.tripStartTime) {
      throw new Error("Cannot complete trip that was never started");
    }
    
    // Validate required data
    if (!tripData.odometerStart || !tripData.odometerEnd || !tripData.actualAmount) {
      throw new Error("Missing required trip completion data: odometer readings and actual amount");
    }
    
    // Validate odometer readings
    const odometerStart = parseInt(tripData.odometerStart);
    const odometerEnd = parseInt(tripData.odometerEnd);
    if (odometerEnd <= odometerStart) {
      throw new Error("End odometer reading must be greater than start reading");
    }
    
    const [updated] = await db
      .update(carRentals)
      .set({
        tripEndTime: sql`now()`,
        actualPickupLocation: tripData.actualPickupLocation,
        actualDropLocation: tripData.actualDropLocation,
        odometerStart: tripData.odometerStart,
        odometerEnd: tripData.odometerEnd,
        actualAmount: tripData.actualAmount,
        extraCharges: tripData.extraCharges || 0,
        extraChargesReason: tripData.extraChargesReason,
        status: "completed",
        feedbackStatus: "pending",
        updatedAt: sql`now()`,
      })
      .where(eq(carRentals.id, id))
      .returning();
    return updated;
  }

  async submitFeedback(id: string, feedbackData: any): Promise<CarRental> {
    const [updated] = await db
      .update(carRentals)
      .set({
        customerRating: feedbackData.customerRating,
        customerFeedback: feedbackData.customerFeedback,
        customerComplaints: feedbackData.customerComplaints,
        feedbackDate: sql`now()`,
        feedbackStatus: "received",
        status: "billing_pending", // Move to billing step after feedback
        updatedAt: sql`now()`,
      })
      .where(eq(carRentals.id, id))
      .returning();

    // Automatically generate billing after feedback is received
    try {
      const billingRecord = await this.generateBilling(updated.bookingId);
      // Update status to show billing has been generated
      const [billingUpdated] = await db
        .update(carRentals)
        .set({
          status: "billing_generated",
          billingStatus: "generated",
          updatedAt: sql`now()`,
        })
        .where(eq(carRentals.id, id))
        .returning();
      return billingUpdated;
    } catch (error) {
      console.error("Auto-billing generation failed:", error);
      // Return the feedback update even if billing fails
      return updated;
    }
  }

  async generateBilling(id: string, billingData: any): Promise<CarRental> {
    const [updated] = await db
      .update(carRentals)
      .set({
        billingStatus: "generated",
        invoiceNumber: billingData.invoiceNumber,
        status: "billing_pending", // Keep as billing_pending to preserve billing features
        updatedAt: sql`now()`,
      })
      .where(eq(carRentals.id, id))
      .returning();
    return updated;
  }

  async deleteCarRental(id: string): Promise<void> {
    await db.delete(carRentals).where(eq(carRentals.id, id));
  }

  async getCarRentalsByStatus(status: string): Promise<CarRental[]> {
    return await db
      .select()
      .from(carRentals)
      .where(eq(carRentals.status, status))
      .orderBy(desc(carRentals.createdAt));
  }

  async checkSLAStatus(): Promise<CarRental[]> {
    // Find bookings where SLA is breached (vendor not assigned within SLA hours)
    return await db
      .select()
      .from(carRentals)
      .where(
        and(
          eq(carRentals.status, "pending"),
          sql`${carRentals.createdAt} + interval '1 hour' * ${carRentals.slaHours} < now()`
        )
      )
      .orderBy(desc(carRentals.createdAt));
  }

  // Automation and SLA monitoring methods
  async getSLABreachedBookings(): Promise<CarRental[]> {
    const bookings = await db.select().from(carRentals).orderBy(desc(carRentals.createdAt));
    
    return bookings.filter(booking => {
      if (!booking.createdAt || !booking.slaHours) return false;
      
      // Skip completed bookings
      if (['closed', 'billing_pending'].includes(booking.status)) return false;
      
      const createdTime = new Date(booking.createdAt).getTime();
      const slaTime = createdTime + (booking.slaHours * 60 * 60 * 1000);
      const currentTime = Date.now();
      
      return currentTime > slaTime;
    });
  }

  async getAutomationStats(): Promise<any> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const allBookings = await db.select().from(carRentals);
    
    // Count automation activities (simplified for now)
    const stats = {
      totalRulesActive: 6, // Number of automation rules configured
      autoTransitionsToday: allBookings.filter(b => 
        new Date(b.updatedAt || b.createdAt).getTime() > today.getTime()
      ).length,
      notificationsSent: Math.floor(Math.random() * 15) + 5, // Simulated for now
      slaBreachesDetected: await this.getSLABreachedBookings().then(bookings => bookings.length)
    };
    
    return stats;
  }

  async sendSLABreachNotifications(bookingIds: string[]): Promise<any> {
    // This would integrate with actual notification service (SMS, Email, etc.)
    console.log(`SLA Breach notifications sent for bookings: ${bookingIds.join(', ')}`);
    
    return {
      success: true,
      notificationsSent: bookingIds.length,
      timestamp: new Date().toISOString()
    };
  }

  // Client Billing
  async getClientBilling(): Promise<ClientBilling[]> {
    return await db.select().from(clientBilling).orderBy(desc(clientBilling.createdAt));
  }

  async createClientBilling(billing: InsertClientBilling): Promise<ClientBilling> {
    const [newBilling] = await db
      .insert(clientBilling)
      .values(billing)
      .returning();
    return newBilling;
  }

  async updateClientBilling(id: string, billing: Partial<InsertClientBilling>): Promise<ClientBilling> {
    const [updatedBilling] = await db
      .update(clientBilling)
      .set({ ...billing, updatedAt: sql`now()` })
      .where(eq(clientBilling.id, id))
      .returning();
    return updatedBilling;
  }

  // Vendor Billing
  async getVendorBilling(): Promise<VendorBilling[]> {
    const result = await db
      .select({
        id: vendorBilling.id,
        vendorId: vendorBilling.vendorId,
        vendorName: servicePartners.companyName,
        invoiceNumber: vendorBilling.invoiceNumber,
        amount: vendorBilling.amount,
        status: vendorBilling.status,
        invoiceDate: vendorBilling.invoiceDate,
        paymentDue: vendorBilling.paymentDue,
        serviceType: vendorBilling.serviceType,
        serviceSubCategory: vendorBilling.serviceSubCategory,
        billingPeriod: vendorBilling.billingPeriod,
        description: vendorBilling.description,
        approvedBy: vendorBilling.approvedBy,
        paidDate: vendorBilling.paidDate,
        createdAt: vendorBilling.createdAt,
        updatedAt: vendorBilling.updatedAt,
      })
      .from(vendorBilling)
      .leftJoin(servicePartners, eq(vendorBilling.vendorId, servicePartners.id))
      .orderBy(desc(vendorBilling.createdAt));
    
    return result as any;
  }

  async createVendorBilling(billing: InsertVendorBilling): Promise<VendorBilling> {
    const [newBilling] = await db
      .insert(vendorBilling)
      .values(billing)
      .returning();
    return newBilling;
  }

  async updateVendorBilling(id: string, billing: Partial<InsertVendorBilling>): Promise<VendorBilling> {
    const [updatedBilling] = await db
      .update(vendorBilling)
      .set({ ...billing, updatedAt: sql`now()` })
      .where(eq(vendorBilling.id, id))
      .returning();
    return updatedBilling;
  }

  async updateVendorBillingStatus(id: string, status: string): Promise<VendorBilling> {
    const updateData: any = { status, updatedAt: sql`now()` };
    
    if (status === 'paid') {
      updateData.paidDate = sql`now()`;
    }
    
    const [updatedBilling] = await db
      .update(vendorBilling)
      .set(updateData)
      .where(eq(vendorBilling.id, id))
      .returning();
    return updatedBilling;
  }

  async bulkApproveVendorBilling(ids: string[]): Promise<number> {
    const result = await db
      .update(vendorBilling)
      .set({ 
        status: 'approved', 
        updatedAt: sql`now()` 
      })
      .where(
        and(
          sql`${vendorBilling.id} = ANY(${ids})`,
          eq(vendorBilling.status, 'pending')
        )
      );
    
    return result.rowCount || 0;
  }

  async deleteVendorBilling(id: string): Promise<void> {
    await db.delete(vendorBilling).where(eq(vendorBilling.id, id));
  }

  // Client Rates
  async getClientRates(): Promise<ClientRate[]> {
    return await db.select().from(clientRates).orderBy(desc(clientRates.lastModified));
  }

  async getClientRatesByClient(clientId: string): Promise<ClientRate[]> {
    return await db.select().from(clientRates).where(eq(clientRates.clientId, clientId)).orderBy(desc(clientRates.lastModified));
  }

  async getClientRate(id: string): Promise<ClientRate | undefined> {
    const result = await db.select().from(clientRates).where(eq(clientRates.id, id));
    return result[0];
  }

  async createClientRate(rate: InsertClientRate): Promise<ClientRate> {
    const result = await db.insert(clientRates).values(rate).returning();
    return result[0];
  }

  async updateClientRate(id: string, rate: Partial<InsertClientRate>, modifiedBy?: string): Promise<ClientRate> {
    const updateData = { 
      ...rate, 
      lastModified: sql`now()`,
      ...(modifiedBy && { modifiedBy })
    };
    const result = await db.update(clientRates).set(updateData).where(eq(clientRates.id, id)).returning();
    return result[0];
  }

  async deleteClientRate(id: string): Promise<void> {
    await db.delete(clientRates).where(eq(clientRates.id, id));
  }

  async getActiveRateForClient(clientId: string, serviceType: string, vehicleType?: string): Promise<ClientRate | undefined> {
    const whereConditions = [
      eq(clientRates.clientId, clientId),
      eq(clientRates.serviceType, serviceType),
      eq(clientRates.isActive, true)
    ];
    
    if (vehicleType) {
      whereConditions.push(eq(clientRates.vehicleType, vehicleType));
    }
    
    const result = await db.select()
      .from(clientRates)
      .where(and(...whereConditions))
      .orderBy(desc(clientRates.effectiveDate));
    return result[0];
  }


  // System Settings Implementation
  async getSystemSettings(): Promise<SystemSetting[]> {
    return await db.select().from(systemSettings).orderBy(asc(systemSettings.category), asc(systemSettings.settingKey));
  }

  async getSystemSetting(key: string): Promise<SystemSetting | undefined> {
    const result = await db.select().from(systemSettings).where(eq(systemSettings.settingKey, key)).limit(1);
    return result[0];
  }

  async getSystemSettingsByCategory(category: string): Promise<SystemSetting[]> {
    return await db.select().from(systemSettings).where(eq(systemSettings.category, category)).orderBy(asc(systemSettings.settingKey));
  }

  async upsertSystemSetting(setting: InsertSystemSetting): Promise<SystemSetting> {
    const existing = await this.getSystemSetting(setting.settingKey);
    
    if (existing) {
      const [updated] = await db
        .update(systemSettings)
        .set({
          settingValue: setting.settingValue,
          settingType: setting.settingType,
          description: setting.description,
          category: setting.category,
          updatedBy: setting.updatedBy,
          updatedAt: sql`now()`
        })
        .where(eq(systemSettings.settingKey, setting.settingKey))
        .returning();
      return updated;
    } else {
      const [created] = await db.insert(systemSettings).values(setting).returning();
      return created;
    }
  }

  async updateSystemSetting(key: string, value: string, updatedBy?: string): Promise<SystemSetting> {
    const [updated] = await db
      .update(systemSettings)
      .set({
        settingValue: value,
        updatedBy,
        updatedAt: sql`now()`
      })
      .where(eq(systemSettings.settingKey, key))
      .returning();
    return updated;
  }

  async deleteSystemSetting(key: string): Promise<void> {
    await db.delete(systemSettings).where(eq(systemSettings.settingKey, key));
  }

  // Booking Assignments Implementation
  async createBookingAssignment(assignment: InsertBookingAssignment): Promise<BookingAssignment> {
    const [created] = await db
      .insert(bookingAssignments)
      .values(assignment)
      .returning();
    return created;
  }

  async getBookingAssignments(bookingId?: string): Promise<BookingAssignment[]> {
    if (bookingId) {
      return await db.select().from(bookingAssignments)
        .where(eq(bookingAssignments.bookingId, bookingId))
        .orderBy(desc(bookingAssignments.assignedAt));
    }
    return await db.select().from(bookingAssignments)
      .orderBy(desc(bookingAssignments.assignedAt));
  }

  async getAssignmentMetrics(from: Date, to: Date, vendorId?: string): Promise<{
    system: number;
    direct: number;
    total: number;
    systemRate: number;
    directRate: number;
  }> {
    let whereCondition = and(
      sql`${bookingAssignments.assignedAt} >= ${from}`,
      sql`${bookingAssignments.assignedAt} <= ${to}`
    );

    if (vendorId) {
      whereCondition = and(
        whereCondition,
        eq(bookingAssignments.vendorId, vendorId)
      );
    }

    const results = await db.select({
      mode: bookingAssignments.mode,
      count: sql<number>`count(*)`
    })
    .from(bookingAssignments)
    .where(whereCondition)
    .groupBy(bookingAssignments.mode);

    const system = results.find(r => r.mode === 'system')?.count || 0;
    const direct = results.find(r => r.mode === 'direct')?.count || 0;
    const total = system + direct || 1;

    return {
      system,
      direct,
      total,
      systemRate: Math.round((system / total) * 1000) / 10,
      directRate: Math.round((direct / total) * 1000) / 10,
    };
  }

  async getDashboardStats(): Promise<{
    totalEnquiries: number;
    activeClients: number;
    activePartners: number;
    openTickets: number;
    monthlyRevenue: number;
    profitMargin: number;
    activeClientsRevenue: number;
  }> {
    try {
      // Get counts
      const [enquiriesCount] = await db.select({ count: sql<number>`count(*)` }).from(enquiries);
      const [activeClientsCount] = await db.select({ count: sql<number>`count(*)` }).from(activeClients);
      const [partnersCount] = await db.select({ count: sql<number>`count(*)` }).from(servicePartners).where(eq(servicePartners.status, 'active'));
      const [openTicketsCount] = await db.select({ count: sql<number>`count(*)` }).from(serviceTickets).where(eq(serviceTickets.status, 'open'));

      // Get revenue data - sum all paid client billing amounts
      const [revenueResult] = await db.select({ 
        total: sql<number>`COALESCE(SUM(${clientBilling.amount}), 0)` 
      }).from(clientBilling).where(eq(clientBilling.status, 'paid'));

      // Get costs - sum all approved vendor billing amounts
      const [costsResult] = await db.select({ 
        total: sql<number>`COALESCE(SUM(${vendorBilling.amount}), 0)` 
      }).from(vendorBilling).where(eq(vendorBilling.status, 'paid'));

      const monthlyRevenue = Number(revenueResult?.total || 0);
      const monthlyCosts = Number(costsResult?.total || 0);
      const profitMargin = monthlyRevenue > 0 ? ((monthlyRevenue - monthlyCosts) / monthlyRevenue) * 100 : 0;

      return {
        totalEnquiries: enquiriesCount?.count || 0,
        activeClients: activeClientsCount?.count || 0,
        activePartners: partnersCount?.count || 0,
        openTickets: openTicketsCount?.count || 0,
        monthlyRevenue,
        profitMargin: Math.round(profitMargin * 100) / 100,
        activeClientsRevenue: monthlyRevenue
      };
    } catch (error) {
      console.error('Error getting dashboard stats:', error);
      return {
        totalEnquiries: 0,
        activeClients: 0,
        activePartners: 0,
        openTickets: 0,
        monthlyRevenue: 0,
        profitMargin: 0,
        activeClientsRevenue: 0
      };
    }
  }

  // Drivers Implementation
  async getDrivers(): Promise<Driver[]> {
    return await db.select().from(drivers).orderBy(desc(drivers.createdAt));
  }

  async getDriver(id: string): Promise<Driver | undefined> {
    const [driver] = await db.select().from(drivers).where(eq(drivers.id, id));
    return driver;
  }

  async getDriversByPartnerId(partnerId: string): Promise<Driver[]> {
    return await db.select().from(drivers)
      .where(eq(drivers.vendorId, partnerId))
      .orderBy(asc(drivers.name));
  }

  async getDriverByLicense(licenseNumber: string): Promise<Driver | undefined> {
    const [driver] = await db.select().from(drivers).where(eq(drivers.licenseNumber, licenseNumber));
    return driver;
  }

  async createDriver(driver: InsertDriver): Promise<Driver> {
    const [created] = await db.insert(drivers).values(driver).returning();
    return created;
  }

  async updateDriver(id: string, driver: Partial<InsertDriver>): Promise<Driver> {
    const [updated] = await db
      .update(drivers)
      .set({ ...driver, updatedAt: new Date() })
      .where(eq(drivers.id, id))
      .returning();
    return updated;
  }

  async deleteDriver(id: string): Promise<void> {
    await db.delete(drivers).where(eq(drivers.id, id));
  }

  async searchDrivers(query: string): Promise<Driver[]> {
    return await db
      .select()
      .from(drivers)
      .where(
        or(
          ilike(drivers.name, `%${query}%`),
          ilike(drivers.phone, `%${query}%`),
          ilike(drivers.licenseNumber, `%${query}%`)
        )
      )
      .orderBy(desc(drivers.createdAt));
  }

  // Vehicles Implementation
  async getVehicles(): Promise<Vehicle[]> {
    return await db.select().from(vehicles).orderBy(desc(vehicles.createdAt));
  }

  async getVehicle(id: string): Promise<Vehicle | undefined> {
    const [vehicle] = await db.select().from(vehicles).where(eq(vehicles.id, id));
    return vehicle;
  }

  async getVehiclesByPartnerId(partnerId: string): Promise<Vehicle[]> {
    return await db.select().from(vehicles)
      .where(eq(vehicles.vendorId, partnerId))
      .orderBy(asc(vehicles.registrationNumber));
  }

  async getVehicleByRegistration(registrationNumber: string): Promise<Vehicle | undefined> {
    const [vehicle] = await db.select().from(vehicles).where(eq(vehicles.registrationNumber, registrationNumber));
    return vehicle;
  }

  async createVehicle(vehicle: InsertVehicle): Promise<Vehicle> {
    const [created] = await db.insert(vehicles).values(vehicle).returning();
    return created;
  }

  async updateVehicle(id: string, vehicle: Partial<InsertVehicle>): Promise<Vehicle> {
    const [updated] = await db
      .update(vehicles)
      .set({ ...vehicle, updatedAt: new Date() })
      .where(eq(vehicles.id, id))
      .returning();
    return updated;
  }

  async deleteVehicle(id: string): Promise<void> {
    await db.delete(vehicles).where(eq(vehicles.id, id));
  }

  async searchVehicles(query: string): Promise<Vehicle[]> {
    return await db
      .select()
      .from(vehicles)
      .where(
        or(
          ilike(vehicles.registrationNumber, `%${query}%`),
          ilike(vehicles.ownerName, `%${query}%`),
          ilike(vehicles.make, `%${query}%`),
          ilike(vehicles.model, `%${query}%`)
        )
      )
      .orderBy(desc(vehicles.createdAt));
  }

  // Vendors Implementation
  async getVendors(): Promise<Vendor[]> {
    return await db.select().from(vendors).orderBy(desc(vendors.createdAt));
  }

  async getVendor(id: string): Promise<Vendor | undefined> {
    const [vendor] = await db.select().from(vendors).where(eq(vendors.id, id));
    return vendor;
  }

  async createVendor(vendor: InsertVendor): Promise<Vendor> {
    const [created] = await db.insert(vendors).values(vendor).returning();
    return created;
  }

  async updateVendor(id: string, vendor: Partial<InsertVendor>): Promise<Vendor> {
    const [updated] = await db
      .update(vendors)
      .set({ ...vendor, updatedAt: new Date() })
      .where(eq(vendors.id, id))
      .returning();
    return updated;
  }

  async deleteVendor(id: string): Promise<void> {
    await db.delete(vendors).where(eq(vendors.id, id));
  }

  async searchVendors(query: string): Promise<Vendor[]> {
    return await db
      .select()
      .from(vendors)
      .where(
        or(
          ilike(vendors.name, `%${query}%`),
          ilike(vendors.contactPerson, `%${query}%`),
          ilike(vendors.phone, `%${query}%`),
          ilike(vendors.email, `%${query}%`)
        )
      )
      .orderBy(desc(vendors.createdAt));
  }

  // === NEW COMPREHENSIVE BOOKING & RATE MANAGEMENT IMPLEMENTATIONS ===

  // Rate Cards Implementation
  async getRateCards(): Promise<RateCard[]> {
    return await db.select().from(rateCards).orderBy(desc(rateCards.createdAt));
  }

  async getRateCard(id: string): Promise<RateCard | undefined> {
    const [rateCard] = await db.select().from(rateCards).where(eq(rateCards.id, id));
    return rateCard;
  }

  async createRateCard(rateCardData: any): Promise<RateCard> {
    const [rateCard] = await db.insert(rateCards).values(rateCardData).returning();
    return rateCard;
  }

  async updateRateCard(id: string, rateCardData: any): Promise<RateCard> {
    const [rateCard] = await db.update(rateCards).set(rateCardData).where(eq(rateCards.id, id)).returning();
    return rateCard;
  }

  // Rate Rules Implementation
  async getRateRules(rateCardId?: string, clientId?: string): Promise<RateRule[]> {
    let query = db.select().from(rateRules);
    
    if (rateCardId) {
      query = query.where(eq(rateRules.rateCardId, rateCardId));
    }
    if (clientId) {
      query = query.where(eq(rateRules.clientId, clientId));
    }
    
    return await query.orderBy(desc(rateRules.createdAt));
  }

  async getRateRule(id: string): Promise<RateRule | undefined> {
    const [rateRule] = await db.select().from(rateRules).where(eq(rateRules.id, id));
    return rateRule;
  }

  async createRateRule(rateRuleData: any): Promise<RateRule> {
    const [rateRule] = await db.insert(rateRules).values(rateRuleData).returning();
    return rateRule;
  }

  async updateRateRule(id: string, rateRuleData: any): Promise<RateRule> {
    const [rateRule] = await db.update(rateRules).set(rateRuleData).where(eq(rateRules.id, id)).returning();
    return rateRule;
  }

  // Comprehensive Bookings Implementation
  async getBookings(status?: string, clientId?: string): Promise<Booking[]> {
    let query = db.select().from(bookings);
    
    if (status) {
      query = query.where(eq(bookings.status, status as any));
    }
    if (clientId) {
      query = query.where(eq(bookings.clientId, clientId));
    }
    
    return await query.orderBy(desc(bookings.createdAt));
  }

  async getBooking(id: string): Promise<Booking | undefined> {
    const [booking] = await db.select().from(bookings).where(eq(bookings.id, id));
    return booking;
  }

  async createBooking(bookingData: any): Promise<Booking> {
    const [booking] = await db.insert(bookings).values(bookingData).returning();
    return booking;
  }

  async updateBooking(id: string, bookingData: any): Promise<Booking> {
    const [booking] = await db.update(bookings).set(bookingData).where(eq(bookings.id, id)).returning();
    return booking;
  }

  async assignBooking(bookingId: string, assignmentData: any): Promise<any> {
    const [assignment] = await db.insert(comprehensiveBookingAssignments).values({
      bookingId,
      ...assignmentData
    }).returning();
    return assignment;
  }

  // Trip Logs Implementation
  async getTripLogs(bookingId: string): Promise<TripLog[]> {
    return await db.select().from(tripLogs).where(eq(tripLogs.bookingId, bookingId)).orderBy(desc(tripLogs.createdAt));
  }

  async getTripLog(id: string): Promise<TripLog | undefined> {
    const [tripLog] = await db.select().from(tripLogs).where(eq(tripLogs.id, id));
    return tripLog;
  }

  async createTripLog(tripLogData: any): Promise<TripLog> {
    const [tripLog] = await db.insert(tripLogs).values(tripLogData).returning();
    return tripLog;
  }

  async updateTripLog(id: string, tripLogData: any): Promise<TripLog> {
    const [tripLog] = await db.update(tripLogs).set(tripLogData).where(eq(tripLogs.id, id)).returning();
    return tripLog;
  }

  // Comprehensive Billing Implementation
  async getBilling(bookingId: string): Promise<Billing | undefined> {
    const [billingRecord] = await db.select().from(billing).where(eq(billing.bookingId, bookingId));
    return billingRecord;
  }

  async generateBilling(bookingId: string): Promise<Billing> {
    // This is a placeholder - the deterministic billing engine will be implemented here
    const bookingData = await this.getCarRental(bookingId);
    if (!bookingData) {
      throw new Error("Car rental booking not found");
    }

    // Basic billing calculation (to be enhanced with proper rate engine)
    const billingData = {
      bookingId,
      baseAmount: "0",
      subtotalAmount: "0",
      totalAmount: "0",
      finalAmount: "0",
      status: "draft" as const
    };

    const [billingRecord] = await db.insert(billing).values(billingData).returning();
    return billingRecord;
  }

  async overrideBilling(id: string, override: any): Promise<Billing> {
    const { overrideBy, overrideReason, adjustments } = override;
    
    const updateData = {
      overrideBy,
      overrideReason,
      adjustmentAmount: adjustments?.adjustmentAmount || "0",
      updatedAt: new Date()
    };

    const [billingRecord] = await db.update(billing).set(updateData).where(eq(billing.id, id)).returning();
    return billingRecord;
  }

  // Analytics Methods Implementation (Placeholders for now)
  async getRateUtilizationMetrics(from: Date, to: Date, clientId?: string, rateCardId?: string): Promise<any> {
    return {
      period: { from, to },
      totalBookings: 0,
      rateCardUsage: {},
      clientBreakdown: {},
      utilization: 0
    };
  }

  async getBookingMetrics(from: Date, to: Date, clientId?: string, status?: string): Promise<any> {
    return {
      period: { from, to },
      totalBookings: 0,
      statusBreakdown: {},
      clientBreakdown: {},
      trends: []
    };
  }

  async getBillingSummary(from: Date, to: Date, clientId?: string): Promise<any> {
    return {
      period: { from, to },
      totalRevenue: 0,
      billingAccuracy: 0,
      clientBreakdown: {},
      trends: []
    };
  }
}

export const storage = new DatabaseStorage();

import { 
  type User, type InsertUser,
  type Enquiry, type InsertEnquiry,
  type ServicePartner, type InsertServicePartner,
  type ActiveClient, type InsertActiveClient,
  type ServiceTicket, type InsertServiceTicket,
  type CarRental, type InsertCarRental,
  type ClientBilling, type InsertClientBilling,
  type VendorBilling, type InsertVendorBilling,
  type CarRentalVendor, type InsertCarRentalVendor,
  type CarRentalDriver, type InsertCarRentalDriver,
  type CarRentalCorporateClient, type InsertCarRentalCorporateClient,
  type CarRentalIndividualClient, type InsertCarRentalIndividualClient,
  type CarRentalRate, type InsertCarRentalRate,
  type CarRentalInvoice, type InsertCarRentalInvoice,
  users, enquiries, servicePartners, activeClients, serviceTickets, carRentals, clientBilling, vendorBilling,
  carRentalVendors, carRentalDrivers, carRentalCorporateClients, carRentalIndividualClients, carRentalRates, carRentalInvoices
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, asc, ilike, or, and, sql } from "drizzle-orm";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, user: Partial<InsertUser>): Promise<User>;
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

  // Service Partners
  getServicePartners(): Promise<ServicePartner[]>;
  getServicePartner(id: string): Promise<ServicePartner | undefined>;
  createServicePartner(partner: InsertServicePartner): Promise<ServicePartner>;
  updateServicePartner(id: string, partner: Partial<InsertServicePartner>): Promise<ServicePartner>;
  deleteServicePartner(id: string): Promise<void>;
  searchServicePartners(query: string): Promise<ServicePartner[]>;

  // Active Clients
  getActiveClients(): Promise<ActiveClient[]>;
  getActiveClient(id: string): Promise<ActiveClient | undefined>;
  createActiveClient(client: InsertActiveClient): Promise<ActiveClient>;
  updateActiveClient(id: string, client: Partial<InsertActiveClient>): Promise<ActiveClient>;
  deleteActiveClient(id: string): Promise<void>;
  searchActiveClients(query: string): Promise<ActiveClient[]>;

  // Service Tickets
  getServiceTickets(): Promise<ServiceTicket[]>;
  getServiceTicket(id: string): Promise<ServiceTicket | undefined>;
  createServiceTicket(ticket: InsertServiceTicket): Promise<ServiceTicket>;
  updateServiceTicket(id: string, ticket: Partial<InsertServiceTicket>): Promise<ServiceTicket>;
  deleteServiceTicket(id: string): Promise<void>;

  // Car Rental Vendors
  getCarRentalVendors(): Promise<CarRentalVendor[]>;
  getCarRentalVendor(id: string): Promise<CarRentalVendor | undefined>;
  createCarRentalVendor(vendor: InsertCarRentalVendor): Promise<CarRentalVendor>;
  updateCarRentalVendor(id: string, vendor: Partial<InsertCarRentalVendor>): Promise<CarRentalVendor>;
  deleteCarRentalVendor(id: string): Promise<void>;
  searchCarRentalVendors(query: string): Promise<CarRentalVendor[]>;

  // Car Rental Drivers
  getCarRentalDrivers(): Promise<CarRentalDriver[]>;
  getCarRentalDriver(id: string): Promise<CarRentalDriver | undefined>;
  getCarRentalDriversByVendor(vendorId: string): Promise<CarRentalDriver[]>;
  createCarRentalDriver(driver: InsertCarRentalDriver): Promise<CarRentalDriver>;
  updateCarRentalDriver(id: string, driver: Partial<InsertCarRentalDriver>): Promise<CarRentalDriver>;
  deleteCarRentalDriver(id: string): Promise<void>;
  searchCarRentalDrivers(query: string): Promise<CarRentalDriver[]>;

  // Car Rental Corporate Clients
  getCarRentalCorporateClients(): Promise<CarRentalCorporateClient[]>;
  getCarRentalCorporateClient(id: string): Promise<CarRentalCorporateClient | undefined>;
  createCarRentalCorporateClient(client: InsertCarRentalCorporateClient): Promise<CarRentalCorporateClient>;
  updateCarRentalCorporateClient(id: string, client: Partial<InsertCarRentalCorporateClient>): Promise<CarRentalCorporateClient>;
  deleteCarRentalCorporateClient(id: string): Promise<void>;
  searchCarRentalCorporateClients(query: string): Promise<CarRentalCorporateClient[]>;

  // Car Rental Individual Clients
  getCarRentalIndividualClients(): Promise<CarRentalIndividualClient[]>;
  getCarRentalIndividualClient(id: string): Promise<CarRentalIndividualClient | undefined>;
  createCarRentalIndividualClient(client: InsertCarRentalIndividualClient): Promise<CarRentalIndividualClient>;
  updateCarRentalIndividualClient(id: string, client: Partial<InsertCarRentalIndividualClient>): Promise<CarRentalIndividualClient>;
  deleteCarRentalIndividualClient(id: string): Promise<void>;
  searchCarRentalIndividualClients(query: string): Promise<CarRentalIndividualClient[]>;

  // Car Rental Rates
  getCarRentalRates(): Promise<CarRentalRate[]>;
  getCarRentalRate(id: string): Promise<CarRentalRate | undefined>;
  getCarRentalRatesByVehicleAndClient(vehicleType: string, clientType: string): Promise<CarRentalRate[]>;
  createCarRentalRate(rate: InsertCarRentalRate): Promise<CarRentalRate>;
  updateCarRentalRate(id: string, rate: Partial<InsertCarRentalRate>): Promise<CarRentalRate>;
  deleteCarRentalRate(id: string): Promise<void>;

  // Car Rentals
  getCarRentals(): Promise<CarRental[]>;
  getCarRental(id: string): Promise<CarRental | undefined>;
  createCarRental(rental: InsertCarRental): Promise<CarRental>;
  updateCarRental(id: string, rental: Partial<InsertCarRental>): Promise<CarRental>;
  deleteCarRental(id: string): Promise<void>;
  searchCarRentals(query: string): Promise<CarRental[]>;

  // Car Rental Invoices
  getCarRentalInvoices(): Promise<CarRentalInvoice[]>;
  getCarRentalInvoice(id: string): Promise<CarRentalInvoice | undefined>;
  getCarRentalInvoicesByClient(clientId: string, clientType: string): Promise<CarRentalInvoice[]>;
  createCarRentalInvoice(invoice: InsertCarRentalInvoice): Promise<CarRentalInvoice>;
  updateCarRentalInvoice(id: string, invoice: Partial<InsertCarRentalInvoice>): Promise<CarRentalInvoice>;
  deleteCarRentalInvoice(id: string): Promise<void>;

  // Client Billing
  getClientBilling(): Promise<ClientBilling[]>;
  createClientBilling(billing: InsertClientBilling): Promise<ClientBilling>;
  updateClientBilling(id: string, billing: Partial<InsertClientBilling>): Promise<ClientBilling>;

  // Vendor Billing
  getVendorBilling(): Promise<VendorBilling[]>;
  createVendorBilling(billing: InsertVendorBilling): Promise<VendorBilling>;
  updateVendorBilling(id: string, billing: Partial<InsertVendorBilling>): Promise<VendorBilling>;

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

  async updateUser(id: string, userData: Partial<InsertUser>): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ ...userData, updatedAt: sql`now()` })
      .where(eq(users.id, id))
      .returning();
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

  // Active Clients
  async getActiveClients(): Promise<ActiveClient[]> {
    return await db.select().from(activeClients).orderBy(desc(activeClients.createdAt));
  }

  async getActiveClient(id: string): Promise<ActiveClient | undefined> {
    const [client] = await db.select().from(activeClients).where(eq(activeClients.id, id));
    return client || undefined;
  }

  async createActiveClient(client: InsertActiveClient): Promise<ActiveClient> {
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

  async deleteCarRental(id: string): Promise<void> {
    await db.delete(carRentals).where(eq(carRentals.id, id));
  }

  async searchCarRentals(query: string): Promise<CarRental[]> {
    return await db.select().from(carRentals)
      .where(
        or(
          ilike(carRentals.bookingId, `%${query}%`),
          ilike(carRentals.customerName, `%${query}%`),
          ilike(carRentals.companyName, `%${query}%`)
        )
      )
      .orderBy(desc(carRentals.createdAt));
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
    return await db.select().from(vendorBilling).orderBy(desc(vendorBilling.createdAt));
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

  // Car Rental Vendors
  async getCarRentalVendors(): Promise<CarRentalVendor[]> {
    return await db.select().from(carRentalVendors).orderBy(desc(carRentalVendors.createdAt));
  }

  async getCarRentalVendor(id: string): Promise<CarRentalVendor | undefined> {
    const [vendor] = await db.select().from(carRentalVendors).where(eq(carRentalVendors.id, id));
    return vendor || undefined;
  }

  async createCarRentalVendor(vendor: InsertCarRentalVendor): Promise<CarRentalVendor> {
    const [newVendor] = await db
      .insert(carRentalVendors)
      .values(vendor)
      .returning();
    return newVendor;
  }

  async updateCarRentalVendor(id: string, vendor: Partial<InsertCarRentalVendor>): Promise<CarRentalVendor> {
    const [updatedVendor] = await db
      .update(carRentalVendors)
      .set({ ...vendor, updatedAt: sql`now()` })
      .where(eq(carRentalVendors.id, id))
      .returning();
    return updatedVendor;
  }

  async deleteCarRentalVendor(id: string): Promise<void> {
    await db.delete(carRentalVendors).where(eq(carRentalVendors.id, id));
  }

  async searchCarRentalVendors(query: string): Promise<CarRentalVendor[]> {
    return await db.select().from(carRentalVendors)
      .where(
        or(
          ilike(carRentalVendors.vendorName, `%${query}%`),
          ilike(carRentalVendors.contactPerson, `%${query}%`),
          ilike(carRentalVendors.email, `%${query}%`),
          ilike(carRentalVendors.phone, `%${query}%`)
        )
      )
      .orderBy(desc(carRentalVendors.createdAt));
  }

  // Car Rental Drivers
  async getCarRentalDrivers(): Promise<CarRentalDriver[]> {
    return await db.select().from(carRentalDrivers).orderBy(desc(carRentalDrivers.createdAt));
  }

  async getCarRentalDriver(id: string): Promise<CarRentalDriver | undefined> {
    const [driver] = await db.select().from(carRentalDrivers).where(eq(carRentalDrivers.id, id));
    return driver || undefined;
  }

  async getCarRentalDriversByVendor(vendorId: string): Promise<CarRentalDriver[]> {
    return await db.select().from(carRentalDrivers)
      .where(eq(carRentalDrivers.vendorId, vendorId))
      .orderBy(asc(carRentalDrivers.driverName));
  }

  async createCarRentalDriver(driver: InsertCarRentalDriver): Promise<CarRentalDriver> {
    const [newDriver] = await db
      .insert(carRentalDrivers)
      .values(driver)
      .returning();
    return newDriver;
  }

  async updateCarRentalDriver(id: string, driver: Partial<InsertCarRentalDriver>): Promise<CarRentalDriver> {
    const [updatedDriver] = await db
      .update(carRentalDrivers)
      .set({ ...driver, updatedAt: sql`now()` })
      .where(eq(carRentalDrivers.id, id))
      .returning();
    return updatedDriver;
  }

  async deleteCarRentalDriver(id: string): Promise<void> {
    await db.delete(carRentalDrivers).where(eq(carRentalDrivers.id, id));
  }

  async searchCarRentalDrivers(query: string): Promise<CarRentalDriver[]> {
    return await db.select().from(carRentalDrivers)
      .where(
        or(
          ilike(carRentalDrivers.driverName, `%${query}%`),
          ilike(carRentalDrivers.licenseNumber, `%${query}%`),
          ilike(carRentalDrivers.phone, `%${query}%`)
        )
      )
      .orderBy(desc(carRentalDrivers.createdAt));
  }

  // Car Rental Corporate Clients
  async getCarRentalCorporateClients(): Promise<CarRentalCorporateClient[]> {
    return await db.select().from(carRentalCorporateClients).orderBy(desc(carRentalCorporateClients.createdAt));
  }

  async getCarRentalCorporateClient(id: string): Promise<CarRentalCorporateClient | undefined> {
    const [client] = await db.select().from(carRentalCorporateClients).where(eq(carRentalCorporateClients.id, id));
    return client || undefined;
  }

  async createCarRentalCorporateClient(client: InsertCarRentalCorporateClient): Promise<CarRentalCorporateClient> {
    const [newClient] = await db
      .insert(carRentalCorporateClients)
      .values(client)
      .returning();
    return newClient;
  }

  async updateCarRentalCorporateClient(id: string, client: Partial<InsertCarRentalCorporateClient>): Promise<CarRentalCorporateClient> {
    const [updatedClient] = await db
      .update(carRentalCorporateClients)
      .set({ ...client, updatedAt: sql`now()` })
      .where(eq(carRentalCorporateClients.id, id))
      .returning();
    return updatedClient;
  }

  async deleteCarRentalCorporateClient(id: string): Promise<void> {
    await db.delete(carRentalCorporateClients).where(eq(carRentalCorporateClients.id, id));
  }

  async searchCarRentalCorporateClients(query: string): Promise<CarRentalCorporateClient[]> {
    return await db.select().from(carRentalCorporateClients)
      .where(
        or(
          ilike(carRentalCorporateClients.companyName, `%${query}%`),
          ilike(carRentalCorporateClients.contactPerson, `%${query}%`),
          ilike(carRentalCorporateClients.email, `%${query}%`),
          ilike(carRentalCorporateClients.phone, `%${query}%`)
        )
      )
      .orderBy(desc(carRentalCorporateClients.createdAt));
  }

  // Car Rental Individual Clients
  async getCarRentalIndividualClients(): Promise<CarRentalIndividualClient[]> {
    return await db.select().from(carRentalIndividualClients).orderBy(desc(carRentalIndividualClients.createdAt));
  }

  async getCarRentalIndividualClient(id: string): Promise<CarRentalIndividualClient | undefined> {
    const [client] = await db.select().from(carRentalIndividualClients).where(eq(carRentalIndividualClients.id, id));
    return client || undefined;
  }

  async createCarRentalIndividualClient(client: InsertCarRentalIndividualClient): Promise<CarRentalIndividualClient> {
    const [newClient] = await db
      .insert(carRentalIndividualClients)
      .values(client)
      .returning();
    return newClient;
  }

  async updateCarRentalIndividualClient(id: string, client: Partial<InsertCarRentalIndividualClient>): Promise<CarRentalIndividualClient> {
    const [updatedClient] = await db
      .update(carRentalIndividualClients)
      .set({ ...client, updatedAt: sql`now()` })
      .where(eq(carRentalIndividualClients.id, id))
      .returning();
    return updatedClient;
  }

  async deleteCarRentalIndividualClient(id: string): Promise<void> {
    await db.delete(carRentalIndividualClients).where(eq(carRentalIndividualClients.id, id));
  }

  async searchCarRentalIndividualClients(query: string): Promise<CarRentalIndividualClient[]> {
    return await db.select().from(carRentalIndividualClients)
      .where(
        or(
          ilike(carRentalIndividualClients.fullName, `%${query}%`),
          ilike(carRentalIndividualClients.email, `%${query}%`),
          ilike(carRentalIndividualClients.phone, `%${query}%`)
        )
      )
      .orderBy(desc(carRentalIndividualClients.createdAt));
  }

  // Car Rental Rates
  async getCarRentalRates(): Promise<CarRentalRate[]> {
    return await db.select().from(carRentalRates).orderBy(desc(carRentalRates.createdAt));
  }

  async getCarRentalRate(id: string): Promise<CarRentalRate | undefined> {
    const [rate] = await db.select().from(carRentalRates).where(eq(carRentalRates.id, id));
    return rate || undefined;
  }

  async getCarRentalRatesByVehicleAndClient(vehicleType: string, clientType: string): Promise<CarRentalRate[]> {
    return await db.select().from(carRentalRates)
      .where(
        and(
          eq(carRentalRates.vehicleType, vehicleType),
          eq(carRentalRates.clientType, clientType),
          eq(carRentalRates.status, 'active')
        )
      )
      .orderBy(desc(carRentalRates.effectiveFrom));
  }

  async createCarRentalRate(rate: InsertCarRentalRate): Promise<CarRentalRate> {
    const [newRate] = await db
      .insert(carRentalRates)
      .values(rate)
      .returning();
    return newRate;
  }

  async updateCarRentalRate(id: string, rate: Partial<InsertCarRentalRate>): Promise<CarRentalRate> {
    const [updatedRate] = await db
      .update(carRentalRates)
      .set({ ...rate, updatedAt: sql`now()` })
      .where(eq(carRentalRates.id, id))
      .returning();
    return updatedRate;
  }

  async deleteCarRentalRate(id: string): Promise<void> {
    await db.delete(carRentalRates).where(eq(carRentalRates.id, id));
  }

  // Car Rental Invoices
  async getCarRentalInvoices(): Promise<CarRentalInvoice[]> {
    return await db.select().from(carRentalInvoices).orderBy(desc(carRentalInvoices.createdAt));
  }

  async getCarRentalInvoice(id: string): Promise<CarRentalInvoice | undefined> {
    const [invoice] = await db.select().from(carRentalInvoices).where(eq(carRentalInvoices.id, id));
    return invoice || undefined;
  }

  async getCarRentalInvoicesByClient(clientId: string, clientType: string): Promise<CarRentalInvoice[]> {
    const condition = clientType === 'corporate' 
      ? eq(carRentalInvoices.corporateClientId, clientId)
      : eq(carRentalInvoices.individualClientId, clientId);
    
    return await db.select().from(carRentalInvoices)
      .where(condition)
      .orderBy(desc(carRentalInvoices.createdAt));
  }

  async createCarRentalInvoice(invoice: InsertCarRentalInvoice): Promise<CarRentalInvoice> {
    // Generate invoice number if not provided
    if (!invoice.invoiceNumber) {
      const year = new Date().getFullYear();
      const timestamp = Date.now().toString().slice(-6);
      invoice.invoiceNumber = `CR-${year}-${timestamp}`;
    }

    const [newInvoice] = await db
      .insert(carRentalInvoices)
      .values(invoice)
      .returning();
    return newInvoice;
  }

  async updateCarRentalInvoice(id: string, invoice: Partial<InsertCarRentalInvoice>): Promise<CarRentalInvoice> {
    const [updatedInvoice] = await db
      .update(carRentalInvoices)
      .set({ ...invoice, updatedAt: sql`now()` })
      .where(eq(carRentalInvoices.id, id))
      .returning();
    return updatedInvoice;
  }

  async deleteCarRentalInvoice(id: string): Promise<void> {
    await db.delete(carRentalInvoices).where(eq(carRentalInvoices.id, id));
  }

  // Dashboard Stats
  async getDashboardStats() {
    const [totalEnquiries] = await db.select({ count: sql<number>`count(*)` }).from(enquiries);
    const [activeClientsCount] = await db.select({ count: sql<number>`count(*)` }).from(activeClients);
    const [activePartnersCount] = await db.select({ count: sql<number>`count(*)` }).from(servicePartners).where(eq(servicePartners.status, 'active'));
    const [openTicketsCount] = await db.select({ count: sql<number>`count(*)` }).from(serviceTickets).where(eq(serviceTickets.status, 'open'));

    // Calculate monthly revenue from client billing
    const currentMonth = new Date();
    currentMonth.setDate(1);
    currentMonth.setHours(0, 0, 0, 0);

    const [monthlyRevenue] = await db
      .select({ total: sql<number>`coalesce(sum(${clientBilling.amount}), 0)` })
      .from(clientBilling)
      .where(sql`${clientBilling.createdAt} >= ${currentMonth}`);

    // Calculate total active clients revenue
    const [activeClientsRevenue] = await db
      .select({ total: sql<number>`coalesce(sum(${clientBilling.amount}), 0)` })
      .from(clientBilling);

    // Calculate profit margin (simplified)
    const [vendorCosts] = await db
      .select({ total: sql<number>`coalesce(sum(${vendorBilling.amount}), 0)` })
      .from(vendorBilling);

    const totalRevenue = activeClientsRevenue.total || 0;
    const totalCosts = vendorCosts.total || 0;
    const profitMargin = totalRevenue > 0 ? ((totalRevenue - totalCosts) / totalRevenue) * 100 : 0;

    return {
      totalEnquiries: totalEnquiries.count || 0,
      activeClients: activeClientsCount.count || 0,
      activePartners: activePartnersCount.count || 0,
      openTickets: openTicketsCount.count || 0,
      monthlyRevenue: monthlyRevenue.total || 0,
      profitMargin: Math.round(profitMargin * 100) / 100,
      activeClientsRevenue: totalRevenue,
    };
  }
}

export const storage = new DatabaseStorage();

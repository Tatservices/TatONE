import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, decimal, boolean, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  role: text("role").notNull().default("user"), // admin, manager, user
  permissions: jsonb("permissions"), // Array of permission strings
  isActive: boolean("is_active").notNull().default(true),
  lastLogin: timestamp("last_login"),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

export const enquiries = pgTable("enquiries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  clientId: varchar("client_id").unique(),
  date: timestamp("date").notNull(),
  companyName: text("company_name").notNull(),
  contactPerson: text("contact_person").notNull(),
  email: text("email"),
  phone: text("phone").notNull(),
  enquiryMode: text("enquiry_mode").notNull(),
  address: text("address"),
  state: text("state"),
  city: text("city"),
  pinCode: text("pin_code"),
  expectedBudget: decimal("expected_budget"),
  serviceCategories: jsonb("service_categories").notNull(), // Array of {category, subCategory}
  requirements: text("requirements"),
  status: text("status").notNull().default("pending"),
  followUpDate: timestamp("follow_up_date"),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

export const servicePartners = pgTable("service_partners", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  vendorId: varchar("vendor_id").unique(),
  companyName: text("company_name").notNull(),
  contactPerson: text("contact_person").notNull(),
  phone: text("phone").notNull(),
  email: text("email"),
  state: text("state").notNull(),
  city: text("city").notNull(),
  pinCode: text("pin_code").notNull(),
  serviceCategories: jsonb("service_categories").notNull(), // Array of {category, subCategory}
  rateCardReceived: boolean("rate_card_received").default(false),
  rating: decimal("rating"),
  status: text("status").notNull().default("active"),
  documentPath: text("document_path"),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

export const activeClients = pgTable("active_clients", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  clientId: varchar("client_id").unique(),
  companyName: text("company_name").notNull(),
  gstNumber: text("gst_number"),
  contactPerson: text("contact_person"),
  email: text("email"),
  phone: text("phone"),
  billingCycle: text("billing_cycle").notNull(),
  billingType: text("billing_type").notNull(),
  tatSpoc: text("tat_spoc"),
  agreementSigned: boolean("agreement_signed").default(false),
  pocAssigned: boolean("poc_assigned").default(false),
  gstVerified: boolean("gst_verified").default(false),
  bankDetailsReceived: boolean("bank_details_received").default(false),
  description: text("description"),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

// Client Billing table
export const clientBilling = pgTable("client_billing", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  clientId: varchar("client_id").references(() => activeClients.id),
  invoiceNumber: text("invoice_number").notNull().unique(),
  amount: decimal("amount").notNull(),
  status: text("status").notNull().default("pending"), // paid, pending, overdue
  issueDate: timestamp("issue_date").notNull(),
  dueDate: timestamp("due_date").notNull(),
  serviceType: text("service_type").notNull(),
  billingPeriod: text("billing_period").notNull(),
  items: jsonb("items"), // Array of invoice items
  subtotal: decimal("subtotal"),
  taxRate: decimal("tax_rate").default("18"),
  taxAmount: decimal("tax_amount"),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

// Vendor Billing table
export const vendorBilling = pgTable("vendor_billing", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  vendorId: varchar("vendor_id").references(() => servicePartners.id),
  invoiceNumber: text("invoice_number").notNull().unique(),
  amount: decimal("amount").notNull(),
  status: text("status").notNull().default("pending"), // paid, approved, pending
  invoiceDate: timestamp("invoice_date").notNull(),
  paymentDue: timestamp("payment_due").notNull(),
  serviceType: text("service_type").notNull(),
  billingPeriod: text("billing_period").notNull(),
  description: text("description"),
  approvedBy: text("approved_by"),
  paidDate: timestamp("paid_date"),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

export const serviceTickets = pgTable("service_tickets", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  ticketId: varchar("ticket_id").unique(),
  clientId: varchar("client_id").notNull(),
  serviceType: text("service_type").notNull(),
  serviceCategory: text("service_category"),
  serviceSubCategory: text("service_sub_category"),
  clientCustomerStatement: text("client_customer_statement"),
  slaDays: integer("sla_days"),
  slaHours: integer("sla_hours"),
  assignedPartnerId: varchar("assigned_partner_id"),
  partnerSpocName: text("partner_spoc_name"), // For unassigned partners
  priority: text("priority").notNull().default("medium"),
  status: text("status").notNull().default("open"),
  description: text("description"),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

// Car Rental Vendors table
export const carRentalVendors = pgTable("car_rental_vendors", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  vendorName: text("vendor_name").notNull(),
  contactPerson: text("contact_person").notNull(),
  email: text("email"),
  phone: text("phone").notNull(),
  address: text("address"),
  gstNumber: text("gst_number"),
  panNumber: text("pan_number"),
  fleetSize: integer("fleet_size").default(0),
  serviceAreas: jsonb("service_areas"), // Array of cities/areas
  paymentTerms: text("payment_terms"),
  status: text("status").notNull().default("active"), // active, inactive
  rating: decimal("rating"),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

// Car Rental Drivers table
export const carRentalDrivers = pgTable("car_rental_drivers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  vendorId: varchar("vendor_id").references(() => carRentalVendors.id),
  driverName: text("driver_name").notNull(),
  licenseNumber: text("license_number").notNull().unique(),
  phone: text("phone").notNull(),
  address: text("address"),
  emergencyContact: text("emergency_contact"),
  emergencyPhone: text("emergency_phone"),
  vehicleTypes: jsonb("vehicle_types"), // Array of vehicle types they can drive
  licenseExpiry: timestamp("license_expiry"),
  experienceYears: integer("experience_years"),
  status: text("status").notNull().default("available"), // available, busy, inactive
  rating: decimal("rating"),
  totalTrips: integer("total_trips").default(0),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

// Car Rental Corporate Clients table
export const carRentalCorporateClients = pgTable("car_rental_corporate_clients", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  companyName: text("company_name").notNull(),
  contactPerson: text("contact_person").notNull(),
  designation: text("designation"),
  email: text("email"),
  phone: text("phone").notNull(),
  address: text("address"),
  gstNumber: text("gst_number"),
  panNumber: text("pan_number"),
  creditLimit: decimal("credit_limit"),
  paymentTerms: text("payment_terms").default("30 days"),
  billingAddress: text("billing_address"),
  contractStartDate: timestamp("contract_start_date"),
  contractEndDate: timestamp("contract_end_date"),
  discountPercentage: decimal("discount_percentage").default("0"),
  status: text("status").notNull().default("active"), // active, inactive, suspended
  totalBookings: integer("total_bookings").default(0),
  totalAmount: decimal("total_amount").default("0"),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

// Car Rental Individual Clients table
export const carRentalIndividualClients = pgTable("car_rental_individual_clients", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  fullName: text("full_name").notNull(),
  email: text("email"),
  phone: text("phone").notNull(),
  address: text("address"),
  idProofType: text("id_proof_type"), // Aadhar, PAN, Passport, DL
  idProofNumber: text("id_proof_number"),
  emergencyContact: text("emergency_contact"),
  emergencyPhone: text("emergency_phone"),
  preferredVehicleType: text("preferred_vehicle_type"),
  totalBookings: integer("total_bookings").default(0),
  totalAmount: decimal("total_amount").default("0"),
  rating: decimal("rating"),
  status: text("status").notNull().default("active"), // active, inactive, blacklisted
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

// Car Rental Rates table
export const carRentalRates = pgTable("car_rental_rates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  vehicleType: text("vehicle_type").notNull(),
  clientType: text("client_type").notNull(), // corporate, individual
  baseRatePerKm: decimal("base_rate_per_km").notNull(),
  minimumCharge: decimal("minimum_charge").notNull(),
  extraHourRate: decimal("extra_hour_rate"),
  nightChargePercentage: decimal("night_charge_percentage").default("0"),
  outStationRatePerKm: decimal("outstation_rate_per_km"),
  driverAllowancePerDay: decimal("driver_allowance_per_day"),
  tollCharges: text("toll_charges").default("actual"), // actual, included
  parkingCharges: text("parking_charges").default("actual"), // actual, included
  fuelCharges: text("fuel_charges").default("included"), // actual, included
  effectiveFrom: timestamp("effective_from").notNull(),
  effectiveTo: timestamp("effective_to"),
  status: text("status").notNull().default("active"), // active, inactive
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

// Enhanced Car Rental Bookings table
export const carRentals = pgTable("car_rentals", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  bookingId: varchar("booking_id").unique().notNull(),
  clientType: text("client_type").notNull(), // corporate, individual
  corporateClientId: varchar("corporate_client_id").references(() => carRentalCorporateClients.id),
  individualClientId: varchar("individual_client_id").references(() => carRentalIndividualClients.id),
  vendorId: varchar("vendor_id").references(() => carRentalVendors.id),
  driverId: varchar("driver_id").references(() => carRentalDrivers.id),
  rateId: varchar("rate_id").references(() => carRentalRates.id),
  bookingType: text("booking_type").notNull(),
  vehicleType: text("vehicle_type").notNull(),
  acOption: text("ac_option").notNull(),
  vehicleRegNo: text("vehicle_reg_no"),
  pickupDateTime: timestamp("pickup_date_time").notNull(),
  dropDateTime: timestamp("drop_date_time"),
  pickupLocation: text("pickup_location").notNull(),
  dropLocation: text("drop_location"),
  estimatedKm: integer("estimated_km"),
  actualKm: integer("actual_km"),
  estimatedHours: integer("estimated_hours"),
  actualHours: integer("actual_hours"),
  baseAmount: decimal("base_amount"),
  extraCharges: decimal("extra_charges").default("0"),
  discountAmount: decimal("discount_amount").default("0"),
  tollCharges: decimal("toll_charges").default("0"),
  parkingCharges: decimal("parking_charges").default("0"),
  totalAmount: decimal("total_amount"),
  advanceAmount: decimal("advance_amount").default("0"),
  balanceAmount: decimal("balance_amount").default("0"),
  paymentStatus: text("payment_status").default("pending"), // pending, partial, paid
  tripStatus: text("trip_status").default("open"), // open, assigned, in-progress, completed, cancelled
  specialInstructions: text("special_instructions"),
  customerRating: integer("customer_rating"), // 1-5 stars
  driverRating: integer("driver_rating"), // 1-5 stars
  feedback: text("feedback"),
  cancellationReason: text("cancellation_reason"),
  invoiceGenerated: boolean("invoice_generated").default(false),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
  completedAt: timestamp("completed_at"),
});

// Car Rental Invoices table
export const carRentalInvoices = pgTable("car_rental_invoices", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  invoiceNumber: text("invoice_number").notNull().unique(),
  clientType: text("client_type").notNull(), // corporate, individual
  corporateClientId: varchar("corporate_client_id").references(() => carRentalCorporateClients.id),
  individualClientId: varchar("individual_client_id").references(() => carRentalIndividualClients.id),
  invoiceDate: timestamp("invoice_date").notNull(),
  dueDate: timestamp("due_date").notNull(),
  billingPeriodFrom: timestamp("billing_period_from"),
  billingPeriodTo: timestamp("billing_period_to"),
  bookingIds: jsonb("booking_ids"), // Array of booking IDs included in this invoice
  subtotal: decimal("subtotal").notNull(),
  discountAmount: decimal("discount_amount").default("0"),
  taxableAmount: decimal("taxable_amount").notNull(),
  cgstRate: decimal("cgst_rate").default("9"),
  cgstAmount: decimal("cgst_amount").default("0"),
  sgstRate: decimal("sgst_rate").default("9"),
  sgstAmount: decimal("sgst_amount").default("0"),
  igstRate: decimal("igst_rate").default("18"),
  igstAmount: decimal("igst_amount").default("0"),
  totalAmount: decimal("total_amount").notNull(),
  paidAmount: decimal("paid_amount").default("0"),
  balanceAmount: decimal("balance_amount").notNull(),
  paymentStatus: text("payment_status").default("pending"), // pending, partial, paid, overdue
  paymentMethod: text("payment_method"), // cash, cheque, bank_transfer, upi
  transactionReference: text("transaction_reference"),
  paidDate: timestamp("paid_date"),
  notes: text("notes"),
  status: text("status").notNull().default("active"), // active, cancelled, void
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});



// Relations
export const enquiriesRelations = relations(enquiries, ({ one }) => ({
  activeClient: one(activeClients, {
    fields: [enquiries.clientId],
    references: [activeClients.clientId],
  }),
}));

export const activeClientsRelations = relations(activeClients, ({ many, one }) => ({
  enquiry: one(enquiries, {
    fields: [activeClients.clientId],
    references: [enquiries.clientId],
  }),
  tickets: many(serviceTickets),
  clientBilling: many(clientBilling),
}));

export const serviceTicketsRelations = relations(serviceTickets, ({ one }) => ({
  client: one(activeClients, {
    fields: [serviceTickets.clientId],
    references: [activeClients.clientId],
  }),
  assignedPartner: one(servicePartners, {
    fields: [serviceTickets.assignedPartnerId],
    references: [servicePartners.id],
  }),
}));

// Car Rental Relations
export const carRentalVendorsRelations = relations(carRentalVendors, ({ many }) => ({
  drivers: many(carRentalDrivers),
  bookings: many(carRentals),
}));

export const carRentalDriversRelations = relations(carRentalDrivers, ({ one, many }) => ({
  vendor: one(carRentalVendors, {
    fields: [carRentalDrivers.vendorId],
    references: [carRentalVendors.id],
  }),
  bookings: many(carRentals),
}));

export const carRentalCorporateClientsRelations = relations(carRentalCorporateClients, ({ many }) => ({
  bookings: many(carRentals),
  invoices: many(carRentalInvoices),
}));

export const carRentalIndividualClientsRelations = relations(carRentalIndividualClients, ({ many }) => ({
  bookings: many(carRentals),
  invoices: many(carRentalInvoices),
}));

export const carRentalRatesRelations = relations(carRentalRates, ({ many }) => ({
  bookings: many(carRentals),
}));

export const carRentalsRelations = relations(carRentals, ({ one }) => ({
  corporateClient: one(carRentalCorporateClients, {
    fields: [carRentals.corporateClientId],
    references: [carRentalCorporateClients.id],
  }),
  individualClient: one(carRentalIndividualClients, {
    fields: [carRentals.individualClientId],
    references: [carRentalIndividualClients.id],
  }),
  vendor: one(carRentalVendors, {
    fields: [carRentals.vendorId],
    references: [carRentalVendors.id],
  }),
  driver: one(carRentalDrivers, {
    fields: [carRentals.driverId],
    references: [carRentalDrivers.id],
  }),
  rate: one(carRentalRates, {
    fields: [carRentals.rateId],
    references: [carRentalRates.id],
  }),
}));

export const carRentalInvoicesRelations = relations(carRentalInvoices, ({ one }) => ({
  corporateClient: one(carRentalCorporateClients, {
    fields: [carRentalInvoices.corporateClientId],
    references: [carRentalCorporateClients.id],
  }),
  individualClient: one(carRentalIndividualClients, {
    fields: [carRentalInvoices.individualClientId],
    references: [carRentalIndividualClients.id],
  }),
}));

export const clientBillingRelations = relations(clientBilling, ({ one }) => ({
  client: one(activeClients, {
    fields: [clientBilling.clientId],
    references: [activeClients.clientId],
  }),
}));

export const vendorBillingRelations = relations(vendorBilling, ({ one }) => ({
  vendor: one(servicePartners, {
    fields: [vendorBilling.vendorId],
    references: [servicePartners.id],
  }),
}));

// Insert schemas
export const insertEnquirySchema = createInsertSchema(enquiries).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertServicePartnerSchema = createInsertSchema(servicePartners).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertActiveClientSchema = createInsertSchema(activeClients).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertServiceTicketSchema = createInsertSchema(serviceTickets).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Car Rental Insert Schemas
export const insertCarRentalVendorSchema = createInsertSchema(carRentalVendors).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCarRentalDriverSchema = createInsertSchema(carRentalDrivers).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCarRentalCorporateClientSchema = createInsertSchema(carRentalCorporateClients).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCarRentalIndividualClientSchema = createInsertSchema(carRentalIndividualClients).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCarRentalRateSchema = createInsertSchema(carRentalRates).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCarRentalSchema = createInsertSchema(carRentals).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  completedAt: true,
});

export const insertCarRentalInvoiceSchema = createInsertSchema(carRentalInvoices).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertClientBillingSchema = createInsertSchema(clientBilling).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertVendorBillingSchema = createInsertSchema(vendorBilling).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Permission constants
export const PERMISSIONS = {
  // Dashboard access
  VIEW_DASHBOARD: 'view_dashboard',
  
  // Enquiries management
  VIEW_ENQUIRIES: 'view_enquiries',
  CREATE_ENQUIRIES: 'create_enquiries',
  EDIT_ENQUIRIES: 'edit_enquiries',
  DELETE_ENQUIRIES: 'delete_enquiries',
  
  // Service Partners management
  VIEW_SERVICE_PARTNERS: 'view_service_partners',
  CREATE_SERVICE_PARTNERS: 'create_service_partners',
  EDIT_SERVICE_PARTNERS: 'edit_service_partners',
  DELETE_SERVICE_PARTNERS: 'delete_service_partners',
  
  // Active Clients management
  VIEW_ACTIVE_CLIENTS: 'view_active_clients',
  CREATE_ACTIVE_CLIENTS: 'create_active_clients',
  EDIT_ACTIVE_CLIENTS: 'edit_active_clients',
  DELETE_ACTIVE_CLIENTS: 'delete_active_clients',
  
  // Service Tickets management
  VIEW_SERVICE_TICKETS: 'view_service_tickets',
  CREATE_SERVICE_TICKETS: 'create_service_tickets',
  EDIT_SERVICE_TICKETS: 'edit_service_tickets',
  DELETE_SERVICE_TICKETS: 'delete_service_tickets',
  
  // Car Rentals management
  VIEW_CAR_RENTALS: 'view_car_rentals',
  CREATE_CAR_RENTALS: 'create_car_rentals',
  EDIT_CAR_RENTALS: 'edit_car_rentals',
  DELETE_CAR_RENTALS: 'delete_car_rentals',
  
  // Billing management
  VIEW_CLIENT_BILLING: 'view_client_billing',
  CREATE_CLIENT_BILLING: 'create_client_billing',
  EDIT_CLIENT_BILLING: 'edit_client_billing',
  VIEW_VENDOR_BILLING: 'view_vendor_billing',
  CREATE_VENDOR_BILLING: 'create_vendor_billing',
  EDIT_VENDOR_BILLING: 'edit_vendor_billing',
  
  // User management
  VIEW_USERS: 'view_users',
  CREATE_USERS: 'create_users',
  EDIT_USERS: 'edit_users',
  DELETE_USERS: 'delete_users',
  
  // System administration
  SYSTEM_ADMIN: 'system_admin',
} as const;

// Role definitions with default permissions
export const ROLE_PERMISSIONS: Record<string, string[]> = {
  admin: Object.values(PERMISSIONS), // All permissions
  manager: [
    PERMISSIONS.VIEW_DASHBOARD,
    PERMISSIONS.VIEW_ENQUIRIES, PERMISSIONS.CREATE_ENQUIRIES, PERMISSIONS.EDIT_ENQUIRIES,
    PERMISSIONS.VIEW_SERVICE_PARTNERS, PERMISSIONS.CREATE_SERVICE_PARTNERS, PERMISSIONS.EDIT_SERVICE_PARTNERS,
    PERMISSIONS.VIEW_ACTIVE_CLIENTS, PERMISSIONS.CREATE_ACTIVE_CLIENTS, PERMISSIONS.EDIT_ACTIVE_CLIENTS,
    PERMISSIONS.VIEW_SERVICE_TICKETS, PERMISSIONS.CREATE_SERVICE_TICKETS, PERMISSIONS.EDIT_SERVICE_TICKETS,
    PERMISSIONS.VIEW_CAR_RENTALS, PERMISSIONS.CREATE_CAR_RENTALS, PERMISSIONS.EDIT_CAR_RENTALS,
    PERMISSIONS.VIEW_CLIENT_BILLING, PERMISSIONS.CREATE_CLIENT_BILLING,
    PERMISSIONS.VIEW_VENDOR_BILLING, PERMISSIONS.CREATE_VENDOR_BILLING,
  ],
  user: [
    PERMISSIONS.VIEW_DASHBOARD,
    PERMISSIONS.VIEW_ENQUIRIES, PERMISSIONS.CREATE_ENQUIRIES,
    PERMISSIONS.VIEW_SERVICE_PARTNERS,
    PERMISSIONS.VIEW_ACTIVE_CLIENTS,
    PERMISSIONS.VIEW_SERVICE_TICKETS, PERMISSIONS.CREATE_SERVICE_TICKETS,
    PERMISSIONS.VIEW_CAR_RENTALS, PERMISSIONS.CREATE_CAR_RENTALS,
  ],
};

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  lastLogin: true,
});

export const loginSchema = z.object({
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

// Types
export type InsertEnquiry = z.infer<typeof insertEnquirySchema>;
export type InsertServicePartner = z.infer<typeof insertServicePartnerSchema>;
export type InsertActiveClient = z.infer<typeof insertActiveClientSchema>;
export type InsertServiceTicket = z.infer<typeof insertServiceTicketSchema>;
export type InsertCarRental = z.infer<typeof insertCarRentalSchema>;
export type InsertClientBilling = z.infer<typeof insertClientBillingSchema>;
export type InsertVendorBilling = z.infer<typeof insertVendorBillingSchema>;
export type InsertUser = z.infer<typeof insertUserSchema>;

// Car Rental Types
export type InsertCarRentalVendor = z.infer<typeof insertCarRentalVendorSchema>;
export type InsertCarRentalDriver = z.infer<typeof insertCarRentalDriverSchema>;
export type InsertCarRentalCorporateClient = z.infer<typeof insertCarRentalCorporateClientSchema>;
export type InsertCarRentalIndividualClient = z.infer<typeof insertCarRentalIndividualClientSchema>;
export type InsertCarRentalRate = z.infer<typeof insertCarRentalRateSchema>;
export type InsertCarRentalInvoice = z.infer<typeof insertCarRentalInvoiceSchema>;

export type User = typeof users.$inferSelect;
export type Enquiry = typeof enquiries.$inferSelect;
export type ServicePartner = typeof servicePartners.$inferSelect;
export type ActiveClient = typeof activeClients.$inferSelect;
export type ServiceTicket = typeof serviceTickets.$inferSelect;
export type CarRental = typeof carRentals.$inferSelect;
export type ClientBilling = typeof clientBilling.$inferSelect;
export type VendorBilling = typeof vendorBilling.$inferSelect;

// Car Rental Select Types
export type CarRentalVendor = typeof carRentalVendors.$inferSelect;
export type CarRentalDriver = typeof carRentalDrivers.$inferSelect;
export type CarRentalCorporateClient = typeof carRentalCorporateClients.$inferSelect;
export type CarRentalIndividualClient = typeof carRentalIndividualClients.$inferSelect;
export type CarRentalRate = typeof carRentalRates.$inferSelect;
export type CarRentalInvoice = typeof carRentalInvoices.$inferSelect;

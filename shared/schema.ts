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

// System Settings Schema
export const systemSettings = pgTable("system_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  settingKey: text("setting_key").notNull().unique(),
  settingValue: text("setting_value").notNull(),
  settingType: text("setting_type").notNull().default("string"), // string, number, boolean, json
  description: text("description"),
  category: text("category").notNull().default("general"), // sla, tax, notifications, security
  updatedBy: text("updated_by"),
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

// Drivers Master Table
export const drivers = pgTable("drivers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  licenseNumber: text("license_number").notNull().unique(),
  licenseExpiry: text("license_expiry").notNull(),
  experience: integer("experience").notNull(),
  vehicleAssigned: text("vehicle_assigned"),
  vendorId: varchar("vendor_id"),
  status: text("status").notNull().default("available"), // available, busy, offline
  rating: decimal("rating").default("5"),
  address: text("address"),
  totalTrips: integer("total_trips").default(0),
  monthlyEarnings: integer("monthly_earnings").default(0),
  joinDate: text("join_date").notNull(),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

// Vehicles Master Table
export const vehicles = pgTable("vehicles", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  registrationNumber: text("registration_number").notNull().unique(),
  ownerName: text("owner_name").notNull(),
  ownerContactNumber: text("owner_contact_number").notNull(),
  vehicleClass: text("vehicle_class").notNull(),
  fuelType: text("fuel_type").notNull(),
  make: text("make").notNull(),
  model: text("model").notNull(),
  dateOfInduction: text("date_of_induction").notNull(),
  rcExpiryDate: text("rc_expiry_date").notNull(),
  fitnessExpiryDate: text("fitness_expiry_date").notNull(),
  permitExpiryDate: text("permit_expiry_date").notNull(),
  insuranceExpiryDate: text("insurance_expiry_date").notNull(),
  pucExpiryDate: text("puc_expiry_date").notNull(),
  roadTaxExpiryDate: text("road_tax_expiry_date").notNull(),
  vendorId: varchar("vendor_id"),
  status: text("status").notNull().default("available"), // available, in_use, maintenance, suspended
  totalKms: integer("total_kms").default(0),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

// Vendors Master Table (for rental vendor management)
export const vendors = pgTable("vendors", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  contactPerson: text("contact_person").notNull(),
  phone: text("phone").notNull(),
  email: text("email").notNull(),
  address: text("address").notNull(),
  vehicleTypes: jsonb("vehicle_types").notNull(), // Array of vehicle types
  rating: decimal("rating").default("5"),
  status: text("status").notNull().default("active"), // active, inactive, suspended
  pricePerKm: decimal("price_per_km").notNull(),
  commission: decimal("commission").notNull(),
  totalBookings: integer("total_bookings").default(0),
  monthlyRevenue: integer("monthly_revenue").default(0),
  joinDate: text("join_date").notNull().default(sql`to_char(now(), 'YYYY-MM-DD')`),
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
  serviceSubCategory: text("service_sub_category"),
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

export const carRentals = pgTable("car_rentals", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  bookingId: varchar("booking_id").unique().notNull(),
  
  // Customer Information (Required at booking)
  customerType: text("customer_type").notNull().default("B2C"), // B2B or B2C
  companyName: text("company_name"), // Required for B2B, optional for B2C
  customerName: text("customer_name").notNull(),
  customerPhone: text("customer_phone").notNull(),
  customerEmail: text("customer_email"),
  
  // Booking Details (Required at booking)
  bookingType: text("booking_type").notNull(),
  dateTime: text("date_time").notNull(),
  pickupLocation: text("pickup_location").notNull(),
  dropLocation: text("drop_location").notNull(),
  vehicleType: text("vehicle_type").notNull(),
  acOption: text("ac_option").notNull(),
  specialRequirements: text("special_requirements"),
  
  // Vendor Assignment (Added during workflow)
  assignedVendorId: varchar("assigned_vendor_id").references(() => servicePartners.id),
  vendorAssignedAt: timestamp("vendor_assigned_at"),
  vendorAssignedBy: text("vendor_assigned_by"),
  
  // Driver & Vehicle Details (Added by vendor)
  driverName: text("driver_name"),
  driverMobile: text("driver_mobile"),
  driverLicense: text("driver_license"),
  vehicleRegNo: text("vehicle_reg_no"),
  vehicleModel: text("vehicle_model"),
  vehicleColor: text("vehicle_color"),
  driverAssignedAt: timestamp("driver_assigned_at"),
  
  // Trip Execution
  tripStartTime: timestamp("trip_start_time"),
  tripEndTime: timestamp("trip_end_time"),
  actualPickupLocation: text("actual_pickup_location"),
  actualDropLocation: text("actual_drop_location"),
  odometerStart: integer("odometer_start"),
  odometerEnd: integer("odometer_end"),
  
  // Workflow Status & SLA
  status: text("status").notNull().default("pending"), // pending, vendor_assigned, driver_assigned, in_progress, completed, feedback_pending, billing_pending, closed
  priority: text("priority").default("medium"), // low, medium, high, urgent
  slaHours: integer("sla_hours").default(2), // SLA in hours for vendor assignment
  slaBreached: boolean("sla_breached").default(false),
  
  // Feedback & Review
  customerRating: integer("customer_rating"), // 1-5 stars
  customerFeedback: text("customer_feedback"),
  customerComplaints: text("customer_complaints"),
  feedbackDate: timestamp("feedback_date"),
  feedbackStatus: text("feedback_status"), // pending, received, resolved
  
  // Billing
  estimatedAmount: decimal("estimated_amount", { precision: 10, scale: 2 }),
  actualAmount: decimal("actual_amount", { precision: 10, scale: 2 }),
  extraCharges: decimal("extra_charges", { precision: 10, scale: 2 }),
  extraChargesReason: text("extra_charges_reason"),
  billingStatus: text("billing_status").default("pending"), // pending, generated, paid
  invoiceNumber: text("invoice_number"),
  
  // Assignment Tracking
  assignmentMode: text("assignment_mode"), // system, direct
  assignmentAt: timestamp("assignment_at"),
  
  // Audit Trail
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
  createdBy: text("created_by"),
  lastUpdatedBy: text("last_updated_by"),
  notes: text("notes"),
});

// Client Rate Management Schema - for client-specific rates with modification tracking
export const clientRates = pgTable("client_rates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  clientId: varchar("client_id").references(() => activeClients.id),
  serviceType: text("service_type").notNull(), // Car Rental, Housekeeping, Security, etc.
  vehicleType: text("vehicle_type"), // sedan, suv, hatchback - for car rentals only
  baseRate: decimal("base_rate", { precision: 10, scale: 2 }).notNull(),
  extraKmsRate: decimal("extra_kms_rate", { precision: 10, scale: 2 }),
  extraHourRate: decimal("extra_hour_rate", { precision: 10, scale: 2 }),
  dayAllowanceRate: decimal("day_allowance_rate", { precision: 10, scale: 2 }),
  nightAllowanceRate: decimal("night_allowance_rate", { precision: 10, scale: 2 }),
  tollFees: decimal("toll_fees", { precision: 10, scale: 2 }),
  parkingFees: decimal("parking_fees", { precision: 10, scale: 2 }),
  gstPercentage: decimal("gst_percentage", { precision: 5, scale: 2 }).default("18.00"),
  effectiveDate: timestamp("effective_date").notNull().default(sql`now()`),
  lastModified: timestamp("last_modified").notNull().default(sql`now()`),
  modifiedBy: text("modified_by"), // username who modified
  isActive: boolean("is_active").default(true),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
});

// Booking Assignments - Track how each booking was assigned
export const bookingAssignments = pgTable("booking_assignments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  bookingId: varchar("booking_id").notNull().references(() => carRentals.id),
  mode: text("mode").notNull(), // system, direct
  
  // System allocation fields
  vendorId: varchar("vendor_id").references(() => servicePartners.id),
  driverId: varchar("driver_id"), // Reference to driver master (when implemented)
  vehicleId: varchar("vehicle_id"), // Reference to vehicle master (when implemented)
  
  // Direct allocation fields
  manualVendor: text("manual_vendor"),
  manualDriver: text("manual_driver"),
  manualPhone: text("manual_phone"),
  manualVehicle: text("manual_vehicle"),
  
  // Compliance tracking
  complianceFlags: jsonb("compliance_flags"), // Array of compliance issues
  overrideReason: text("override_reason"), // Why compliance was overridden
  
  // Audit
  assignedBy: varchar("assigned_by").notNull().references(() => users.id),
  assignedAt: timestamp("assigned_at").notNull().default(sql`now()`),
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
  clientRates: many(clientRates),
}));

export const clientRatesRelations = relations(clientRates, ({ one }) => ({
  client: one(activeClients, {
    fields: [clientRates.clientId],
    references: [activeClients.id],
  }),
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
}).extend({
  date: z.union([z.date(), z.string()]).transform((val) => 
    typeof val === 'string' ? new Date(val) : val
  ),
  followUpDate: z.union([z.date(), z.string(), z.undefined()]).transform((val) => 
    typeof val === 'string' ? new Date(val) : val
  ).optional(),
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

export const insertCarRentalSchema = createInsertSchema(carRentals).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  vendorAssignedAt: true,
  driverAssignedAt: true,
  tripStartTime: true,
  tripEndTime: true,
  feedbackDate: true,
});

export const insertBookingAssignmentSchema = createInsertSchema(bookingAssignments).omit({
  id: true,
  assignedAt: true,
});

// Assignment validation schemas
export const systemAssignmentSchema = z.object({
  mode: z.literal("system"),
  vendorId: z.string().uuid().optional(),
  driverId: z.string().uuid().optional(),
  vehicleId: z.string().uuid().optional(),
  overrideReason: z.string().optional(),
});

export const directAssignmentSchema = z.object({
  mode: z.literal("direct"),
  manualVendor: z.string().min(2).optional(),
  manualDriver: z.string().min(2),
  manualPhone: z.string().regex(/^\d{10}$/, "Phone must be 10 digits"),
  manualVehicle: z.string().min(3),
  overrideReason: z.string().optional(),
});

export const assignmentRequestSchema = z.discriminatedUnion("mode", [
  systemAssignmentSchema,
  directAssignmentSchema
]);

// Schema for initial booking (only customer and trip details)
export const bookingOnlySchema = z.object({
  bookingId: z.string().min(1, "Booking ID is required"),
  companyName: z.string().min(1, "Company name is required"),
  customerName: z.string().min(1, "Customer name is required"),
  customerPhone: z.string().min(1, "Customer phone is required"),
  customerEmail: z.string().email("Valid email required").optional(),
  bookingType: z.string().min(1, "Booking type is required"),
  dateTime: z.string().min(1, "Date & time is required"),
  pickupLocation: z.string().min(1, "Pickup location is required"),
  dropLocation: z.string().min(1, "Drop location is required"),
  vehicleType: z.string().min(1, "Vehicle type is required"),
  acOption: z.string().min(1, "AC option is required"),
  specialRequirements: z.string().optional(),
  priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
});

// Schema for vendor assignment
export const vendorAssignmentSchema = z.object({
  assignedVendorId: z.string().min(1, "Vendor selection is required"),
  vendorAssignedBy: z.string().min(1, "Assigned by is required"),
  notes: z.string().optional(),
});

// Schema for driver assignment (by vendor)
export const driverAssignmentSchema = z.object({
  driverName: z.string().min(1, "Driver name is required"),
  driverMobile: z.string().min(1, "Driver mobile is required"),
  driverLicense: z.string().min(1, "Driver license is required"),
  vehicleRegNo: z.string().min(1, "Vehicle registration is required"),
  vehicleModel: z.string().min(1, "Vehicle model is required"),
  vehicleColor: z.string().min(1, "Vehicle color is required"),
});

// Schema for trip completion
export const tripCompletionSchema = z.object({
  actualPickupLocation: z.string().optional(),
  actualDropLocation: z.string().optional(),
  odometerStart: z.number().min(0).optional(),
  odometerEnd: z.number().min(0).optional(),
  hoursStart: z.string().optional(),
  hoursEnd: z.string().optional(),
  actualAmount: z.number().min(0),
  extraCharges: z.number().min(0).optional(),
  extraChargesReason: z.string().optional(),
});

// Schema for customer feedback
export const customerFeedbackSchema = z.object({
  customerRating: z.number().min(1).max(5),
  customerFeedback: z.string().min(1, "Feedback is required"),
  customerComplaints: z.string().optional(),
});

type BookingFormData = z.infer<typeof bookingOnlySchema>;
type VendorAssignmentData = z.infer<typeof vendorAssignmentSchema>;
type DriverAssignmentData = z.infer<typeof driverAssignmentSchema>;
type TripCompletionData = z.infer<typeof tripCompletionSchema>;
type CustomerFeedbackData = z.infer<typeof customerFeedbackSchema>;

export const insertClientBillingSchema = createInsertSchema(clientBilling).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertVendorBillingSchema = createInsertSchema(vendorBilling).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  invoiceDate: z.union([z.date(), z.string()]).transform((val) => 
    typeof val === 'string' ? new Date(val) : val
  ),
  paymentDue: z.union([z.date(), z.string()]).transform((val) => 
    typeof val === 'string' ? new Date(val) : val
  ),
});

export const insertClientRateSchema = createInsertSchema(clientRates).omit({
  id: true,
  createdAt: true,
  lastModified: true,
}).extend({
  effectiveDate: z.union([z.date(), z.string()]).transform((val) => 
    typeof val === 'string' ? new Date(val) : val
  ),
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

export const insertSystemSettingSchema = createInsertSchema(systemSettings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertDriverSchema = createInsertSchema(drivers).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertVehicleSchema = createInsertSchema(vehicles).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertVendorSchema = createInsertSchema(vendors).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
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
export type InsertClientRate = z.infer<typeof insertClientRateSchema>;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type InsertSystemSetting = z.infer<typeof insertSystemSettingSchema>;
export type InsertBookingAssignment = z.infer<typeof insertBookingAssignmentSchema>;
export type AssignmentRequest = z.infer<typeof assignmentRequestSchema>;
export type SystemAssignment = z.infer<typeof systemAssignmentSchema>;
export type DirectAssignment = z.infer<typeof directAssignmentSchema>;
export type InsertDriver = z.infer<typeof insertDriverSchema>;
export type InsertVehicle = z.infer<typeof insertVehicleSchema>;
export type InsertVendor = z.infer<typeof insertVendorSchema>;

export type User = typeof users.$inferSelect;
export type SystemSetting = typeof systemSettings.$inferSelect;
export type Enquiry = typeof enquiries.$inferSelect;
export type ServicePartner = typeof servicePartners.$inferSelect;
export type ActiveClient = typeof activeClients.$inferSelect;
export type ServiceTicket = typeof serviceTickets.$inferSelect;
export type CarRental = typeof carRentals.$inferSelect;
export type { BookingFormData, VendorAssignmentData, DriverAssignmentData, TripCompletionData, CustomerFeedbackData };
export type ClientBilling = typeof clientBilling.$inferSelect;
export type VendorBilling = typeof vendorBilling.$inferSelect;
export type ClientRate = typeof clientRates.$inferSelect;
export type BookingAssignment = typeof bookingAssignments.$inferSelect;
export type Driver = typeof drivers.$inferSelect;
export type Vehicle = typeof vehicles.$inferSelect;
export type Vendor = typeof vendors.$inferSelect;

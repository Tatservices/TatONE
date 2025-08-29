import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, decimal, boolean, jsonb, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

// === NEW COMPREHENSIVE ENUMS ===
export const bookingStatusEnum = pgEnum('booking_status', [
  'pending', 'assigned', 'active', 'completed', 'ready_to_bill', 'billed', 'cancelled'
]);

export const allocationModeEnum = pgEnum('allocation_mode', ['system', 'manual']);
export const clientTypeEnum = pgEnum('client_type', ['b2b', 'b2c']);
export const acOptionEnum = pgEnum('ac_option', ['ac', 'non_ac']);

export const vehicleClassEnum = pgEnum('vehicle_class', [
  'hatchback', 'sedan', 'suv', 'innova', 'tempo_traveller_6_8', 'tempo_traveller_9_14',
  'premium_car', 'premium_suv', 'luxury_car', 'luxury_suv', 'mini_bus_15_26', 'bus_26_40', 'volvo'
]);

export const bookingTypeEnum = pgEnum('booking_type', [
  'hourly_4_40', 'hourly_8_80', 'hourly_12_120', 'airport_pickup', 'airport_drop',
  'ets_pickup_drop', 'ets_adhoc', 'package', 'custom'
]);

export const tollPolicyEnum = pgEnum('toll_policy', ['actual', 'included', 'not_applicable']);
export const parkingPolicyEnum = pgEnum('parking_policy', ['actual', 'included', 'not_applicable']);
export const permitPolicyEnum = pgEnum('permit_policy', ['actual', 'included', 'not_applicable']);
export const billingStatusEnum = pgEnum('billing_status', ['draft', 'confirmed']);

// === EXISTING TABLES (PRESERVED FOR BACKWARD COMPATIBILITY) ===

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

// Audit Events Schema - Master audit log for all system activities
export const auditEvents = pgTable("audit_events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull().default(sql`now()`),
  
  // Actor information
  actorId: varchar("actor_id").notNull(),
  actorName: varchar("actor_name", { length: 120 }).notNull(),
  actorRole: varchar("actor_role", { length: 40 }).notNull(), // admin|manager|user
  
  // Action and scope
  action: varchar("action", { length: 40 }).notNull(), // IMPORT|EXPORT|DELETE|GENERATE_INVOICE|ASSIGN_DRIVER...
  module: varchar("module", { length: 60 }).notNull(), // vendors|vehicles|drivers|bookings|rates|billing...
  entityId: varchar("entity_id", { length: 64 }), // optional primary key affected
  
  // File or query details
  fileName: varchar("file_name", { length: 255 }),
  rowCount: integer("row_count"),
  errorsCount: integer("errors_count").default(0),
  payloadHash: varchar("payload_hash", { length: 64 }), // sha256 of filters/template
  
  // Request context
  ip: varchar("ip", { length: 64 }),
  userAgent: varchar("user_agent", { length: 400 }),
  
  // Outcome
  success: boolean("success").default(true).notNull(),
  message: text("message"), // error or summary note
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
  pickupLocationMap: text("pickup_location_map"), // Google Maps URL for enhanced location sharing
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

// === NEW COMPREHENSIVE BOOKING & RATE MANAGEMENT SYSTEM ===

// Rate Cards (Version containers for the comprehensive system)
export const rateCards = pgTable("rate_cards", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  version: text("version").notNull(),
  effectiveFrom: timestamp("effective_from").notNull(),
  effectiveTo: timestamp("effective_to"),
  status: text("status").notNull().default("active"), // active, inactive, draft
  createdBy: varchar("created_by").references(() => users.id),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
});

// Rate Rules (Comprehensive pricing rules)
export const rateRules = pgTable("rate_rules", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  rateCardId: varchar("rate_card_id").notNull().references(() => rateCards.id),
  clientId: varchar("client_id").references(() => activeClients.id), // Null for generic rates
  
  // Service definition
  bookingType: bookingTypeEnum("booking_type").notNull(),
  vehicleClass: vehicleClassEnum("vehicle_class").notNull(),
  acOption: acOptionEnum("ac_option").notNull(),
  
  // Hourly rates (for hourly bookings)
  baseRate: decimal("base_rate", { precision: 10, scale: 2 }),
  baseHours: integer("base_hours"),
  baseKms: integer("base_kms"),
  extraHourRate: decimal("extra_hour_rate", { precision: 10, scale: 2 }),
  extraKmRate: decimal("extra_km_rate", { precision: 10, scale: 2 }),
  
  // Outstation rates
  baseRatePerDay: decimal("base_rate_per_day", { precision: 10, scale: 2 }),
  minKmPerDay: integer("min_km_per_day").default(300),
  
  // Allowances
  daDay: decimal("da_day", { precision: 10, scale: 2 }),
  daNight: decimal("da_night", { precision: 10, scale: 2 }),
  
  // Policies for additional charges
  tollPolicy: tollPolicyEnum("toll_policy").default('actual'),
  parkingPolicy: parkingPolicyEnum("parking_policy").default('actual'),
  permitPolicy: permitPolicyEnum("permit_policy").default('actual'),
  
  // Tax
  gstPercentage: decimal("gst_percentage", { precision: 5, scale: 2 }).default("18.00"),
  
  notes: text("notes"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
});

// Comprehensive Bookings Table
export const bookings = pgTable("bookings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  bookingId: varchar("booking_id").unique().notNull(), // Display ID
  
  // Client and service definition
  clientId: varchar("client_id").references(() => activeClients.id),
  clientType: clientTypeEnum("client_type").notNull(),
  bookingType: bookingTypeEnum("booking_type").notNull(),
  vehicleClass: vehicleClassEnum("vehicle_class").notNull(),
  acOption: acOptionEnum("ac_option").notNull(),
  
  // Customer information (B2C bookings or guest customers)
  customerType: text("customer_type").default("B2C"),
  companyName: text("company_name"),
  customerName: text("customer_name").notNull(),
  customerPhone: text("customer_phone").notNull(),
  customerEmail: text("customer_email"),
  
  // Trip details
  requestedAt: timestamp("requested_at").default(sql`now()`),
  startScheduledAt: timestamp("start_scheduled_at").notNull(),
  endScheduledAt: timestamp("end_scheduled_at"),
  pickupLocation: text("pickup_location").notNull(),
  dropLocation: text("drop_location").notNull(),
  specialRequirements: text("special_requirements"),
  notes: text("notes"),
  
  // Workflow management
  status: bookingStatusEnum("status").notNull().default('pending'),
  allocationMode: allocationModeEnum("allocation_mode"),
  priority: text("priority").default("medium"), // low, medium, high, urgent
  slaHours: integer("sla_hours").default(2),
  slaBreached: boolean("sla_breached").default(false),
  
  // Rate locking (captured at trip start)
  rateRuleIdLocked: varchar("rate_rule_id_locked").references(() => rateRules.id),
  
  // Audit trail
  createdBy: varchar("created_by").references(() => users.id),
  updatedBy: varchar("updated_by").references(() => users.id),
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

// Comprehensive Booking Assignments
export const comprehensiveBookingAssignments = pgTable("comprehensive_booking_assignments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  bookingId: varchar("booking_id").notNull().references(() => bookings.id),
  vendorId: varchar("vendor_id").references(() => vendors.id),
  driverId: varchar("driver_id").references(() => drivers.id),
  vehicleId: varchar("vehicle_id").references(() => vehicles.id),
  
  // Assignment metadata
  assignedBy: varchar("assigned_by").notNull().references(() => users.id),
  assignedAt: timestamp("assigned_at").notNull().default(sql`now()`),
  mode: allocationModeEnum("mode").notNull(),
  
  // Manual assignment fields
  manualVendor: text("manual_vendor"),
  manualDriver: text("manual_driver"),
  manualPhone: text("manual_phone"),
  manualVehicle: text("manual_vehicle"),
  
  // Compliance tracking
  complianceFlags: jsonb("compliance_flags"), // Array of compliance issues
  overrideReason: text("override_reason"), // Why compliance was overridden
});

// Trip Execution Logs
export const tripLogs = pgTable("trip_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  bookingId: varchar("booking_id").notNull().references(() => bookings.id),
  
  // Trip execution data
  openKm: integer("open_km"),
  openTime: timestamp("open_time"),
  closeKm: integer("close_km"),
  closeTime: timestamp("close_time"),
  
  // Additional charges
  tollAmount: decimal("toll_amount", { precision: 10, scale: 2 }).default("0"),
  parkingAmount: decimal("parking_amount", { precision: 10, scale: 2 }).default("0"),
  permitAmount: decimal("permit_amount", { precision: 10, scale: 2 }).default("0"),
  otherAmount: decimal("other_amount", { precision: 10, scale: 2 }).default("0"),
  
  // Trip details
  actualPickupLocation: text("actual_pickup_location"),
  actualDropLocation: text("actual_drop_location"),
  remarks: text("remarks"),
  
  // Driver assignment details
  driverName: text("driver_name"),
  driverMobile: text("driver_mobile"),
  driverLicense: text("driver_license"),
  vehicleRegNo: text("vehicle_reg_no"),
  vehicleModel: text("vehicle_model"),
  vehicleColor: text("vehicle_color"),
  
  // Feedback
  customerRating: integer("customer_rating"), // 1-5 stars
  customerFeedback: text("customer_feedback"),
  customerComplaints: text("customer_complaints"),
  feedbackDate: timestamp("feedback_date"),
  
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

// Comprehensive Billing System
export const billing = pgTable("billing", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  bookingId: varchar("booking_id").notNull().references(() => bookings.id),
  rateCardId: varchar("rate_card_id").references(() => rateCards.id),
  rateRuleId: varchar("rate_rule_id").references(() => rateRules.id),
  
  // Billing breakdown
  currency: text("currency").default("INR"),
  baseAmount: decimal("base_amount", { precision: 10, scale: 2 }).default("0"),
  extraKmAmount: decimal("extra_km_amount", { precision: 10, scale: 2 }).default("0"),
  extraHrAmount: decimal("extra_hr_amount", { precision: 10, scale: 2 }).default("0"),
  daDayAmount: decimal("da_day_amount", { precision: 10, scale: 2 }).default("0"),
  daNightAmount: decimal("da_night_amount", { precision: 10, scale: 2 }).default("0"),
  tollAmount: decimal("toll_amount", { precision: 10, scale: 2 }).default("0"),
  parkingAmount: decimal("parking_amount", { precision: 10, scale: 2 }).default("0"),
  permitAmount: decimal("permit_amount", { precision: 10, scale: 2 }).default("0"),
  otherAmount: decimal("other_amount", { precision: 10, scale: 2 }).default("0"),
  subtotalAmount: decimal("subtotal_amount", { precision: 10, scale: 2 }).default("0"),
  
  // Admin adjustments
  adjustmentAmount: decimal("adjustment_amount", { precision: 10, scale: 2 }).default("0"),
  totalAmount: decimal("total_amount", { precision: 10, scale: 2 }).default("0"),
  
  // Tax calculation
  gstPercentage: decimal("gst_percentage", { precision: 5, scale: 2 }).default("18.00"),
  gstAmount: decimal("gst_amount", { precision: 10, scale: 2 }).default("0"),
  finalAmount: decimal("final_amount", { precision: 10, scale: 2 }).default("0"),
  
  // Bill lifecycle
  generatedAt: timestamp("generated_at").default(sql`now()`),
  generatedBy: varchar("generated_by").references(() => users.id),
  overrideBy: varchar("override_by").references(() => users.id),
  overrideReason: text("override_reason"),
  status: billingStatusEnum("status").default('draft'),
  
  // Invoice details
  invoiceNumber: text("invoice_number").unique(),
  invoiceDate: timestamp("invoice_date"),
  
  createdAt: timestamp("created_at").notNull().default(sql`now()`),
  updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

// Billing Audit Trail
export const billingAudit = pgTable("billing_audit", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  billingId: varchar("billing_id").notNull().references(() => billing.id),
  field: text("field").notNull(),
  oldValue: text("old_value"),
  newValue: text("new_value"),
  changedBy: varchar("changed_by").notNull().references(() => users.id),
  changedAt: timestamp("changed_at").notNull().default(sql`now()`),
  reason: text("reason"),
});

// === RELATIONS ===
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
  rateRules: many(rateRules),
  bookings: many(bookings),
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
    references: [activeClients.id],
  }),
}));

export const vendorBillingRelations = relations(vendorBilling, ({ one }) => ({
  vendor: one(servicePartners, {
    fields: [vendorBilling.vendorId],
    references: [servicePartners.id],
  }),
}));

// Comprehensive system relations
export const bookingsRelations = relations(bookings, ({ one, many }) => ({
  client: one(activeClients, {
    fields: [bookings.clientId],
    references: [activeClients.id],
  }),
  rateRule: one(rateRules, {
    fields: [bookings.rateRuleIdLocked],
    references: [rateRules.id],
  }),
  assignments: many(comprehensiveBookingAssignments),
  tripLogs: many(tripLogs),
  billing: many(billing),
}));

export const rateRulesRelations = relations(rateRules, ({ one, many }) => ({
  rateCard: one(rateCards, {
    fields: [rateRules.rateCardId],
    references: [rateCards.id],
  }),
  client: one(activeClients, {
    fields: [rateRules.clientId],
    references: [activeClients.id],
  }),
  bookings: many(bookings),
  billing: many(billing),
}));

export const billingRelations = relations(billing, ({ one, many }) => ({
  booking: one(bookings, {
    fields: [billing.bookingId],
    references: [bookings.id],
  }),
  rateCard: one(rateCards, {
    fields: [billing.rateCardId],
    references: [rateCards.id],
  }),
  rateRule: one(rateRules, {
    fields: [billing.rateRuleId],
    references: [rateRules.id],
  }),
  auditTrail: many(billingAudit),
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

export const insertCarRentalSchema = createInsertSchema(carRentals, {
  customerType: z.enum(["B2B", "B2C"]),
  companyName: z.string().optional(),
  customerName: z.string().min(1, "Customer name is required"),
  customerPhone: z.string().min(1, "Customer phone is required"),
  customerEmail: z.string().email().optional().or(z.literal("")),
  bookingType: z.string().min(1, "Booking type is required"),
  dateTime: z.string().min(1, "Date & time is required"),
  pickupLocation: z.string().min(1, "Pickup location is required"),
  pickupLocationMap: z.string().optional(),
  dropLocation: z.string().min(1, "Drop location is required"),
  vehicleType: z.string().min(1, "Vehicle type is required"),
  acOption: z.string().min(1, "AC option is required"),
  specialRequirements: z.string().optional(),
  priority: z.string().optional(),
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  vendorAssignedAt: true,
  driverAssignedAt: true,
  tripStartTime: true,
  tripEndTime: true,
  feedbackDate: true,
}).refine((data) => {
  // B2B requires company name, B2C makes it optional
  if (data.customerType === "B2B" && (!data.companyName || data.companyName.trim() === "")) {
    return false;
  }
  return true;
}, {
  message: "Company name is required for B2B bookings",
  path: ["companyName"],
});

export const insertBookingAssignmentSchema = createInsertSchema(bookingAssignments).omit({
  id: true,
  assignedAt: true,
});

// Comprehensive system insert schemas
export const insertRateCardSchema = createInsertSchema(rateCards).omit({
  id: true,
  createdAt: true,
});

export const insertRateRuleSchema = createInsertSchema(rateRules).omit({
  id: true,
  createdAt: true,
});

export const insertBookingSchema = createInsertSchema(bookings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  requestedAt: true,
}).extend({
  startScheduledAt: z.union([z.date(), z.string()]).transform((val) => 
    typeof val === 'string' ? new Date(val) : val
  ),
  endScheduledAt: z.union([z.date(), z.string(), z.undefined()]).transform((val) => 
    typeof val === 'string' ? new Date(val) : val
  ).optional(),
});

export const insertComprehensiveBookingAssignmentSchema = createInsertSchema(comprehensiveBookingAssignments).omit({
  id: true,
  assignedAt: true,
});

export const insertTripLogSchema = createInsertSchema(tripLogs).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertBillingSchema = createInsertSchema(billing).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  generatedAt: true,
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

// Type exports
export type BookingFormData = z.infer<typeof bookingOnlySchema>;
export type VendorAssignmentData = z.infer<typeof vendorAssignmentSchema>;
export type DriverAssignmentData = z.infer<typeof driverAssignmentSchema>;
export type TripCompletionData = z.infer<typeof tripCompletionSchema>;
export type CustomerFeedbackData = z.infer<typeof customerFeedbackSchema>;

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
  // Allow number inputs for rate fields and convert to strings
  extraKmsRate: z.union([z.string(), z.number()]).optional().transform((val) => 
    val !== null && val !== undefined && val !== "" ? val.toString() : null
  ),
  extraHourRate: z.union([z.string(), z.number()]).optional().transform((val) => 
    val !== null && val !== undefined && val !== "" ? val.toString() : null
  ),
  dayAllowanceRate: z.union([z.string(), z.number()]).optional().transform((val) => 
    val !== null && val !== undefined && val !== "" ? val.toString() : null
  ),
  nightAllowanceRate: z.union([z.string(), z.number()]).optional().transform((val) => 
    val !== null && val !== undefined && val !== "" ? val.toString() : null
  ),
  baseRate: z.union([z.string(), z.number()]).transform((val) => 
    val.toString()
  ),
  gstPercentage: z.union([z.string(), z.number()]).optional().transform((val) => 
    val !== null && val !== undefined && val !== "" ? val.toString() : "18.00"
  ),
  // Add missing transformations for toll and parking fees
  tollFees: z.union([z.string(), z.number()]).optional().transform((val) => 
    val !== null && val !== undefined && val !== "" ? val.toString() : null
  ),
  parkingFees: z.union([z.string(), z.number()]).optional().transform((val) => 
    val !== null && val !== undefined && val !== "" ? val.toString() : null
  ),
});

// === TYPE EXPORTS ===
export type User = typeof users.$inferSelect;
export type SystemSetting = typeof systemSettings.$inferSelect;
export type Enquiry = typeof enquiries.$inferSelect;
export type ServicePartner = typeof servicePartners.$inferSelect;
export type ActiveClient = typeof activeClients.$inferSelect;
export type ServiceTicket = typeof serviceTickets.$inferSelect;
export type CarRental = typeof carRentals.$inferSelect;
export type ClientBilling = typeof clientBilling.$inferSelect;
export type VendorBilling = typeof vendorBilling.$inferSelect;
export type ClientRate = typeof clientRates.$inferSelect;
export type BookingAssignment = typeof bookingAssignments.$inferSelect;
export type Driver = typeof drivers.$inferSelect;
export type Vehicle = typeof vehicles.$inferSelect;
export type Vendor = typeof vendors.$inferSelect;

// Comprehensive system types
export type RateCard = typeof rateCards.$inferSelect;
export type RateRule = typeof rateRules.$inferSelect;
export type Booking = typeof bookings.$inferSelect;
export type ComprehensiveBookingAssignment = typeof comprehensiveBookingAssignments.$inferSelect;
export type TripLog = typeof tripLogs.$inferSelect;
export type Billing = typeof billing.$inferSelect;
export type BillingAudit = typeof billingAudit.$inferSelect;

// Insert types
export type InsertUser = any;
export type InsertSystemSetting = any;
export type InsertEnquiry = z.infer<typeof insertEnquirySchema>;
export type InsertServicePartner = z.infer<typeof insertServicePartnerSchema>;
export type InsertActiveClient = z.infer<typeof insertActiveClientSchema>;
export type InsertServiceTicket = z.infer<typeof insertServiceTicketSchema>;
export type InsertCarRental = z.infer<typeof insertCarRentalSchema>;
export type InsertClientBilling = z.infer<typeof insertClientBillingSchema>;
export type InsertVendorBilling = z.infer<typeof insertVendorBillingSchema>;
export type InsertClientRate = z.infer<typeof insertClientRateSchema>;
export type InsertBookingAssignment = z.infer<typeof insertBookingAssignmentSchema>;
export type InsertDriver = any;
export type InsertVehicle = any;
export type InsertVendor = any;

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
  ASSIGN_SERVICE_TICKETS: 'assign_service_tickets',
  
  // Car Rentals management
  VIEW_CAR_RENTALS: 'view_car_rentals',
  CREATE_CAR_RENTALS: 'create_car_rentals',
  EDIT_CAR_RENTALS: 'edit_car_rentals',
  DELETE_CAR_RENTALS: 'delete_car_rentals',
  ASSIGN_CAR_RENTALS: 'assign_car_rentals',
  COMPLETE_CAR_RENTALS: 'complete_car_rentals',
  
  // Billing management
  VIEW_CLIENT_BILLING: 'view_client_billing',
  CREATE_CLIENT_BILLING: 'create_client_billing',
  EDIT_CLIENT_BILLING: 'edit_client_billing',
  DELETE_CLIENT_BILLING: 'delete_client_billing',
  
  VIEW_VENDOR_BILLING: 'view_vendor_billing',
  CREATE_VENDOR_BILLING: 'create_vendor_billing',
  EDIT_VENDOR_BILLING: 'edit_vendor_billing',
  DELETE_VENDOR_BILLING: 'delete_vendor_billing',
  APPROVE_VENDOR_BILLING: 'approve_vendor_billing',
  
  // Rate Management
  VIEW_RATE_MANAGEMENT: 'view_rate_management',
  CREATE_RATE_MANAGEMENT: 'create_rate_management',
  EDIT_RATE_MANAGEMENT: 'edit_rate_management',
  DELETE_RATE_MANAGEMENT: 'delete_rate_management',
  
  // Vehicle & Driver Management
  VIEW_VEHICLE_MANAGEMENT: 'view_vehicle_management',
  CREATE_VEHICLE_MANAGEMENT: 'create_vehicle_management',
  EDIT_VEHICLE_MANAGEMENT: 'edit_vehicle_management',
  DELETE_VEHICLE_MANAGEMENT: 'delete_vehicle_management',
  
  VIEW_DRIVER_MANAGEMENT: 'view_driver_management',
  CREATE_DRIVER_MANAGEMENT: 'create_driver_management',
  EDIT_DRIVER_MANAGEMENT: 'edit_driver_management',
  DELETE_DRIVER_MANAGEMENT: 'delete_driver_management',
  
  // Admin functions
  MANAGE_USERS: 'manage_users',
  MANAGE_SYSTEM_SETTINGS: 'manage_system_settings',
  VIEW_AUDIT_LOGS: 'view_audit_logs',
  OVERRIDE_BILLING: 'override_billing',
  
  // Analytics and Reports
  VIEW_ANALYTICS: 'view_analytics',
  EXPORT_DATA: 'export_data',
} as const;

// Role-based permission mapping
export const ROLE_PERMISSIONS = {
  super_admin: Object.values(PERMISSIONS),
  admin: [
    PERMISSIONS.VIEW_DASHBOARD,
    PERMISSIONS.VIEW_ENQUIRIES, PERMISSIONS.CREATE_ENQUIRIES, PERMISSIONS.EDIT_ENQUIRIES, PERMISSIONS.DELETE_ENQUIRIES,
    PERMISSIONS.VIEW_SERVICE_PARTNERS, PERMISSIONS.CREATE_SERVICE_PARTNERS, PERMISSIONS.EDIT_SERVICE_PARTNERS, PERMISSIONS.DELETE_SERVICE_PARTNERS,
    PERMISSIONS.VIEW_ACTIVE_CLIENTS, PERMISSIONS.CREATE_ACTIVE_CLIENTS, PERMISSIONS.EDIT_ACTIVE_CLIENTS, PERMISSIONS.DELETE_ACTIVE_CLIENTS,
    PERMISSIONS.VIEW_SERVICE_TICKETS, PERMISSIONS.CREATE_SERVICE_TICKETS, PERMISSIONS.EDIT_SERVICE_TICKETS, PERMISSIONS.DELETE_SERVICE_TICKETS, PERMISSIONS.ASSIGN_SERVICE_TICKETS,
    PERMISSIONS.VIEW_CAR_RENTALS, PERMISSIONS.CREATE_CAR_RENTALS, PERMISSIONS.EDIT_CAR_RENTALS, PERMISSIONS.DELETE_CAR_RENTALS, PERMISSIONS.ASSIGN_CAR_RENTALS, PERMISSIONS.COMPLETE_CAR_RENTALS,
    PERMISSIONS.VIEW_CLIENT_BILLING, PERMISSIONS.CREATE_CLIENT_BILLING, PERMISSIONS.EDIT_CLIENT_BILLING, PERMISSIONS.DELETE_CLIENT_BILLING,
    PERMISSIONS.VIEW_VENDOR_BILLING, PERMISSIONS.CREATE_VENDOR_BILLING, PERMISSIONS.EDIT_VENDOR_BILLING, PERMISSIONS.DELETE_VENDOR_BILLING, PERMISSIONS.APPROVE_VENDOR_BILLING,
    PERMISSIONS.VIEW_RATE_MANAGEMENT, PERMISSIONS.CREATE_RATE_MANAGEMENT, PERMISSIONS.EDIT_RATE_MANAGEMENT, PERMISSIONS.DELETE_RATE_MANAGEMENT,
    PERMISSIONS.VIEW_VEHICLE_MANAGEMENT, PERMISSIONS.CREATE_VEHICLE_MANAGEMENT, PERMISSIONS.EDIT_VEHICLE_MANAGEMENT, PERMISSIONS.DELETE_VEHICLE_MANAGEMENT,
    PERMISSIONS.VIEW_DRIVER_MANAGEMENT, PERMISSIONS.CREATE_DRIVER_MANAGEMENT, PERMISSIONS.EDIT_DRIVER_MANAGEMENT, PERMISSIONS.DELETE_DRIVER_MANAGEMENT,
    PERMISSIONS.MANAGE_USERS, PERMISSIONS.MANAGE_SYSTEM_SETTINGS,
    PERMISSIONS.VIEW_ANALYTICS, PERMISSIONS.EXPORT_DATA,
    PERMISSIONS.OVERRIDE_BILLING, PERMISSIONS.VIEW_AUDIT_LOGS,
  ],
  manager: [
    PERMISSIONS.VIEW_DASHBOARD,
    PERMISSIONS.VIEW_ENQUIRIES, PERMISSIONS.CREATE_ENQUIRIES, PERMISSIONS.EDIT_ENQUIRIES,
    PERMISSIONS.VIEW_SERVICE_PARTNERS, PERMISSIONS.CREATE_SERVICE_PARTNERS, PERMISSIONS.EDIT_SERVICE_PARTNERS,
    PERMISSIONS.VIEW_ACTIVE_CLIENTS, PERMISSIONS.CREATE_ACTIVE_CLIENTS, PERMISSIONS.EDIT_ACTIVE_CLIENTS,
    PERMISSIONS.VIEW_SERVICE_TICKETS, PERMISSIONS.CREATE_SERVICE_TICKETS, PERMISSIONS.EDIT_SERVICE_TICKETS, PERMISSIONS.ASSIGN_SERVICE_TICKETS,
    PERMISSIONS.VIEW_CAR_RENTALS, PERMISSIONS.CREATE_CAR_RENTALS, PERMISSIONS.EDIT_CAR_RENTALS, PERMISSIONS.ASSIGN_CAR_RENTALS, PERMISSIONS.COMPLETE_CAR_RENTALS,
    PERMISSIONS.VIEW_CLIENT_BILLING, PERMISSIONS.CREATE_CLIENT_BILLING, PERMISSIONS.EDIT_CLIENT_BILLING,
    PERMISSIONS.VIEW_VENDOR_BILLING, PERMISSIONS.CREATE_VENDOR_BILLING, PERMISSIONS.EDIT_VENDOR_BILLING,
    PERMISSIONS.VIEW_RATE_MANAGEMENT, PERMISSIONS.CREATE_RATE_MANAGEMENT, PERMISSIONS.EDIT_RATE_MANAGEMENT,
    PERMISSIONS.VIEW_VEHICLE_MANAGEMENT, PERMISSIONS.CREATE_VEHICLE_MANAGEMENT, PERMISSIONS.EDIT_VEHICLE_MANAGEMENT,
    PERMISSIONS.VIEW_DRIVER_MANAGEMENT, PERMISSIONS.CREATE_DRIVER_MANAGEMENT, PERMISSIONS.EDIT_DRIVER_MANAGEMENT,
    PERMISSIONS.VIEW_ANALYTICS, PERMISSIONS.EXPORT_DATA,
  ],
  user: [
    PERMISSIONS.VIEW_DASHBOARD,
    PERMISSIONS.VIEW_ENQUIRIES, PERMISSIONS.CREATE_ENQUIRIES, PERMISSIONS.EDIT_ENQUIRIES,
    PERMISSIONS.VIEW_SERVICE_PARTNERS,
    PERMISSIONS.VIEW_ACTIVE_CLIENTS,
    PERMISSIONS.VIEW_SERVICE_TICKETS, PERMISSIONS.CREATE_SERVICE_TICKETS, PERMISSIONS.EDIT_SERVICE_TICKETS,
    PERMISSIONS.VIEW_CAR_RENTALS, PERMISSIONS.CREATE_CAR_RENTALS, PERMISSIONS.EDIT_CAR_RENTALS,
    PERMISSIONS.VIEW_CLIENT_BILLING,
    PERMISSIONS.VIEW_VENDOR_BILLING,
    PERMISSIONS.VIEW_RATE_MANAGEMENT,
    PERMISSIONS.VIEW_VEHICLE_MANAGEMENT,
    PERMISSIONS.VIEW_DRIVER_MANAGEMENT,
    PERMISSIONS.VIEW_ANALYTICS,
  ],
} as const;
import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, decimal, boolean, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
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

export const carRentals = pgTable("car_rentals", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  bookingId: varchar("booking_id").unique().notNull(),
  companyName: text("company_name").notNull(),
  customerName: text("customer_name").notNull(),
  customerPhone: text("customer_phone").notNull(),
  bookingType: text("booking_type").notNull(),
  dateTime: text("date_time").notNull(),
  vehicleType: text("vehicle_type").notNull(),
  acOption: text("ac_option").notNull(),
  vehicleRegNo: text("vehicle_reg_no").notNull(),
  pickupLocation: text("pickup_location").notNull(),
  dropLocation: text("drop_location").notNull(),
  driverName: text("driver_name").notNull(),
  driverMobile: text("driver_mobile").notNull(),
  status: text("status").notNull().default("pending"),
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

export const insertCarRentalSchema = createInsertSchema(carRentals).omit({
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

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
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

export type User = typeof users.$inferSelect;
export type Enquiry = typeof enquiries.$inferSelect;
export type ServicePartner = typeof servicePartners.$inferSelect;
export type ActiveClient = typeof activeClients.$inferSelect;
export type ServiceTicket = typeof serviceTickets.$inferSelect;
export type CarRental = typeof carRentals.$inferSelect;
export type ClientBilling = typeof clientBilling.$inferSelect;
export type VendorBilling = typeof vendorBilling.$inferSelect;

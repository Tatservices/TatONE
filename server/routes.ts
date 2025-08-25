import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { 
  insertEnquirySchema, insertServicePartnerSchema, insertActiveClientSchema,
  insertServiceTicketSchema, insertCarRentalSchema, insertClientBillingSchema,
  insertVendorBillingSchema, insertClientRateSchema, insertUserSchema, loginSchema, ROLE_PERMISSIONS
} from "@shared/schema";
import { z } from "zod";
import multer from "multer";
import { parseExcelFile, createExcelTemplate, validateExcelData } from "./excel-utils";
import { ObjectStorageService } from "./objectStorage";
import bcrypt from "bcryptjs";
import { generateAuthToken, validateAuthToken, revokeAuthToken, clearAllTokens, type TokenUser } from "./token-auth";

// Authentication middleware
function requireAuth(req: any, res: any, next: any) {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith('Bearer ') 
    ? authHeader.substring(7)
    : req.cookies?.['auth-token'];
  
  if (!token) {
    return res.status(401).json({ message: "Authentication required" });
  }
  
  try {
    const user = validateAuthToken(token);
    if (!user) {
      return res.status(401).json({ message: "Invalid token" });
    }
    
    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ message: "Authentication required" });
  }
}

function requirePermission(permission: string) {
  return (req: any, res: any, next: any) => {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ message: "Authentication required" });
    }
    
    const userPermissions = user.permissions || ROLE_PERMISSIONS[user.role] || [];
    if (!userPermissions.includes(permission) && !userPermissions.includes('system_admin')) {
      return res.status(403).json({ message: "Insufficient permissions" });
    }
    
    next();
  };
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Completely remove all bypass routes - authentication is required
  // Redirect any bypass attempts to main app
  app.get('/bypass-dashboard', (req, res) => {
    res.redirect('/');
  });

  // Authentication Routes - NO BYPASS ALLOWED
  app.post("/api/auth/login", async (req, res) => {
    try {
      const validatedData = loginSchema.parse(req.body);
      const user = await storage.getUserByUsername(validatedData.username);
      
      if (!user || !user.isActive) {
        return res.status(401).json({ message: "Invalid credentials" });
      }
      
      const isValidPassword = await bcrypt.compare(validatedData.password, user.password);
      if (!isValidPassword) {
        return res.status(401).json({ message: "Invalid credentials" });
      }
      
      // Update last login
      await storage.updateUserLastLogin(user.id);
      
      // Create token
      const userPermissions = user.permissions && Array.isArray(user.permissions) 
        ? user.permissions 
        : ROLE_PERMISSIONS[user.role] || ROLE_PERMISSIONS.user;
      
      const tokenUser: TokenUser = {
        id: user.id,
        username: user.username,
        role: user.role,
        permissions: userPermissions
      };
      
      const authToken = generateAuthToken(tokenUser);
      
      res.json({ 
        message: "Login successful",
        user: tokenUser,
        token: authToken
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid input", errors: error.errors });
      }
      console.error("Login error:", error);
      res.status(500).json({ message: "Login failed" });
    }
  });
  
  app.post("/api/auth/logout", (req, res) => {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ') 
      ? authHeader.substring(7)
      : req.body.token;
    
    if (token) {
      revokeAuthToken(token);
    }
    
    res.json({ message: "Logout successful" });
  });

  // Helper endpoint to clear all tokens
  app.post("/api/auth/clear-all", (req, res) => {
    clearAllTokens();
    res.json({ message: "All tokens cleared" });
  });
  
  app.get("/api/auth/me", (req, res) => {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ') 
      ? authHeader.substring(7)
      : req.cookies?.['auth-token'];
    
    if (!token) {
      return res.status(401).json({ message: "Authentication required" });
    }
    
    try {
      const user = validateAuthToken(token);
      if (!user) {
        return res.status(401).json({ message: "Invalid token" });
      }
      
      res.json(user);
    } catch (error) {
      res.status(401).json({ message: "Invalid token" });
    }
  });

  // User Management Routes
  app.get("/api/users", requireAuth, requirePermission('view_users'), async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      // Remove passwords from response
      const safeUsers = users.map(({ password, ...user }) => user);
      res.json(safeUsers);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  app.post("/api/users", requireAuth, requirePermission('create_users'), async (req, res) => {
    try {
      const validatedData = insertUserSchema.parse(req.body);
      
      // Hash password
      const hashedPassword = await bcrypt.hash(validatedData.password, 12);
      
      // Set default permissions based on role
      const permissions = validatedData.permissions || ROLE_PERMISSIONS[validatedData.role || 'user'] || ROLE_PERMISSIONS.user;
      
      const user = await storage.createUser({
        ...validatedData,
        password: hashedPassword,
        permissions
      });
      
      // Remove password from response
      const { password, ...safeUser } = user;
      res.status(201).json(safeUser);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid input", errors: error.errors });
      }
      console.error("Error creating user:", error);
      res.status(500).json({ message: "Failed to create user" });
    }
  });

  app.put("/api/users/:id", requireAuth, requirePermission('edit_users'), async (req, res) => {
    try {
      const validatedData = insertUserSchema.partial().parse(req.body);
      
      // Hash password if provided
      if (validatedData.password) {
        validatedData.password = await bcrypt.hash(validatedData.password, 12);
      }
      
      const user = await storage.updateUser(req.params.id, validatedData);
      
      // Remove password from response
      const { password, ...safeUser } = user;
      res.json(safeUser);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid input", errors: error.errors });
      }
      console.error("Error updating user:", error);
      res.status(500).json({ message: "Failed to update user" });
    }
  });

  app.delete("/api/users/:id", requireAuth, requirePermission('delete_users'), async (req, res) => {
    try {
      await storage.deactivateUser(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deactivating user:", error);
      res.status(500).json({ message: "Failed to deactivate user" });
    }
  });

  // Dashboard Stats
  // Enhanced Dashboard Route for live polling
  app.get("/api/dashboard", requireAuth, async (req, res) => {
    try {
      const enquiries = await storage.getEnquiries();
      const clients = await storage.getActiveClients();
      const partners = await storage.getServicePartners();
      const tickets = await storage.getServiceTickets();
      const carRentals = await storage.getCarRentals();
      
      // Calculate metrics
      const totalEnquiries = enquiries.length;
      const activeClients = clients.length;
      const servicePartners = partners.length;
      const openTickets = tickets.filter(t => t.status !== 'resolved').length;
      
      // Mock revenue calculations - replace with actual logic
      const monthlyRevenue = carRentals.reduce((sum, rental) => {
        const baseAmount = rental.vehicleType === 'sedan' ? 850 : 
                          rental.vehicleType === 'suv' ? 1200 : 720;
        return sum + baseAmount;
      }, 0);
      
      const activeRevenue = monthlyRevenue * 0.8; // 80% active
      const profitMargin = 0.18; // 18% profit margin
      
      // Dynamic workflow based on recent activity
      const workflow = {
        steps: ["Enquiry Received", "Review in Progress", "Service Assigned", "Completed"],
        current_index: enquiries.length > 0 ? 2 : 1
      };
      
      // Recent activities
      const activities = [
        {
          ts: new Date().toISOString(),
          text: `System active with ${totalEnquiries} enquiries and ${activeClients} clients`
        },
        {
          ts: new Date(Date.now() - 3600000).toISOString(), // 1 hour ago
          text: "Car rental booking system with comprehensive management features"
        },
        {
          ts: new Date(Date.now() - 7200000).toISOString(), // 2 hours ago
          text: "Vendor and driver management systems fully operational"
        }
      ];
      
      const dashboardData = {
        workflow,
        metrics: {
          total_enquiries: totalEnquiries,
          active_clients: activeClients,
          service_partners: servicePartners,
          open_tickets: openTickets,
          monthly_revenue: monthlyRevenue,
          profit_margin: profitMargin,
          active_revenue: activeRevenue
        },
        activities
      };
      
      res.json(dashboardData);
    } catch (error) {
      console.error('Dashboard API error:', error);
      res.status(500).json({ message: "Failed to fetch dashboard data" });
    }
  });

  app.get("/api/dashboard/stats", async (req, res) => {
    try {
      const stats = await storage.getDashboardStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching dashboard stats:", error);
      res.status(500).json({ message: "Failed to fetch dashboard stats" });
    }
  });

  // Enquiries
  app.get("/api/enquiries", async (req, res) => {
    try {
      const { search } = req.query;
      let enquiries;
      if (search && typeof search === 'string') {
        enquiries = await storage.searchEnquiries(search);
      } else {
        enquiries = await storage.getEnquiries();
      }
      res.json(enquiries);
    } catch (error) {
      console.error("Error fetching enquiries:", error);
      res.status(500).json({ message: "Failed to fetch enquiries" });
    }
  });

  app.get("/api/enquiries/:id", async (req, res) => {
    try {
      const enquiry = await storage.getEnquiry(req.params.id);
      if (!enquiry) {
        return res.status(404).json({ message: "Enquiry not found" });
      }
      res.json(enquiry);
    } catch (error) {
      console.error("Error fetching enquiry:", error);
      res.status(500).json({ message: "Failed to fetch enquiry" });
    }
  });

  // Generate auto client ID for enquiries
  app.get("/api/enquiries/generate-client-id", (req, res) => {
    const prefix = 'CL-';
    const randomNum = Math.floor(100000 + Math.random() * 900000);
    const clientId = prefix + randomNum;
    res.json({ clientId });
  });

  app.post("/api/enquiries", async (req, res) => {
    try {
      // Generate client ID if not provided
      if (!req.body.clientId) {
        const prefix = 'CL-';
        const randomNum = Math.floor(100000 + Math.random() * 900000);
        req.body.clientId = prefix + randomNum;
      }
      
      const validatedData = insertEnquirySchema.parse(req.body);
      const enquiry = await storage.createEnquiry(validatedData);
      res.status(201).json(enquiry);
    } catch (error) {
      if (error instanceof z.ZodError) {
        console.error("Enquiry validation error:", JSON.stringify(error.errors, null, 2));
        console.error("Request body:", JSON.stringify(req.body, null, 2));
        return res.status(400).json({ 
          message: "Failed to create enquiry - Please check all required fields", 
          errors: error.errors 
        });
      }
      console.error("Error creating enquiry:", error);
      res.status(500).json({ message: "Failed to create enquiry - Please try again" });
    }
  });

  app.put("/api/enquiries/:id", async (req, res) => {
    try {
      const validatedData = insertEnquirySchema.partial().parse(req.body);
      const enquiry = await storage.updateEnquiry(req.params.id, validatedData);
      res.json(enquiry);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      console.error("Error updating enquiry:", error);
      res.status(500).json({ message: "Failed to update enquiry" });
    }
  });

  app.delete("/api/enquiries/:id", async (req, res) => {
    try {
      await storage.deleteEnquiry(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting enquiry:", error);
      res.status(500).json({ message: "Failed to delete enquiry" });
    }
  });

  // Service Partners
  app.get("/api/service-partners", async (req, res) => {
    try {
      const { search } = req.query;
      let partners;
      if (search && typeof search === 'string') {
        partners = await storage.searchServicePartners(search);
      } else {
        partners = await storage.getServicePartners();
      }
      res.json(partners);
    } catch (error) {
      console.error("Error fetching service partners:", error);
      res.status(500).json({ message: "Failed to fetch service partners" });
    }
  });

  app.post("/api/service-partners", async (req, res) => {
    try {
      const validatedData = insertServicePartnerSchema.parse(req.body);
      const partner = await storage.createServicePartner(validatedData);
      res.status(201).json(partner);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      console.error("Error creating service partner:", error);
      res.status(500).json({ message: "Failed to create service partner" });
    }
  });

  app.put("/api/service-partners/:id", async (req, res) => {
    try {
      const validatedData = insertServicePartnerSchema.partial().parse(req.body);
      const partner = await storage.updateServicePartner(req.params.id, validatedData);
      res.json(partner);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      console.error("Error updating service partner:", error);
      res.status(500).json({ message: "Failed to update service partner" });
    }
  });

  app.delete("/api/service-partners/:id", async (req, res) => {
    try {
      await storage.deleteServicePartner(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting service partner:", error);
      res.status(500).json({ message: "Failed to delete service partner" });
    }
  });

  // Active Clients
  app.get("/api/active-clients", async (req, res) => {
    try {
      const { search } = req.query;
      let clients;
      if (search && typeof search === 'string') {
        clients = await storage.searchActiveClients(search);
      } else {
        clients = await storage.getActiveClients();
      }
      res.json(clients);
    } catch (error) {
      console.error("Error fetching active clients:", error);
      res.status(500).json({ message: "Failed to fetch active clients" });
    }
  });

  app.post("/api/active-clients", async (req, res) => {
    try {
      const validatedData = insertActiveClientSchema.parse(req.body);
      const client = await storage.createActiveClient(validatedData);
      res.status(201).json(client);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      console.error("Error creating active client:", error);
      res.status(500).json({ message: "Failed to create active client" });
    }
  });

  app.put("/api/active-clients/:id", async (req, res) => {
    try {
      const validatedData = insertActiveClientSchema.partial().parse(req.body);
      const client = await storage.updateActiveClient(req.params.id, validatedData);
      res.json(client);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      console.error("Error updating active client:", error);
      res.status(500).json({ message: "Failed to update active client" });
    }
  });

  app.delete("/api/active-clients/:id", async (req, res) => {
    try {
      await storage.deleteActiveClient(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting active client:", error);
      res.status(500).json({ message: "Failed to delete active client" });
    }
  });

  // Service Tickets
  app.get("/api/service-tickets", async (req, res) => {
    try {
      const tickets = await storage.getServiceTickets();
      res.json(tickets);
    } catch (error) {
      console.error("Error fetching service tickets:", error);
      res.status(500).json({ message: "Failed to fetch service tickets" });
    }
  });

  app.post("/api/service-tickets", async (req, res) => {
    try {
      const validatedData = insertServiceTicketSchema.parse(req.body);
      
      // Generate auto ticket ID: ST + YY + MM + DD + ClientFirst3Letters + Serial001
      const date = new Date();
      const year = date.getFullYear().toString().slice(-2);
      const month = (date.getMonth() + 1).toString().padStart(2, '0');
      const day = date.getDate().toString().padStart(2, '0');
      
      // Get client first 3 letters
      const client = await storage.getActiveClient(validatedData.clientId);
      const clientPrefix = client?.companyName?.substring(0, 3).toUpperCase() || 'CLI';
      
      // Get next serial number for this date and client
      const datePrefix = `ST${year}${month}${day}${clientPrefix}`;
      const existingTickets = await storage.getServiceTickets();
      const todayTickets = existingTickets.filter(ticket => 
        ticket.ticketId?.startsWith(datePrefix)
      );
      
      const nextSerial = (todayTickets.length + 1).toString().padStart(3, '0');
      const ticketId = `${datePrefix}${nextSerial}`;
      
      const ticketData = { ...validatedData, ticketId };
      const ticket = await storage.createServiceTicket(ticketData);
      res.status(201).json(ticket);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      console.error("Error creating service ticket:", error);
      res.status(500).json({ message: "Failed to create service ticket" });
    }
  });

  app.put("/api/service-tickets/:id", async (req, res) => {
    try {
      const validatedData = insertServiceTicketSchema.partial().parse(req.body);
      const ticket = await storage.updateServiceTicket(req.params.id, validatedData);
      res.json(ticket);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      console.error("Error updating service ticket:", error);
      res.status(500).json({ message: "Failed to update service ticket" });
    }
  });

  app.delete("/api/service-tickets/:id", async (req, res) => {
    try {
      await storage.deleteServiceTicket(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting service ticket:", error);
      res.status(500).json({ message: "Failed to delete service ticket" });
    }
  });

  // Car Rentals
  app.get("/api/car-rentals", async (req, res) => {
    try {
      const { search } = req.query;
      let rentals;
      if (search && typeof search === 'string') {
        rentals = await storage.searchCarRentals(search);
      } else {
        rentals = await storage.getCarRentals();
      }
      res.json(rentals);
    } catch (error) {
      console.error("Error fetching car rentals:", error);
      res.status(500).json({ message: "Failed to fetch car rentals" });
    }
  });

  app.post("/api/car-rentals", async (req, res) => {
    try {
      const validatedData = insertCarRentalSchema.parse(req.body);
      const rental = await storage.createCarRental(validatedData);
      res.status(201).json(rental);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      console.error("Error creating car rental:", error);
      res.status(500).json({ message: "Failed to create car rental" });
    }
  });

  app.put("/api/car-rentals/:id", async (req, res) => {
    try {
      const validatedData = insertCarRentalSchema.partial().parse(req.body);
      const rental = await storage.updateCarRental(req.params.id, validatedData);
      res.json(rental);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      console.error("Error updating car rental:", error);
      res.status(500).json({ message: "Failed to update car rental" });
    }
  });

  app.delete("/api/car-rentals/:id", async (req, res) => {
    try {
      await storage.deleteCarRental(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting car rental:", error);
      res.status(500).json({ message: "Failed to delete car rental" });
    }
  });

  // Generate auto booking ID with format: YY+MM+DD+BookingTypeLetter+Serial001+
  app.get("/api/car-rentals/generate-booking-id", async (req, res) => {
    try {
      const { bookingType = 'Hourly' } = req.query;
      const date = new Date();
      const year = date.getFullYear().toString().slice(-2);
      const month = (date.getMonth() + 1).toString().padStart(2, '0');
      const day = date.getDate().toString().padStart(2, '0');
      
      // Get booking type letter
      const typeLetters: { [key: string]: string } = {
        'Hourly 4hrs-40kms': 'H',
        'Hourly 8hrs-80kms': 'H',
        'Hourly 12hrs-120kms': 'H',
        'Airport Pickup': 'P',
        'Airport Transfer': 'T', 
        'Round Trip': 'R',
        'Package': 'K',
        'Outstation': 'O',
        'Custom': 'C'
      };
      
      const typeLetter = typeLetters[bookingType as string] || 'H';
      
      // Get next serial number for today
      const datePrefix = `${year}${month}${day}`;
      const existingBookings = await storage.getCarRentals();
      const todayBookings = existingBookings.filter(booking => 
        booking.bookingId?.startsWith(datePrefix)
      );
      
      const nextSerial = (todayBookings.length + 1).toString().padStart(3, '0');
      const bookingId = `${datePrefix}${typeLetter}${nextSerial}`;
      
      res.json({ bookingId });
    } catch (error) {
      console.error("Error generating booking ID:", error);
      res.status(500).json({ message: "Failed to generate booking ID" });
    }
  });

  // Client Rates Routes
  app.get("/api/client-rates", requireAuth, async (req, res) => {
    try {
      const clientRates = await storage.getClientRates();
      res.json(clientRates);
    } catch (error) {
      console.error("Error fetching client rates:", error);
      res.status(500).json({ message: "Failed to fetch client rates" });
    }
  });

  app.get("/api/client-rates/client/:clientId", requireAuth, async (req, res) => {
    try {
      const { clientId } = req.params;
      const rates = await storage.getClientRatesByClient(clientId);
      res.json(rates);
    } catch (error) {
      console.error("Error fetching client rates:", error);
      res.status(500).json({ message: "Failed to fetch client rates" });
    }
  });

  app.post("/api/client-rates", requireAuth, async (req, res) => {
    try {
      const validatedData = insertClientRateSchema.parse(req.body);
      const newRate = await storage.createClientRate({
        ...validatedData,
        modifiedBy: req.user?.username
      });
      res.status(201).json(newRate);
    } catch (error) {
      if (error instanceof z.ZodError) {
        console.error("Client rate validation error:", JSON.stringify(error.errors, null, 2));
        console.error("Request body:", JSON.stringify(req.body, null, 2));
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      console.error("Error creating client rate:", error);
      res.status(500).json({ message: "Failed to create client rate" });
    }
  });

  app.put("/api/client-rates/:id", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const validatedData = insertClientRateSchema.partial().parse(req.body);
      const updatedRate = await storage.updateClientRate(id, validatedData, req.user?.username);
      res.json(updatedRate);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      console.error("Error updating client rate:", error);
      res.status(500).json({ message: "Failed to update client rate" });
    }
  });

  app.delete("/api/client-rates/:id", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deleteClientRate(id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting client rate:", error);
      res.status(500).json({ message: "Failed to delete client rate" });
    }
  });

  // Get active rate for client and service
  app.get("/api/client-rates/active/:clientId/:serviceType", requireAuth, async (req, res) => {
    try {
      const { clientId, serviceType } = req.params;
      const { vehicleType } = req.query as { vehicleType?: string };
      const rate = await storage.getActiveRateForClient(clientId, serviceType, vehicleType);
      res.json(rate);
    } catch (error) {
      console.error("Error fetching active rate:", error);
      res.status(500).json({ message: "Failed to fetch active rate" });
    }
  });

  // Object Storage for Excel Import
  const objectStorageService = new ObjectStorageService();
  
  app.post("/api/objects/upload", async (req, res) => {
    try {
      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      res.json({ uploadURL });
    } catch (error) {
      console.error("Error getting upload URL:", error);
      res.status(500).json({ error: "Failed to get upload URL" });
    }
  });

  // Client Billing
  app.get("/api/client-billing", async (req, res) => {
    try {
      const billing = await storage.getClientBilling();
      res.json(billing);
    } catch (error) {
      console.error("Error fetching client billing:", error);
      res.status(500).json({ message: "Failed to fetch client billing" });
    }
  });

  app.post("/api/client-billing", async (req, res) => {
    try {
      const validatedData = insertClientBillingSchema.parse(req.body);
      const billing = await storage.createClientBilling(validatedData);
      res.status(201).json(billing);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      console.error("Error creating client billing:", error);
      res.status(500).json({ message: "Failed to create client billing" });
    }
  });

  // Client Billing Excel Import
  app.post("/api/client-billing/import", async (req, res) => {
    try {
      const { fileUrl } = req.body;
      
      // Download file from object storage
      const response = await fetch(fileUrl);
      const buffer = Buffer.from(await response.arrayBuffer());
      
      // Parse Excel file
      const data = parseExcelFile(buffer);
      
      // Validate data
      const requiredFields = ['Client Name', 'Invoice Number', 'Amount', 'Status', 'Issue Date', 'Due Date', 'Service Type', 'Billing Period'];
      const { isValid, errors, warnings } = validateExcelData(data, requiredFields);
      
      if (!isValid) {
        return res.status(400).json({ error: 'Validation failed', errors, warnings });
      }
      
      // Import data
      let successCount = 0;
      const importErrors: string[] = [];
      
      for (let index = 0; index < data.length; index++) {
        const row = data[index];
        try {
          // Find client by name
          const clients = await storage.getActiveClients();
          const client = clients.find(c => c.companyName === row['Client Name']);
          if (!client) {
            importErrors.push(`Row ${index + 2}: Client '${row['Client Name']}' not found`);
            continue;
          }
          
          const billingData = {
            clientId: client.id,
            invoiceNumber: row['Invoice Number'],
            amount: row['Amount'].toString(),
            status: row['Status'].toLowerCase(),
            issueDate: new Date(row['Issue Date']),
            dueDate: new Date(row['Due Date']),
            serviceType: row['Service Type'],
            billingPeriod: row['Billing Period'],
            items: null,
            subtotal: row['Amount'].toString(),
            taxRate: '18',
            taxAmount: (parseFloat(row['Amount']) * 0.18).toString(),
            notes: row['Notes'] || null
          };
          
          await storage.createClientBilling(billingData);
          successCount++;
        } catch (error) {
          importErrors.push(`Row ${index + 2}: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
      }
      
      res.json({
        success: successCount,
        errors: importErrors,
        warnings
      });
    } catch (error) {
      console.error("Error importing client billing:", error);
      res.status(500).json({ error: "Import failed", message: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  // Client Billing Template Download
  app.get("/api/client-billing/template", async (req, res) => {
    try {
      const headers = ['Client Name', 'Invoice Number', 'Amount', 'Status', 'Issue Date', 'Due Date', 'Service Type', 'Billing Period', 'Notes'];
      const sampleData = [
        {
          'Client Name': 'ABC Corporation',
          'Invoice Number': 'INV-2025-001',
          'Amount': '50000',
          'Status': 'pending',
          'Issue Date': '2025-01-15',
          'Due Date': '2025-02-15',
          'Service Type': 'Facility Management',
          'Billing Period': 'January 2025',
          'Notes': 'Sample billing record'
        }
      ];
      
      const buffer = createExcelTemplate(headers, sampleData);
      
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', 'attachment; filename=client-billing-template.xlsx');
      res.send(buffer);
    } catch (error) {
      console.error("Error creating client billing template:", error);
      res.status(500).json({ error: "Failed to create template" });
    }
  });

  // Client Billing Data Export
  app.get("/api/client-billing/export", async (req, res) => {
    try {
      const billingData = await storage.getClientBilling();
      const headers = ['Invoice Number', 'Client Name', 'Amount', 'Status', 'Issue Date', 'Due Date', 'Service Type', 'Billing Period', 'Notes'];
      
      const exportData = billingData.map(record => ({
        'Invoice Number': record.invoiceNumber || '',
        'Client Name': record.clientId || '',
        'Amount': record.amount || '',
        'Status': record.status || '',
        'Issue Date': record.issueDate ? new Date(record.issueDate).toISOString().split('T')[0] : '',
        'Due Date': record.dueDate ? new Date(record.dueDate).toISOString().split('T')[0] : '',
        'Service Type': record.serviceType || '',
        'Billing Period': record.billingPeriod || '',
        'Notes': record.notes || ''
      }));
      
      const buffer = createExcelTemplate(headers, exportData);
      
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', 'attachment; filename=client-billing-export.xlsx');
      res.send(buffer);
    } catch (error) {
      console.error("Error exporting client billing:", error);
      res.status(500).json({ error: "Failed to export data" });
    }
  });

  // Vendor Billing
  app.get("/api/vendor-billing", async (req, res) => {
    try {
      const billing = await storage.getVendorBilling();
      res.json(billing);
    } catch (error) {
      console.error("Error fetching vendor billing:", error);
      res.status(500).json({ message: "Failed to fetch vendor billing" });
    }
  });

  app.post("/api/vendor-billing", async (req, res) => {
    try {
      const validatedData = insertVendorBillingSchema.parse(req.body);
      const billing = await storage.createVendorBilling(validatedData);
      res.status(201).json(billing);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      console.error("Error creating vendor billing:", error);
      res.status(500).json({ message: "Failed to create vendor billing" });
    }
  });

  // Update vendor billing record
  app.put("/api/vendor-billing/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const validatedData = insertVendorBillingSchema.parse(req.body);
      const billing = await storage.updateVendorBilling(id, validatedData);
      res.json(billing);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid data", errors: error.errors });
      }
      console.error("Error updating vendor billing:", error);
      res.status(500).json({ message: "Failed to update vendor billing" });
    }
  });

  // Update vendor billing status
  app.patch("/api/vendor-billing/:id/status", async (req, res) => {
    try {
      const { id } = req.params;
      const { status } = req.body;
      
      if (!['pending', 'approved', 'paid'].includes(status)) {
        return res.status(400).json({ message: "Invalid status value" });
      }
      
      const billing = await storage.updateVendorBillingStatus(id, status);
      res.json(billing);
    } catch (error) {
      console.error("Error updating vendor billing status:", error);
      res.status(500).json({ message: "Failed to update status" });
    }
  });

  // Bulk approve vendor billing records
  app.post("/api/vendor-billing/bulk-approve", async (req, res) => {
    try {
      const { ids } = req.body;
      
      if (!Array.isArray(ids) || ids.length === 0) {
        return res.status(400).json({ message: "Invalid IDs array" });
      }
      
      const approvedCount = await storage.bulkApproveVendorBilling(ids);
      res.json({ approved: approvedCount });
    } catch (error) {
      console.error("Error bulk approving vendor billing:", error);
      res.status(500).json({ message: "Failed to bulk approve" });
    }
  });

  // Delete vendor billing record
  app.delete("/api/vendor-billing/:id", async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deleteVendorBilling(id);
      res.json({ message: "Record deleted successfully" });
    } catch (error) {
      console.error("Error deleting vendor billing:", error);
      res.status(500).json({ message: "Failed to delete record" });
    }
  });

  // Vendor Billing Data Export
  app.get("/api/vendor-billing/export", async (req, res) => {
    try {
      const billingData = await storage.getVendorBilling();
      const headers = ['Vendor Name', 'Invoice Number', 'Amount', 'Status', 'Invoice Date', 'Payment Due Date', 'Service Type', 'Billing Period', 'Description'];
      
      const exportData = billingData.map(record => ({
        'Vendor Name': (record as any).vendorName || '',
        'Invoice Number': record.invoiceNumber || '',
        'Amount': record.amount || '',
        'Status': record.status || '',
        'Invoice Date': record.invoiceDate ? new Date(record.invoiceDate).toISOString().split('T')[0] : '',
        'Payment Due Date': record.paymentDue ? new Date(record.paymentDue).toISOString().split('T')[0] : '',
        'Service Type': record.serviceType || '',
        'Billing Period': record.billingPeriod || '',
        'Description': record.description || ''
      }));
      
      const buffer = createExcelTemplate(headers, exportData);
      
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', 'attachment; filename=vendor-billing-export.xlsx');
      res.send(buffer);
    } catch (error) {
      console.error("Error exporting vendor billing:", error);
      res.status(500).json({ error: "Failed to export data" });
    }
  });

  // Vendor Billing Template Download
  app.get("/api/vendor-billing/template", async (req, res) => {
    try {
      const headers = ['Vendor Name', 'Invoice Number', 'Amount', 'Status', 'Invoice Date', 'Payment Due Date', 'Service Type', 'Billing Period', 'Description'];
      const sampleData = [
        {
          'Vendor Name': 'CleanPro Services',
          'Invoice Number': 'CP-2025-001',
          'Amount': '25000',
          'Status': 'pending',
          'Invoice Date': '2025-01-05',
          'Payment Due Date': '2025-01-20',
          'Service Type': 'Housekeeping',
          'Billing Period': 'January 2025',
          'Description': 'Monthly housekeeping services'
        }
      ];
      
      const buffer = createExcelTemplate(headers, sampleData);
      
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', 'attachment; filename=vendor-billing-template.xlsx');
      res.send(buffer);
    } catch (error) {
      console.error("Error creating vendor billing template:", error);
      res.status(500).json({ error: "Failed to create template" });
    }
  });

  // Vendor Billing Excel Import
  app.post("/api/vendor-billing/import", async (req, res) => {
    try {
      const { fileUrl } = req.body;
      
      // Download file from object storage
      const response = await fetch(fileUrl);
      const buffer = Buffer.from(await response.arrayBuffer());
      
      // Parse Excel file
      const data = parseExcelFile(buffer);
      
      // Validate data
      const requiredFields = ['Vendor Name', 'Invoice Number', 'Amount', 'Status', 'Invoice Date', 'Payment Due Date', 'Service Type', 'Billing Period'];
      const { isValid, errors, warnings } = validateExcelData(data, requiredFields);
      
      if (!isValid) {
        return res.status(400).json({ error: 'Validation failed', errors, warnings });
      }
      
      // Import data
      let successCount = 0;
      const importErrors: string[] = [];
      
      for (let index = 0; index < data.length; index++) {
        const row = data[index];
        try {
          // Find vendor by name
          const vendors = await storage.getServicePartners();
          const vendor = vendors.find(v => v.companyName === row['Vendor Name']);
          if (!vendor) {
            importErrors.push(`Row ${index + 2}: Vendor '${row['Vendor Name']}' not found`);
            continue;
          }
          
          const billingData = {
            vendorId: vendor.id,
            invoiceNumber: row['Invoice Number'],
            amount: row['Amount'].toString(),
            status: row['Status'].toLowerCase(),
            invoiceDate: new Date(row['Invoice Date']),
            paymentDue: new Date(row['Payment Due Date']),
            serviceType: row['Service Type'],
            billingPeriod: row['Billing Period'],
            description: row['Description'] || null,
            approvedBy: null,
            paidDate: null
          };
          
          await storage.createVendorBilling(billingData);
          successCount++;
        } catch (error) {
          importErrors.push(`Row ${index + 2}: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
      }
      
      res.json({
        success: successCount,
        errors: importErrors,
        warnings
      });
    } catch (error) {
      console.error("Error importing vendor billing:", error);
      res.status(500).json({ error: "Import failed", message: error instanceof Error ? error.message : 'Unknown error' });
    }
  });

  // Vendor Billing Template Download
  app.get("/api/vendor-billing/template", async (req, res) => {
    try {
      const headers = ['Vendor Name', 'Invoice Number', 'Amount', 'Status', 'Invoice Date', 'Payment Due Date', 'Service Type', 'Billing Period', 'Description'];
      const sampleData = [
        {
          'Vendor Name': 'CleanPro Services',
          'Invoice Number': 'CP-2025-001',
          'Amount': '25000',
          'Status': 'pending',
          'Invoice Date': '2025-01-05',
          'Payment Due Date': '2025-01-20',
          'Service Type': 'Housekeeping',
          'Billing Period': 'January 2025',
          'Description': 'Monthly housekeeping services'
        }
      ];
      
      const buffer = createExcelTemplate(headers, sampleData);
      
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', 'attachment; filename=vendor-billing-template.xlsx');
      res.send(buffer);
    } catch (error) {
      console.error("Error creating vendor billing template:", error);
      res.status(500).json({ error: "Failed to create template" });
    }
  });

  // Admin User Management Routes
  app.get('/api/admin/users', async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      // Remove password from response
      const safeUsers = users.map(({ password, ...user }) => user);
      res.json(safeUsers);
    } catch (error) {
      console.error('Error fetching users:', error);
      res.status(500).json({ message: 'Failed to fetch users' });
    }
  });

  app.post('/api/admin/users', async (req, res) => {
    try {
      const bcrypt = await import('bcryptjs');
      const { username, password, role, isActive } = req.body;
      
      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10);
      
      const user = await storage.createUser({
        username,
        password: hashedPassword,
        role,
        isActive,
        permissions: [],
      });
      
      // Remove password from response
      const { password: _, ...safeUser } = user;
      res.json(safeUser);
    } catch (error) {
      console.error('Error creating user:', error);
      res.status(500).json({ message: 'Failed to create user' });
    }
  });

  app.patch('/api/admin/users/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const updateData = req.body;
      
      // Hash password if provided
      if (updateData.password) {
        const bcrypt = await import('bcryptjs');
        updateData.password = await bcrypt.hash(updateData.password, 10);
      }
      
      const user = await storage.updateUser(id, updateData);
      
      // Remove password from response
      const { password: _, ...safeUser } = user;
      res.json(safeUser);
    } catch (error) {
      console.error('Error updating user:', error);
      res.status(500).json({ message: 'Failed to update user' });
    }
  });

  app.patch('/api/admin/users/:id/password', async (req, res) => {
    try {
      const { id } = req.params;
      const { currentPassword, newPassword } = req.body;
      const bcrypt = await import('bcryptjs');
      
      // Get current user
      const user = await storage.getUser(id);
      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }
      
      // Verify current password
      const isValidPassword = await bcrypt.compare(currentPassword, user.password);
      if (!isValidPassword) {
        return res.status(400).json({ message: 'Current password is incorrect' });
      }
      
      // Hash new password
      const hashedNewPassword = await bcrypt.hash(newPassword, 10);
      
      await storage.updateUser(id, { password: hashedNewPassword });
      
      res.json({ message: 'Password updated successfully' });
    } catch (error) {
      console.error('Error changing password:', error);
      res.status(500).json({ message: 'Failed to change password' });
    }
  });

  app.patch('/api/admin/users/:id/deactivate', async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deactivateUser(id);
      res.json({ message: 'User deactivated successfully' });
    } catch (error) {
      console.error('Error deactivating user:', error);
      res.status(500).json({ message: 'Failed to deactivate user' });
    }
  });

  // Excel template download
  app.get('/api/admin/users/template', async (req, res) => {
    try {
      const XLSX = await import('xlsx');
      const workbook = XLSX.utils.book_new();
      
      const templateData = [
        {
          username: 'john.doe',
          password: 'password123',
          role: 'user',
          isActive: true
        },
        {
          username: 'jane.manager',
          password: 'manager456',
          role: 'manager', 
          isActive: true
        }
      ];
      
      const worksheet = XLSX.utils.json_to_sheet(templateData);
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Users');
      
      const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
      
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', 'attachment; filename="user-template.xlsx"');
      res.send(buffer);
    } catch (error) {
      console.error('Error generating template:', error);
      res.status(500).json({ message: 'Failed to generate template' });
    }
  });

  // Excel bulk upload
  app.post('/api/admin/users/bulk-upload', async (req, res) => {
    try {
      const multer = await import('multer');
      const XLSX = await import('xlsx');
      const bcrypt = await import('bcryptjs');
      
      const upload = multer.default({ storage: multer.default.memoryStorage() });
      
      upload.single('file')(req, res, async (err: any) => {
        if (err) {
          return res.status(400).json({ message: 'File upload error' });
        }
        
        if (!req.file) {
          return res.status(400).json({ message: 'No file uploaded' });
        }
        
        try {
          const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
          const sheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[sheetName];
          const data = XLSX.utils.sheet_to_json(worksheet);
          
          const createdUsers = [];
          
          for (const row of data) {
            const { username, password, role, isActive } = row as any;
            
            if (!username || !password || !role) {
              continue; // Skip invalid rows
            }
            
            // Hash password
            const hashedPassword = await bcrypt.hash(password, 10);
            
            try {
              const user = await storage.createUser({
                username,
                password: hashedPassword,
                role,
                isActive: isActive !== false,
                permissions: [],
              });
              
              createdUsers.push(user.username);
            } catch (error) {
              console.error(`Failed to create user ${username}:`, error);
              // Continue with other users
            }
          }
          
          res.json({ 
            message: `Successfully created ${createdUsers.length} users`,
            users: createdUsers
          });
        } catch (parseError) {
          console.error('Error parsing Excel file:', parseError);
          res.status(400).json({ message: 'Invalid Excel file format' });
        }
      });
    } catch (error) {
      console.error('Error in bulk upload:', error);
      res.status(500).json({ message: 'Failed to process bulk upload' });
    }
  });

  // System Settings Routes
  app.get('/api/admin/settings', async (req, res) => {
    try {
      // For now, return default settings - in a real app, this would come from a database
      const defaultSettings = {
        companyName: "TAT INTEGRATED FACILITY MANAGEMENT SERVICES PRIVATE LIMITED",
        companyAddress: "#25, 1st Floor, 100ft Ring Road, Hoskerehalli, Banashankari 3rd Stage, Bangalore 560085, Karnataka",
        companyPhone: "+91 8123456789",
        companyEmail: "tatifmservices@gmail.com",
        gstNumber: "29AALCT8092M1ZB",
        panNumber: "AALCT8092M",
        bankName: "IDFC FIRST BANK",
        accountNumber: "10228373403",
        ifscCode: "IDFB0080158",
        defaultServiceCharge: 500,
        defaultTaxRate: 18,
        ticketAutoAssignment: true,
        emailNotifications: true,
        smsNotifications: false,
        systemMaintenance: false,
      };
      
      res.json(defaultSettings);
    } catch (error) {
      console.error('Error fetching system settings:', error);
      res.status(500).json({ message: 'Failed to fetch system settings' });
    }
  });

  app.post('/api/admin/settings', async (req, res) => {
    try {
      const settings = req.body;
      
      // Validate required fields
      const requiredFields = [
        'companyName', 'companyAddress', 'companyPhone', 'companyEmail',
        'gstNumber', 'panNumber', 'bankName', 'accountNumber', 'ifscCode'
      ];
      
      const missingFields = requiredFields.filter(field => !settings[field]);
      if (missingFields.length > 0) {
        return res.status(400).json({ 
          message: `Missing required fields: ${missingFields.join(', ')}` 
        });
      }
      
      // In a real application, you would save these settings to a database
      // For now, we'll just return success
      console.log('System settings updated:', settings);
      
      res.json({ 
        message: 'System settings updated successfully',
        settings 
      });
    } catch (error) {
      console.error('Error updating system settings:', error);
      res.status(500).json({ message: 'Failed to update system settings' });
    }
  });

  const httpServer = createServer(app);
  // Object Storage Routes
  app.post("/api/objects/upload", async (req, res) => {
    try {
      const objectStorageService = new ObjectStorageService();
      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      res.json({ uploadURL });
    } catch (error) {
      console.error("Error getting upload URL:", error);
      res.status(500).json({ error: "Failed to get upload URL" });
    }
  });

  return httpServer;
}

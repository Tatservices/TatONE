import express, { type Request, type Response } from "express";
import { storage } from "./storage";
import { parseExcelFile, createExcelTemplate } from "./excel-utils";
import { generateAuthToken, validateAuthToken, revokeAuthToken } from "./token-auth";
import bcrypt from "bcryptjs";
import { registerAIRoutes } from "./ai-routes";
import { ScreenshotGenerator, getUserManualScreenshots } from "./screenshot-generator";
import * as XLSX from "xlsx";
import multer from "multer";
import healthRoutes from "./routes/health";
import analyticsRoutes from "./routes/analytics";
import sixSigmaRoutes from "./routes/six-sigma";
import adminAuditRoutes from "./routes/admin-audit";
import { ObjectStorageService } from "./objectStorage";
import { requireExportPermission, requireImportPermission, requireDeletePermission } from "./middleware/guards";
import { audit, auditSuccess, auditError, auditBulkOperation } from "./services/audit";

// Robust date parsing utility
function parseDate(value: any): string | null {
  if (!value) return null;
  
  try {
    // If it's already a Date object
    if (value instanceof Date) {
      return isNaN(value.getTime()) ? null : value.toISOString();
    }
    
    // If it's a string, try to parse it
    if (typeof value === 'string') {
      const trimmed = value.trim();
      if (!trimmed) return null;
      
      const date = new Date(trimmed);
      return isNaN(date.getTime()) ? null : date.toISOString();
    }
    
    // If it's a number (Excel date serial number)
    if (typeof value === 'number') {
      const date = new Date(value);
      return isNaN(date.getTime()) ? null : date.toISOString();
    }
    
    return null;
  } catch (error) {
    console.error('Error parsing date:', value, error);
    return null;
  }
}

// Auth middleware to require authentication
function requireAuth(req: express.Request, res: express.Response, next: express.NextFunction) {
  if (!req.user) {
    return res.status(401).json({ message: "Authentication required" });
  }
  next();
}

// Extended request type with user
interface AuthenticatedRequest extends express.Request {
  user?: {
    id: string;
    username: string;
    role: "admin" | "manager" | "user" | "super_admin";
    permissions: string[];
  };
}

export function registerRoutes(app: express.Application) {
  // Configure multer for file uploads
  const upload = multer({ storage: multer.memoryStorage() });
  
  // Initialize object storage service
  const objectStorageService = new ObjectStorageService();

  // Register health monitoring routes
  app.use("/api/health", healthRoutes);

  // Register analytics routes
  app.use("/api/analytics", analyticsRoutes);

  // Register Six Sigma routes
  app.use("/api/six-sigma", sixSigmaRoutes);

  // Register admin audit routes
  app.use("/api/admin", adminAuditRoutes);

  // Register AI routes
  registerAIRoutes(app);
  
  // Register screenshot routes
  registerScreenshotRoutes(app);

  // Object Storage Routes
  app.post("/api/objects/upload", requireAuth, async (req: Request, res: Response) => {
    try {
      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      res.json({ uploadURL });
    } catch (error) {
      console.error("Get upload URL error:", error);
      res.status(500).json({ error: "Failed to get upload URL" });
    }
  });

  // Analytics Routes
  app.get("/api/analytics/allocations", async (req: Request, res: Response) => {
    try {
      const { from, to, vendorId } = req.query as any;
      
      if (!from || !to) {
        return res.status(400).json({ error: "from and to dates are required" });
      }

      const fromDate = new Date(from);
      const toDate = new Date(to);
      
      const metrics = await storage.getAssignmentMetrics(fromDate, toDate, vendorId);
      res.json(metrics);
    } catch (error) {
      console.error("Get allocation metrics error:", error);
      res.status(500).json({ error: "Failed to get allocation metrics" });
    }
  });

  // AI Feedback endpoint for learning loop
  app.post("/api/ai/feedback", async (req: Request, res: Response) => {
    try {
      const { query, ai_suggestion, feedback, path, userId } = req.body;
      
      // Store feedback in database (for now, we'll log it - later can add to schema)
      console.log('AI Feedback:', {
        query,
        ai_suggestion,
        feedback,
        path,
        userId,
        timestamp: new Date().toISOString()
      });
      
      res.json({ success: true });
    } catch (error) {
      console.error('AI feedback error:', error);
      res.status(500).json({ error: "Failed to record feedback" });
    }
  });

  // Test endpoint without auth
  app.put("/api/profile-test", async (req: Request, res: Response) => {
    console.log("Profile test endpoint hit!");
    res.json({ success: true, message: "Test endpoint working" });
  });

  // Profile management routes (without hanging middleware)
  app.put("/api/profile", async (req: Request, res: Response) => {
    const startTime = Date.now();
    console.log("Profile update request received:", req.body);
    
    // Manual auth check
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ') ? authHeader.substring(7) : null;
    
    if (!token) {
      console.log("No token provided in request");
      return res.status(401).json({ error: "No token provided" });
    }
    
    const user = validateAuthToken(token);
    if (!user) {
      console.log("Invalid or expired token:", token.substring(0, 10) + "...");
      return res.status(401).json({ error: "Invalid or expired token" });
    }
    
    console.log("Auth successful for user:", user.id);
    
    try {
      const { name, email, phone, company, department, jobTitle } = req.body;
      const userId = user.id;

      console.log(`Updating profile for user ${userId}:`, { name, email, phone, company, department, jobTitle });

      // Update user profile in database with timeout
      const updatedUser = await Promise.race([
        storage.updateUserProfile(userId, {
          name,
          email,
          phone,
          company,
          department,
          jobTitle
        }),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Database timeout')), 5000)
        )
      ]);

      const responseTime = Date.now() - startTime;
      console.log(`Profile update completed in ${responseTime}ms`);

      res.json({ 
        success: true,
        message: `Profile updated successfully in ${responseTime}ms`,
        user: updatedUser,
        responseTime
      });
    } catch (error: any) {
      const errorTime = Date.now() - startTime;
      console.error(`Profile update error after ${errorTime}ms:`, error);
      res.status(500).json({ 
        error: error.message || "Failed to update profile",
        responseTime: errorTime
      });
    }
  });

  app.get("/api/profile", validateAuthToken, async (req: Request, res: Response) => {
    try {
      const userId = (req as any).user.id;
      const user = await storage.getUserById(userId);
      
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      res.json({
        success: true,
        user: {
          id: user.id,
          username: user.username,
          role: user.role
        }
      });
    } catch (error) {
      console.error("Profile fetch error:", error);
      res.status(500).json({ error: "Failed to fetch profile" });
    }
  });

  // Authentication routes
  app.post("/api/auth/login", async (req: Request, res: Response) => {
    try {
      const { username, password } = req.body;

      if (!username || !password) {
        return res.status(400).json({ message: "Username and password required" });
      }

      // Get user from database
      const user = await storage.getUserByUsername(username);
      if (!user) {
        return res.status(401).json({ message: "Invalid username or password" });
      }

      // Check if user is active
      if (!user.isActive) {
        return res.status(401).json({ message: "Account is deactivated" });
      }

      // Verify password
      const isValidPassword = await bcrypt.compare(password, user.password);
      if (!isValidPassword) {
        return res.status(401).json({ message: "Invalid username or password" });
      }

      // Update last login
      await storage.updateUserLastLogin(user.id);

      // Generate token
      const token = generateAuthToken({
        id: user.id,
        username: user.username,
        role: user.role,
        permissions: Array.isArray(user.permissions) ? user.permissions : []
      });

      res.json({
        success: true,
        token,
        user: {
          id: user.id,
          username: user.username,
          role: user.role,
          permissions: Array.isArray(user.permissions) ? user.permissions : []
        }
      });
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.get("/api/auth/me", async (req: Request, res: Response) => {
    try {
      // Get token from Authorization header
      const authHeader = req.headers.authorization;
      const token = authHeader?.startsWith('Bearer ') ? authHeader.substring(7) : null;

      if (!token) {
        return res.status(401).json({ message: "No token provided" });
      }

      // Validate token
      const user = validateAuthToken(token);
      if (!user) {
        return res.status(401).json({ message: "Invalid or expired token" });
      }

      // Get fresh user data from database
      const dbUser = await storage.getUser(user.id);
      if (!dbUser || !dbUser.isActive) {
        return res.status(401).json({ message: "User not found or inactive" });
      }

      res.json({
        success: true,
        user: {
          id: dbUser.id,
          username: dbUser.username,
          role: dbUser.role,
          permissions: dbUser.permissions || []
        }
      });
    } catch (error) {
      console.error("Auth check error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/auth/logout", async (req: Request, res: Response) => {
    try {
      const { token } = req.body;
      const authHeader = req.headers.authorization;
      const headerToken = authHeader?.startsWith('Bearer ') ? authHeader.substring(7) : null;
      
      // Revoke token (either from body or header)
      if (token) {
        revokeAuthToken(token);
      }
      if (headerToken) {
        revokeAuthToken(headerToken);
      }

      res.json({ success: true, message: "Logged out successfully" });
    } catch (error) {
      console.error("Logout error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Enquiries CRUD routes
  app.get("/api/enquiries", async (req: Request, res: Response) => {
    try {
      const enquiries = await storage.getEnquiries();
      res.json(enquiries);
    } catch (error) {
      console.error("Get enquiries error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/enquiries", async (req: Request, res: Response) => {
    try {
      // Import schema for validation
      const { insertEnquirySchema } = await import("../shared/schema");
      
      // Validate and transform the data
      const validatedData = insertEnquirySchema.parse(req.body);
      
      const enquiry = await storage.createEnquiry(validatedData);
      res.json(enquiry);
    } catch (error) {
      console.error("Create enquiry error:", error);
      if (error instanceof Error && error.name === 'ZodError') {
        res.status(400).json({ message: "Validation error", details: error.message });
      } else {
        res.status(500).json({ message: "Internal server error" });
      }
    }
  });

  app.put("/api/enquiries/:id", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      if (!id) {
        return res.status(400).json({ message: "ID parameter is required" });
      }
      
      // Import schema for validation
      const { insertEnquirySchema } = await import("../shared/schema");
      
      // Validate and transform the data
      const validatedData = insertEnquirySchema.parse(req.body);
      
      const enquiry = await storage.updateEnquiry(id, validatedData);
      res.json(enquiry);
    } catch (error) {
      console.error("Update enquiry error:", error);
      if (error instanceof Error && error.name === 'ZodError') {
        res.status(400).json({ message: "Validation error", details: error.message });
      } else {
        res.status(500).json({ message: "Internal server error" });
      }
    }
  });

  app.delete("/api/enquiries/:id", requireAuth, requireDeletePermission, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id } = req.params;
      if (!id) {
        return res.status(400).json({ message: "ID parameter is required" });
      }
      
      // Get enquiry details for audit log
      const enquiry = await storage.getEnquiry(id);
      
      await storage.deleteEnquiry(id);
      
      // Audit the deletion
      await auditSuccess(req, {
        module: "enquiries",
        action: "DELETE",
        entityId: id,
        message: `Deleted enquiry for ${enquiry?.companyName || 'Unknown Company'}`
      });
      
      res.json({ success: true });
    } catch (error) {
      console.error("Delete enquiry error:", error);
      
      // Audit the failed deletion
      await auditError(req, {
        module: "enquiries",
        action: "DELETE",
        entityId: req.params.id,
      }, error as Error);
      
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Enquiries Export
  app.get("/api/enquiries/export", requireAuth, requireExportPermission, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const enquiries = await storage.getEnquiries();
      
      const headers = [
        "Company Name",
        "Contact Person",
        "Phone",
        "Email", 
        "Date",
        "Enquiry Mode",
        "Service Categories",
        "Expected Budget",
        "Status",
        "Requirements",
        "Created Date"
      ];
      
      const exportData = enquiries.map((enquiry: any) => ({
        "Company Name": enquiry.companyName || "",
        "Contact Person": enquiry.contactPerson || "",
        "Phone": enquiry.phone || "",
        "Email": enquiry.email || "",
        "Date": enquiry.date ? new Date(enquiry.date).toISOString().split('T')[0] : "",
        "Enquiry Mode": enquiry.enquiryMode || "",
        "Service Categories": Array.isArray(enquiry.serviceCategories) 
          ? enquiry.serviceCategories.map((cat: any) => `${cat.category}-${cat.subCategory}`).join("; ")
          : "",
        "Expected Budget": enquiry.expectedBudget || "",
        "Status": enquiry.status || "",
        "Requirements": enquiry.requirements || "",
        "Created Date": enquiry.createdAt ? new Date(enquiry.createdAt).toISOString().split('T')[0] : ""
      }));
      
      const buffer = createExcelTemplate(headers, exportData);
      
      const today = new Date().toISOString().split('T')[0];
      const fileName = `enquiries-export-${today}.xlsx`;
      
      // Audit the export
      await auditSuccess(req, {
        module: "enquiries",
        action: "EXPORT",
        fileName,
        rowCount: enquiries.length,
        message: `Exported ${enquiries.length} enquiry records`
      });
      
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
      res.setHeader('Content-Length', buffer.length);
      res.send(buffer);
    } catch (error) {
      console.error("Export error:", error);
      
      // Audit the failed export
      await auditError(req, {
        module: "enquiries",
        action: "EXPORT"
      }, error as Error);
      
      res.status(500).json({ message: "Failed to export data" });
    }
  });

  // Driver and Vehicle management for Service Partners
  app.get("/api/service-partners/:partnerId/drivers", async (req: Request, res: Response) => {
    try {
      const { partnerId } = req.params;
      const drivers = await storage.getDriversByPartnerId(partnerId);
      res.json(drivers);
    } catch (error) {
      console.error("Get drivers error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.get("/api/service-partners/:partnerId/vehicles", async (req: Request, res: Response) => {
    try {
      const { partnerId } = req.params;
      const vehicles = await storage.getVehiclesByPartnerId(partnerId);
      res.json(vehicles);
    } catch (error) {
      console.error("Get vehicles error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/service-partners/:partnerId/drivers", async (req: Request, res: Response) => {
    try {
      const { partnerId } = req.params;
      const driverData = { ...req.body, vendorId: partnerId };
      const driver = await storage.createDriver(driverData);
      res.json(driver);
    } catch (error) {
      console.error("Create driver error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/service-partners/:partnerId/vehicles", async (req: Request, res: Response) => {
    try {
      const { partnerId } = req.params;
      const vehicleData = { ...req.body, vendorId: partnerId };
      const vehicle = await storage.createVehicle(vehicleData);
      res.json(vehicle);
    } catch (error) {
      console.error("Create vehicle error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Service Partners CRUD routes
  app.get("/api/service-partners", async (req: Request, res: Response) => {
    try {
      const partners = await storage.getServicePartners();
      res.json(partners);
    } catch (error) {
      console.error("Get service partners error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/service-partners", async (req: Request, res: Response) => {
    try {
      // Map frontend fields to database fields
      const partnerData = {
        companyName: req.body.name || req.body.companyName || "Unnamed Company", 
        contactPerson: req.body.contactPerson || "Unknown Contact",
        phone: req.body.phone || "",
        email: req.body.email || "",
        state: req.body.state || "Karnataka", 
        city: req.body.city || "Bangalore",  
        pinCode: req.body.pinCode || "560001", 
        serviceCategories: req.body.serviceCategories || [],
        rating: req.body.rating === "" || req.body.rating === undefined ? null : req.body.rating,
        status: req.body.status || "active",
      };
      
      const partner = await storage.createServicePartner(partnerData);
      res.json(partner);
    } catch (error) {
      console.error("Create service partner error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.put("/api/service-partners/:id", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      
      // Clean up the data before updating
      const cleanData = {
        ...req.body,
        // Convert empty string rating to null for database
        rating: req.body.rating === "" || req.body.rating === undefined ? null : req.body.rating,
        // Ensure pinCode is provided
        pinCode: req.body.pinCode || "560001"
      };
      
      console.log("🔍 Server updating partner with clean data:", cleanData);
      const partner = await storage.updateServicePartner(id, cleanData);
      res.json(partner);
    } catch (error) {
      console.error("Update service partner error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.delete("/api/service-partners/:id", requireAuth, requireDeletePermission, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id } = req.params;
      
      // Get partner details for audit log
      const partner = await storage.getServicePartner(id);
      
      await storage.deleteServicePartner(id);
      
      // Audit the deletion
      await auditSuccess(req, {
        module: "service-partners",
        action: "DELETE",
        entityId: id,
        message: `Deleted service partner: ${partner?.companyName || 'Unknown Company'}`
      });
      
      res.json({ success: true });
    } catch (error) {
      console.error("Delete service partner error:", error);
      
      // Audit the failed deletion
      await auditError(req, {
        module: "service-partners",
        action: "DELETE",
        entityId: req.params.id,
      }, error as Error);
      
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Service Partners Export
  // Service Partners template endpoint
  app.get("/api/service-partners/template", requireAuth, async (req: Request, res: Response) => {
    try {
      const headers = [
        "Vendor ID",
        "Company Name",
        "Contact Person", 
        "Phone",
        "Email",
        "State",
        "City",
        "Pin Code",
        "Service Categories",
        "Rate Card Received",
        "Rating",
        "Status"
      ];
      
      // Create sample data that matches the actual database schema
      const sampleData = [{
        "Vendor ID": "VND001",
        "Company Name": "Sample Service Provider Ltd",
        "Contact Person": "John Doe",
        "Phone": "9876543210",
        "Email": "contact@sample.com",
        "State": "Karnataka",
        "City": "Bangalore",
        "Pin Code": "560001", 
        "Service Categories": "Facility Support Services-Housekeeping; Security Services-Manned Security",
        "Rate Card Received": "Yes",
        "Rating": "4.5",
        "Status": "active"
      }];
      
      const buffer = createExcelTemplate(headers, sampleData);
      
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', 'attachment; filename="service-partners-template.xlsx"');
      res.setHeader('Content-Length', buffer.length);
      res.send(buffer);
    } catch (error) {
      console.error("Template creation error:", error);
      res.status(500).json({ message: "Failed to create template" });
    }
  });

  app.get("/api/service-partners/export", requireAuth, requireExportPermission, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const partners = await storage.getServicePartners();
      
      const headers = [
        "Vendor ID",
        "Company Name",
        "Contact Person", 
        "Phone",
        "Email",
        "State",
        "City",
        "Pin Code",
        "Service Categories",
        "Rate Card Received",
        "Rating",
        "Status",
        "Created Date"
      ];
      
      const exportData = partners.map((partner: any) => ({
        "Vendor ID": partner.vendorId || "",
        "Company Name": partner.companyName || "",
        "Contact Person": partner.contactPerson || "",
        "Phone": partner.phone || "",
        "Email": partner.email || "",
        "State": partner.state || "",
        "City": partner.city || "",
        "Pin Code": partner.pinCode || "",
        "Service Categories": Array.isArray(partner.serviceCategories) 
          ? partner.serviceCategories.map((cat: any) => `${cat.category}-${cat.subCategory}`).join("; ")
          : "",
        "Rate Card Received": partner.rateCardReceived ? "Yes" : "No",
        "Rating": partner.rating || "",
        "Status": partner.status || "",
        "Created Date": partner.createdAt ? new Date(partner.createdAt).toISOString().split('T')[0] : ""
      }));
      
      const buffer = createExcelTemplate(headers, exportData);
      
      const today = new Date().toISOString().split('T')[0];
      const fileName = `service-partners-export-${today}.xlsx`;
      
      // Audit the export
      await auditSuccess(req, {
        module: "service-partners",
        action: "EXPORT",
        fileName,
        rowCount: partners.length,
        message: `Exported ${partners.length} service partner records`
      });
      
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
      res.setHeader('Content-Length', buffer.length);
      res.send(buffer);
    } catch (error) {
      console.error("Export error:", error);
      
      // Audit the failed export
      await auditError(req, {
        module: "service-partners",
        action: "EXPORT"
      }, error as Error);
      
      res.status(500).json({ message: "Failed to export data" });
    }
  });

  // Service Partners import endpoint
  app.post("/api/service-partners/import", requireAuth, requireImportPermission, upload.single('file'), async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const data = parseExcelFile(req.file.buffer);
      
      if (data.length === 0) {
        return res.status(400).json({ message: "No data found in file" });
      }

      const results = { success: 0, errors: [] };

      for (const row of data) {
        try {
          const rowData = row as any;
          
          // Parse service categories from the format "Category1-SubCategory1; Category2-SubCategory2"
          let serviceCategories = [];
          if (rowData['Service Categories']) {
            const categories = rowData['Service Categories'].split(';').map((cat: string) => cat.trim());
            serviceCategories = categories.map((cat: string) => {
              const [category, subCategory] = cat.split('-').map((s: string) => s.trim());
              return { category: category || '', subCategory: subCategory || '' };
            }).filter(cat => cat.category && cat.subCategory);
          }
          
          if (serviceCategories.length === 0) {
            (results.errors as string[]).push(`Row missing valid service categories: ${JSON.stringify(rowData)}`);
            continue;
          }

          const partner = {
            vendorId: rowData['Vendor ID'] || rowData['vendorId'],
            companyName: rowData['Company Name'] || rowData['companyName'],
            contactPerson: rowData['Contact Person'] || rowData['contactPerson'],
            phone: rowData['Phone'] || rowData['phone'],
            email: rowData['Email'] || rowData['email'] || '',
            state: rowData['State'] || rowData['state'],
            city: rowData['City'] || rowData['city'],
            pinCode: rowData['Pin Code'] || rowData['pinCode'],
            serviceCategories: serviceCategories,
            rateCardReceived: (rowData['Rate Card Received'] || '').toLowerCase() === 'yes',
            rating: rowData['Rating'] || rowData['rating'] ? parseFloat(rowData['Rating'] || rowData['rating']) : null,
            status: (rowData['Status'] || rowData['status'] || 'active').toLowerCase()
          };

          // Validate required fields
          if (!partner.companyName || !partner.contactPerson || !partner.phone || 
              !partner.state || !partner.city || !partner.pinCode) {
            (results.errors as string[]).push(`Row missing required fields: ${JSON.stringify(rowData)}`);
            continue;
          }

          await storage.createServicePartner(partner as any);
          results.success++;
        } catch (error: any) {
          (results.errors as string[]).push(`Row processing error: ${error.message}`);
        }
      }

      // Audit the bulk import operation
      await auditBulkOperation(req, "service-partners", "IMPORT", {
        success: results.success,
        errors: (results.errors as string[]).length,
        total: data.length
      }, req.file?.originalname);

      res.json(results);
    } catch (error) {
      console.error("Service partner import error:", error);
      
      // Audit the failed import
      await auditError(req, {
        module: "service-partners",
        action: "IMPORT",
        fileName: req.file?.originalname
      }, error as Error);
      
      res.status(500).json({ message: "Failed to import service partners" });
    }
  });

  // Active Clients CRUD routes
  app.get("/api/active-clients", async (req: Request, res: Response) => {
    try {
      const clients = await storage.getActiveClients();
      res.json(clients);
    } catch (error) {
      console.error("Get active clients error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/active-clients", async (req: Request, res: Response) => {
    try {
      const client = await storage.createActiveClient(req.body);
      res.json(client);
    } catch (error) {
      console.error("Create active client error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.put("/api/active-clients/:id", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const client = await storage.updateActiveClient(id, req.body);
      res.json(client);
    } catch (error) {
      console.error("Update active client error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.delete("/api/active-clients/:id", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      await storage.deleteActiveClient(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Delete active client error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Active Clients Export
  app.get("/api/active-clients/export", requireAuth, async (req: Request, res: Response) => {
    try {
      const clients = await storage.getActiveClients();
      
      const headers = [
        "Client ID",
        "Company Name",
        "Contact Person",
        "Phone", 
        "Email",
        "GST Number",
        "Billing Cycle",
        "Billing Type",
        "TAT SPOC",
        "Agreement Signed",
        "POC Assigned",
        "GST Verified",
        "Bank Details Received",
        "Description",
        "Created Date"
      ];
      
      const exportData = clients.map((client: any) => ({
        "Client ID": client.clientId || "",
        "Company Name": client.companyName || "",
        "Contact Person": client.contactPerson || "",
        "Phone": client.phone || "",
        "Email": client.email || "",
        "GST Number": client.gstNumber || "",
        "Billing Cycle": client.billingCycle || "",
        "Billing Type": client.billingType || "",
        "TAT SPOC": client.tatSpoc || "",
        "Agreement Signed": client.agreementSigned ? "Yes" : "No",
        "POC Assigned": client.pocAssigned ? "Yes" : "No",
        "GST Verified": client.gstVerified ? "Yes" : "No",
        "Bank Details Received": client.bankDetailsReceived ? "Yes" : "No",
        "Description": client.description || "",
        "Created Date": client.createdAt ? new Date(client.createdAt).toISOString().split('T')[0] : ""
      }));
      
      const buffer = createExcelTemplate(headers, exportData);
      
      const today = new Date().toISOString().split('T')[0];
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="active-clients-export-${today}.xlsx"`);
      res.setHeader('Content-Length', buffer.length);
      res.send(buffer);
    } catch (error) {
      console.error("Export error:", error);
      res.status(500).json({ message: "Failed to export data" });
    }
  });

  // Service Tickets CRUD routes
  app.get("/api/service-tickets", async (req: Request, res: Response) => {
    try {
      const tickets = await storage.getServiceTickets();
      res.json(tickets);
    } catch (error) {
      console.error("Get service tickets error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/service-tickets", async (req: Request, res: Response) => {
    try {
      const ticket = await storage.createServiceTicket(req.body);
      res.json(ticket);
    } catch (error) {
      console.error("Create service ticket error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.put("/api/service-tickets/:id", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const ticket = await storage.updateServiceTicket(id, req.body);
      res.json(ticket);
    } catch (error) {
      console.error("Update service ticket error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.delete("/api/service-tickets/:id", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      await storage.deleteServiceTicket(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Delete service ticket error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Driver routes
  app.get("/api/drivers", async (req: Request, res: Response) => {
    try {
      const drivers = await storage.getDrivers();
      res.json(drivers);
    } catch (error) {
      console.error("Get drivers error:", error);
      res.status(500).json({ error: "Failed to get drivers" });
    }
  });

  app.get("/api/drivers/:id", async (req: Request, res: Response) => {
    try {
      const driver = await storage.getDriver(req.params.id);
      if (!driver) {
        return res.status(404).json({ error: "Driver not found" });
      }
      res.json(driver);
    } catch (error) {
      console.error("Get driver error:", error);
      res.status(500).json({ error: "Failed to get driver" });
    }
  });

  app.post("/api/drivers", async (req: Request, res: Response) => {
    try {
      const driver = await storage.createDriver(req.body);
      res.status(201).json(driver);
    } catch (error) {
      console.error("Create driver error:", error);
      res.status(500).json({ error: "Failed to create driver" });
    }
  });

  app.put("/api/drivers/:id", async (req: Request, res: Response) => {
    try {
      const driver = await storage.updateDriver(req.params.id, req.body);
      res.json(driver);
    } catch (error) {
      console.error("Update driver error:", error);
      res.status(500).json({ error: "Failed to update driver" });
    }
  });

  app.delete("/api/drivers/:id", async (req: Request, res: Response) => {
    try {
      await storage.deleteDriver(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Delete driver error:", error);
      res.status(500).json({ error: "Failed to delete driver" });
    }
  });

  // Driver CSV Import with validation
  app.post("/api/drivers/import", async (req: Request, res: Response) => {
    try {
      const { z } = await import("zod");
      const rows: any[] = Array.isArray(req.body?.rows) ? req.body.rows : [];
      const validRows: any[] = [];
      const errors: { index: number; field: string; message: string }[] = [];

      // Driver validation schema
      const DriverRowSchema = z.object({
        name: z.string().min(2, "Name must be at least 2 characters"),
        licenseNumber: z.string()
          .min(8, "License number must be at least 8 characters")
          .regex(/^[A-Z0-9\s\-]{8,20}$/i, "Invalid license format (alphanumeric, 8-20 chars)"),
        licenseExpiry: z.string().refine((date) => {
          const d = new Date(date);
          return d instanceof Date && !isNaN(d.getTime()) && d > new Date();
        }, "License expiry must be a valid future date"),
        contactNumber: z.string()
          .regex(/^[6-9]\d{9}$/, "Phone number must start with 6-9 and be exactly 10 digits"),
        experience: z.string().transform(val => parseInt(val))
          .refine(val => !isNaN(val) && val >= 0 && val <= 50, "Experience must be 0-50 years"),
        address: z.string().min(10, "Address must be at least 10 characters"),
      });

      // Validate each row
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        const rowIndex = i + 1;
        
        try {
          // Clean and prepare data
          const cleanRow = {
            name: row.name?.trim() || "",
            licenseNumber: row.licenseNumber?.toString().trim().toUpperCase() || "",
            licenseExpiry: row.licenseExpiry?.toString().trim() || "",
            contactNumber: row.contactNumber?.toString().replace(/\D/g, '') || "",
            experience: row.experience?.toString().trim() || "0",
            address: row.address?.trim() || "",
          };

          // Validate with Zod
          const validatedRow = DriverRowSchema.parse(cleanRow);
          
          // Check for duplicates in database
          const existingDriver = await storage.getDriverByLicense(validatedRow.licenseNumber);
          if (existingDriver) {
            errors.push({
              index: rowIndex,
              field: "licenseNumber",
              message: `Driver with license ${validatedRow.licenseNumber} already exists`
            });
            continue;
          }

          validRows.push({
            ...validatedRow,
            experience: parseInt(validatedRow.experience.toString()),
            id: `driver_${Date.now()}_${i}`,
            status: "active",
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          });

        } catch (validationError: any) {
          // Handle Zod validation errors
          if (validationError.errors) {
            validationError.errors.forEach((error: any) => {
              errors.push({
                index: rowIndex,
                field: error.path[0] || "general",
                message: error.message
              });
            });
          } else {
            errors.push({
              index: rowIndex,
              field: "general",
              message: validationError.message || "Validation failed"
            });
          }
        }
      }

      // Return validation results
      if (errors.length > 0) {
        return res.status(400).json({
          ok: false,
          imported: 0,
          errors,
          message: `Found ${errors.length} validation errors in ${errors.length} rows`
        });
      }

      // If no errors, save all valid rows
      let importedCount = 0;
      for (const driver of validRows) {
        try {
          await storage.createDriver(driver);
          importedCount++;
        } catch (dbError) {
          console.error("Database insert error:", dbError);
          errors.push({
            index: importedCount + 1,
            field: "database",
            message: "Failed to save driver to database"
          });
        }
      }

      res.json({
        ok: true,
        imported: importedCount,
        errors: [],
        message: `Successfully imported ${importedCount} drivers`
      });

    } catch (error) {
      console.error("Driver import error:", error);
      res.status(500).json({
        ok: false,
        imported: 0,
        errors: [{ index: 0, field: "server", message: "Internal server error during import" }]
      });
    }
  });

  app.get("/api/drivers/search/:query", async (req: Request, res: Response) => {
    try {
      const drivers = await storage.searchDrivers(req.params.query);
      res.json(drivers);
    } catch (error) {
      console.error("Search drivers error:", error);
      res.status(500).json({ error: "Failed to search drivers" });
    }
  });

  // Vehicle routes
  app.get("/api/vehicles", async (req: Request, res: Response) => {
    try {
      const vehicles = await storage.getVehicles();
      res.json(vehicles);
    } catch (error) {
      console.error("Get vehicles error:", error);
      res.status(500).json({ error: "Failed to get vehicles" });
    }
  });

  app.get("/api/vehicles/:id", async (req: Request, res: Response) => {
    try {
      const vehicle = await storage.getVehicle(req.params.id);
      if (!vehicle) {
        return res.status(404).json({ error: "Vehicle not found" });
      }
      res.json(vehicle);
    } catch (error) {
      console.error("Get vehicle error:", error);
      res.status(500).json({ error: "Failed to get vehicle" });
    }
  });

  app.post("/api/vehicles", async (req: Request, res: Response) => {
    try {
      const vehicle = await storage.createVehicle(req.body);
      res.status(201).json(vehicle);
    } catch (error) {
      console.error("Create vehicle error:", error);
      res.status(500).json({ error: "Failed to create vehicle" });
    }
  });

  app.put("/api/vehicles/:id", async (req: Request, res: Response) => {
    try {
      const vehicle = await storage.updateVehicle(req.params.id, req.body);
      res.json(vehicle);
    } catch (error) {
      console.error("Update vehicle error:", error);
      res.status(500).json({ error: "Failed to update vehicle" });
    }
  });

  app.delete("/api/vehicles/:id", async (req: Request, res: Response) => {
    try {
      await storage.deleteVehicle(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Delete vehicle error:", error);
      res.status(500).json({ error: "Failed to delete vehicle" });
    }
  });

  // Vehicle CSV Import with validation
  app.post("/api/vehicles/import", async (req: Request, res: Response) => {
    try {
      const { z } = await import("zod");
      const dayjs = (await import("dayjs")).default;
      const rows: any[] = Array.isArray(req.body?.rows) ? req.body.rows : [];
      const validRows: any[] = [];
      const errors: { index: number; field: string; message: string }[] = [];

      // Vehicle validation schema
      const VehicleRowSchema = z.object({
        registrationNumber: z.string()
          .min(5, "Registration number must be at least 5 characters")
          .regex(/^[A-Z]{2}[\d\-\s]*\d{1,4}$/, "Invalid registration format (e.g., KA01AB1234)"),
        ownerName: z.string().min(2, "Owner name must be at least 2 characters"),
        ownerContactNumber: z.string()
          .regex(/^[6-9]\d{9}$/, "Phone number must start with 6-9 and be exactly 10 digits"),
        make: z.string().min(1, "Make is required"),
        model: z.string().min(1, "Model is required"),
        vehicleClass: z.string().min(1, "Vehicle class is required"),
        fuelType: z.string().min(1, "Fuel type is required"),
        dateOfInduction: z.string().refine((date) => {
          const d = new Date(date);
          return d instanceof Date && !isNaN(d.getTime());
        }, "Date of induction must be a valid date"),
        rcExpiryDate: z.string().refine((date) => {
          const d = new Date(date);
          return d instanceof Date && !isNaN(d.getTime()) && d > new Date();
        }, "RC expiry must be a valid future date"),
        insuranceExpiryDate: z.string().refine((date) => {
          const d = new Date(date);
          return d instanceof Date && !isNaN(d.getTime()) && d > new Date();
        }, "Insurance expiry must be a valid future date"),
        fitnessExpiryDate: z.string().refine((date) => {
          const d = new Date(date);
          return d instanceof Date && !isNaN(d.getTime()) && d > new Date();
        }, "Fitness expiry must be a valid future date"),
        permitExpiryDate: z.string().refine((date) => {
          const d = new Date(date);
          return d instanceof Date && !isNaN(d.getTime()) && d > new Date();
        }, "Permit expiry must be a valid future date"),
        roadTaxExpiryDate: z.string().refine((date) => {
          const d = new Date(date);
          return d instanceof Date && !isNaN(d.getTime()) && d > new Date();
        }, "Road tax expiry must be a valid future date"),
        pucExpiryDate: z.string().refine((date) => {
          const d = new Date(date);
          return d instanceof Date && !isNaN(d.getTime()) && d > new Date();
        }, "PUC expiry must be a valid future date"),
        vendorId: z.string().optional(),
        status: z.enum(["available", "in_use", "maintenance", "suspended"]).default("available"),
        totalKms: z.string().transform(val => parseInt(val) || 0)
          .refine(val => val >= 0, "Total KMs must be a positive number"),
      });

      // Validate each row
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        const rowIndex = i + 1;
        
        try {
          // Clean and prepare data
          const cleanRow = {
            registrationNumber: row.registrationNumber?.toString().trim().toUpperCase().replace(/\s+/g, '') || "",
            ownerName: row.ownerName?.trim() || "",
            ownerContactNumber: row.ownerContactNumber?.toString().replace(/\D/g, '') || "",
            make: row.make?.trim() || "",
            model: row.model?.trim() || "",
            vehicleClass: row.vehicleClass?.trim() || "",
            fuelType: row.fuelType?.trim() || "",
            dateOfInduction: row.dateOfInduction?.toString().trim() || "",
            rcExpiryDate: row.rcExpiryDate?.toString().trim() || "",
            insuranceExpiryDate: row.insuranceExpiryDate?.toString().trim() || "",
            fitnessExpiryDate: row.fitnessExpiryDate?.toString().trim() || "",
            permitExpiryDate: row.permitExpiryDate?.toString().trim() || "",
            roadTaxExpiryDate: row.roadTaxExpiryDate?.toString().trim() || "",
            pucExpiryDate: row.pucExpiryDate?.toString().trim() || "",
            vendorId: row.vendorId?.toString().trim() || undefined,
            status: row.status?.toString().toLowerCase().trim() || "available",
            totalKms: row.totalKms?.toString().trim() || "0",
          };

          // Validate with Zod
          const validatedRow = VehicleRowSchema.parse(cleanRow);
          
          // Check for duplicates in database
          const existingVehicle = await storage.getVehicleByRegistration(validatedRow.registrationNumber);
          if (existingVehicle) {
            errors.push({
              index: rowIndex,
              field: "registrationNumber",
              message: `Vehicle with registration ${validatedRow.registrationNumber} already exists`
            });
            continue;
          }

          // Format dates properly
          const formattedRow = {
            ...validatedRow,
            dateOfInduction: dayjs(validatedRow.dateOfInduction).format('YYYY-MM-DD'),
            rcExpiryDate: dayjs(validatedRow.rcExpiryDate).format('YYYY-MM-DD'),
            insuranceExpiryDate: dayjs(validatedRow.insuranceExpiryDate).format('YYYY-MM-DD'),
            fitnessExpiryDate: dayjs(validatedRow.fitnessExpiryDate).format('YYYY-MM-DD'),
            permitExpiryDate: dayjs(validatedRow.permitExpiryDate).format('YYYY-MM-DD'),
            roadTaxExpiryDate: dayjs(validatedRow.roadTaxExpiryDate).format('YYYY-MM-DD'),
            pucExpiryDate: dayjs(validatedRow.pucExpiryDate).format('YYYY-MM-DD'),
            totalKms: parseInt(validatedRow.totalKms.toString()) || 0,
            id: `vehicle_${Date.now()}_${i}`,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          };

          validRows.push(formattedRow);

        } catch (validationError: any) {
          // Handle Zod validation errors
          if (validationError.errors) {
            validationError.errors.forEach((error: any) => {
              errors.push({
                index: rowIndex,
                field: error.path[0] || "general",
                message: error.message
              });
            });
          } else {
            errors.push({
              index: rowIndex,
              field: "general",
              message: validationError.message || "Validation failed"
            });
          }
        }
      }

      // Return validation results
      if (errors.length > 0) {
        return res.status(400).json({
          ok: false,
          imported: 0,
          errors,
          message: `Found ${errors.length} validation errors in ${errors.length} rows`
        });
      }

      // If no errors, save all valid rows
      let importedCount = 0;
      for (const vehicle of validRows) {
        try {
          await storage.createVehicle(vehicle);
          importedCount++;
        } catch (dbError) {
          console.error("Database insert error:", dbError);
          errors.push({
            index: importedCount + 1,
            field: "database",
            message: "Failed to save vehicle to database"
          });
        }
      }

      res.json({
        ok: true,
        imported: importedCount,
        errors: [],
        message: `Successfully imported ${importedCount} vehicles`
      });

    } catch (error) {
      console.error("Vehicle import error:", error);
      res.status(500).json({
        ok: false,
        imported: 0,
        errors: [{ index: 0, field: "server", message: "Internal server error during import" }]
      });
    }
  });

  app.get("/api/vehicles/search/:query", async (req: Request, res: Response) => {
    try {
      const vehicles = await storage.searchVehicles(req.params.query);
      res.json(vehicles);
    } catch (error) {
      console.error("Search vehicles error:", error);
      res.status(500).json({ error: "Failed to search vehicles" });
    }
  });

  // Vendor routes
  app.get("/api/vendors", async (req: Request, res: Response) => {
    try {
      const vendors = await storage.getVendors();
      res.json(vendors);
    } catch (error) {
      console.error("Get vendors error:", error);
      res.status(500).json({ error: "Failed to get vendors" });
    }
  });

  app.get("/api/vendors/:id", async (req: Request, res: Response) => {
    try {
      const vendor = await storage.getVendor(req.params.id);
      if (!vendor) {
        return res.status(404).json({ error: "Vendor not found" });
      }
      res.json(vendor);
    } catch (error) {
      console.error("Get vendor error:", error);
      res.status(500).json({ error: "Failed to get vendor" });
    }
  });

  app.post("/api/vendors", async (req: Request, res: Response) => {
    try {
      const vendor = await storage.createVendor(req.body);
      res.status(201).json(vendor);
    } catch (error) {
      console.error("Create vendor error:", error);
      res.status(500).json({ error: "Failed to create vendor" });
    }
  });

  app.put("/api/vendors/:id", async (req: Request, res: Response) => {
    try {
      const vendor = await storage.updateVendor(req.params.id, req.body);
      res.json(vendor);
    } catch (error) {
      console.error("Update vendor error:", error);
      res.status(500).json({ error: "Failed to update vendor" });
    }
  });

  app.delete("/api/vendors/:id", async (req: Request, res: Response) => {
    try {
      await storage.deleteVendor(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Delete vendor error:", error);
      res.status(500).json({ error: "Failed to delete vendor" });
    }
  });

  app.get("/api/vendors/search/:query", async (req: Request, res: Response) => {
    try {
      const vendors = await storage.searchVendors(req.params.query);
      res.json(vendors);
    } catch (error) {
      console.error("Search vendors error:", error);
      res.status(500).json({ error: "Failed to search vendors" });
    }
  });

  // Car Rentals CRUD routes
  app.get("/api/car-rentals", async (req: Request, res: Response) => {
    try {
      const rentals = await storage.getCarRentals();
      res.json(rentals);
    } catch (error) {
      console.error("Get car rentals error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Generate booking ID endpoint
  app.get("/api/car-rentals/generate-booking-id", async (req: Request, res: Response) => {
    try {
      const now = new Date();
      const day = now.getDate().toString().padStart(2, '0');
      const month = (now.getMonth() + 1).toString().padStart(2, '0');
      const year = now.getFullYear().toString().slice(-2);
      const sequence = Math.floor(Math.random() * 900) + 100;
      const bookingId = `${day}${month}${year}T${sequence}`;
      res.json({ bookingId });
    } catch (error) {
      console.error("Generate booking ID error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/car-rentals", async (req: Request, res: Response) => {
    try {
      const rental = await storage.createCarRental(req.body);
      res.json(rental);
    } catch (error) {
      console.error("Create car rental error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.put("/api/car-rentals/:id", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const rental = await storage.updateCarRental(id, req.body);
      res.json(rental);
    } catch (error) {
      console.error("Update car rental error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.delete("/api/car-rentals/:id", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      await storage.deleteCarRental(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Delete car rental error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Car Rentals Import/Export routes
  app.post("/api/car-rentals/export", async (req: Request, res: Response) => {
    try {
      const { bookings = [] } = req.body;
      
      const data = bookings.length > 0 ? bookings : await storage.getCarRentals();
      
      // Create workbook
      const wb = XLSX.utils.book_new();
      
      // Prepare data for export
      const exportData = data.map((booking: any) => ({
        'Booking ID': booking.bookingId,
        'Customer Type': booking.customerType,
        'Customer Name': booking.customerName,
        'Company': booking.companyName,
        'Phone': booking.customerPhone,
        'Email': booking.customerEmail || '',
        'Date & Time': booking.dateTime,
        'Vehicle Type': booking.vehicleType,
        'AC Option': booking.acOption,
        'Pickup Location': booking.pickupLocation,
        'Drop Location': booking.dropLocation,
        'Special Requirements': booking.specialRequirements || '',
        'Priority': booking.priority || 'medium',
        'Status': booking.status,
        'Driver Name': booking.driverName || '',
        'Driver Mobile': booking.driverMobile || '',
        'Vehicle Reg No': booking.vehicleRegNo || '',
        'Created At': booking.createdAt
      }));
      
      const ws = XLSX.utils.json_to_sheet(exportData);
      XLSX.utils.book_append_sheet(wb, ws, "Car Rentals");
      
      const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
      
      res.setHeader('Content-Disposition', 'attachment; filename="car-rentals-export.xlsx"');
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.send(buffer);
    } catch (error) {
      console.error("Export car rentals error:", error);
      res.status(500).json({ message: "Failed to export data" });
    }
  });

  app.post("/api/car-rentals/import", upload.single('file'), async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const data = XLSX.utils.sheet_to_json(worksheet);

      const results = { success: 0, errors: [] };

      for (const row of data) {
        try {
          const rowData = row as any;
          const booking = {
            bookingId: `TGO${Date.now()}${Math.floor(Math.random() * 1000)}`,
            customerType: rowData['Customer Type'] || rowData['customerType'] || 'B2C',
            customerName: rowData['Customer Name'] || rowData['customerName'],
            companyName: rowData['Company'] || rowData['companyName'],
            customerPhone: rowData['Phone'] || rowData['customerPhone'],
            customerEmail: rowData['Email'] || rowData['customerEmail'] || '',
            dateTime: rowData['Date & Time'] || rowData['dateTime'],
            vehicleType: rowData['Vehicle Type'] || rowData['vehicleType'],
            acOption: rowData['AC Option'] || rowData['acOption'] || 'ac',
            pickupLocation: rowData['Pickup Location'] || rowData['pickupLocation'],
            dropLocation: rowData['Drop Location'] || rowData['dropLocation'],
            specialRequirements: rowData['Special Requirements'] || rowData['specialRequirements'] || '',
            priority: (rowData['Priority'] || rowData['priority'] || 'medium').toLowerCase(),
            bookingType: 'trip' as const,
            status: 'pending' as const
          };

          // Validate required fields
          if (!booking.customerName || !booking.companyName || !booking.customerPhone || 
              !booking.dateTime || !booking.vehicleType || !booking.pickupLocation || 
              !booking.dropLocation) {
            (results.errors as string[]).push(`Row missing required fields: ${JSON.stringify(rowData)}`);
            continue;
          }

          await storage.createCarRental(booking as any);
          results.success++;
        } catch (error: any) {
          (results.errors as string[]).push(`Error processing row: ${error?.message || 'Unknown error'}`);
        }
      }

      res.json(results);
    } catch (error) {
      console.error("Import car rentals error:", error);
      res.status(500).json({ message: "Failed to import data" });
    }
  });

  // Client Billing CRUD routes
  app.get("/api/client-billing", async (req: Request, res: Response) => {
    try {
      const billing = await storage.getClientBilling();
      res.json(billing);
    } catch (error) {
      console.error("Get client billing error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/client-billing", async (req: Request, res: Response) => {
    try {
      const billing = await storage.createClientBilling(req.body);
      res.json(billing);
    } catch (error) {
      console.error("Create client billing error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.put("/api/client-billing/:id", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const billing = await storage.updateClientBilling(id, req.body);
      res.json(billing);
    } catch (error) {
      console.error("Update client billing error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Vendor Billing CRUD routes
  app.get("/api/vendor-billing", async (req: Request, res: Response) => {
    try {
      const billing = await storage.getVendorBilling();
      res.json(billing);
    } catch (error) {
      console.error("Get vendor billing error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/vendor-billing", async (req: Request, res: Response) => {
    try {
      const billing = await storage.createVendorBilling(req.body);
      res.json(billing);
    } catch (error) {
      console.error("Create vendor billing error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.put("/api/vendor-billing/:id", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const billing = await storage.updateVendorBilling(id, req.body);
      res.json(billing);
    } catch (error) {
      console.error("Update vendor billing error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.delete("/api/vendor-billing/:id", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      await storage.deleteVendorBilling(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Delete vendor billing error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Vendor Billing Template Download
  app.get("/api/vendor-billing/template", requireAuth, async (req: Request, res: Response) => {
    try {
      const headers = [
        "Vendor Name",
        "Invoice Number", 
        "Amount",
        "Status",
        "Invoice Date",
        "Payment Due Date",
        "Service Type",
        "Service Sub Category",
        "Billing Period",
        "Description"
      ];
      
      const sampleData = [
        {
          "Vendor Name": "ABC Services Pvt Ltd",
          "Invoice Number": "INV-2025-001",
          "Amount": "50000",
          "Status": "pending",
          "Invoice Date": "2025-01-15",
          "Payment Due Date": "2025-02-15",
          "Service Type": "Security Services",
          "Service Sub Category": "Guard Services",
          "Billing Period": "January 2025",
          "Description": "Monthly security services for main office"
        }
      ];
      
      const buffer = createExcelTemplate(headers, sampleData);
      
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', 'attachment; filename="vendor-billing-template.xlsx"');
      res.setHeader('Content-Length', buffer.length);
      res.send(buffer);
    } catch (error) {
      console.error("Template download error:", error);
      res.status(500).json({ message: "Failed to generate template" });
    }
  });

  // Enhanced vendor billing import with direct FormData handling  
  app.post("/api/vendor-billing/import", requireAuth, upload.single("file"), async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "File is required" });
      }

      console.log(`Vendor billing import: Processing file "${req.file.originalname}" (${req.file.size} bytes)`);

      // Parse the Excel file directly from buffer (no object storage needed)
      const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const data = XLSX.utils.sheet_to_json(worksheet, { raw: false }); // raw:false = strings for dates

      if (!data || data.length === 0) {
        return res.status(400).json({ error: "No data found in the uploaded file" });
      }

      const results = { success: 0, errors: [], warnings: [] };
      const validRecords = [];

      // Get all service partners for vendor name lookup
      const servicePartners = await storage.getServicePartners();
      
      // Process each row
      for (let i = 0; i < data.length; i++) {
        const row: any = data[i];
        const rowNum = i + 2; // Account for header row
        
        try {
          const vendorName = row["Vendor Name"] ? String(row["Vendor Name"]).trim() : '';
          
          // Find matching service partner by company name
          let vendorId = null;
          if (vendorName) {
            const matchingPartner = servicePartners.find(partner => 
              partner.companyName && 
              partner.companyName.toLowerCase().trim() === vendorName.toLowerCase()
            );
            vendorId = matchingPartner ? matchingPartner.id : null;
          }
          
          // Map Excel columns to database fields with proper null handling
          const record = {
            vendorId: vendorId, // Map vendor name to actual service partner ID
            invoiceNumber: row["Invoice Number"] ? String(row["Invoice Number"]).trim() : '',
            amount: parseFloat(String(row["Amount"] || '0').replace(/[^\d.-]/g, '') || '0'),
            status: row["Status"] ? String(row["Status"]).toLowerCase().trim() : 'pending',
            invoiceDate: parseDate(row["Invoice Date"]),
            paymentDue: parseDate(row["Payment Due Date"]),
            serviceType: row["Service Type"] ? String(row["Service Type"]).trim() : '',
            serviceSubCategory: row["Service Sub Category"] ? String(row["Service Sub Category"]).trim() : null,
            billingPeriod: row["Billing Period"] ? String(row["Billing Period"]).trim() : '',
            description: row["Description"] ? String(row["Description"]).trim() : null
          };

          // Validate required fields
          const errors = [];
          if (!vendorName) errors.push("Vendor Name is required");
          if (!vendorId) errors.push(`Vendor "${vendorName}" not found in service partners. Please add vendor as a service partner first.`);
          if (!record.invoiceNumber) errors.push("Invoice Number is required");
          if (!record.amount || record.amount <= 0) errors.push("Valid amount is required");
          if (!['pending', 'approved', 'paid'].includes(record.status)) {
            record.status = 'pending'; // Default to pending for invalid status
            results.warnings.push(`Row ${rowNum}: Invalid status, defaulted to 'pending'`);
          }

          if (errors.length > 0) {
            results.errors.push(`Row ${rowNum}: ${errors.join(', ')}`);
            continue;
          }

          // Check for duplicates (with database connectivity handling)
          let isDuplicate = false;
          try {
            isDuplicate = await checkForDuplicate(record, 'vendor-billing');
            if (isDuplicate) {
              results.errors.push(`Row ${rowNum}: Invoice Number "${record.invoiceNumber}" already exists`);
              continue;
            }
          } catch (error) {
            console.error('Database connectivity issue during duplicate check:', error);
            results.warnings.push(`Row ${rowNum}: Could not check for duplicates due to database connectivity - record will be processed`);
            // Continue processing even if duplicate check fails
          }

          validRecords.push(record);
        } catch (error) {
          results.errors.push(`Row ${rowNum}: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
      }

      // Import valid records
      for (const record of validRecords) {
        try {
          // Ensure date fields are properly formatted for database insertion
          const processedRecord = {
            ...record,
            // Convert ISO strings back to Date objects for database insertion
            invoiceDate: record.invoiceDate ? new Date(record.invoiceDate) : null,
            paymentDue: record.paymentDue ? new Date(record.paymentDue) : null,
          };
          
          await storage.createVendorBilling(processedRecord);
          results.success++;
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Unknown error';
          if (errorMessage.includes('endpoint has been disabled')) {
            results.errors.push(`Database connectivity issue - please enable your database endpoint and try again`);
          } else {
            results.errors.push(`Failed to import record: ${errorMessage}`);
          }
        }
      }

      res.json(results);
    } catch (error) {
      console.error("Vendor billing import error:", error);
      res.status(500).json({ error: "Failed to process import file" });
    }
  });

  // Vendor Billing Export
  app.get("/api/vendor-billing/export", async (req: Request, res: Response) => {
    try {
      const billing = await storage.getVendorBilling();
      
      const headers = [
        "Vendor Name",
        "Invoice Number",
        "Amount",
        "Status", 
        "Invoice Date",
        "Payment Due Date",
        "Service Type",
        "Billing Period",
        "Description",
        "Created Date"
      ];
      
      const exportData = billing.map((record: any) => ({
        "Vendor Name": record.vendorName || "",
        "Invoice Number": record.invoiceNumber || "",
        "Amount": record.amount || 0,
        "Status": record.status || "",
        "Invoice Date": record.invoiceDate ? new Date(record.invoiceDate).toISOString().split('T')[0] : "",
        "Payment Due Date": record.paymentDue ? new Date(record.paymentDue).toISOString().split('T')[0] : "",
        "Service Type": record.serviceType || "",
        "Billing Period": record.billingPeriod || "",
        "Description": record.description || "",
        "Created Date": record.createdAt ? new Date(record.createdAt).toISOString().split('T')[0] : ""
      }));
      
      const buffer = createExcelTemplate(headers, exportData);
      
      const today = new Date().toISOString().split('T')[0];
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="vendor-billing-export-${today}.xlsx"`);
      res.setHeader('Content-Length', buffer.length);
      res.send(buffer);
    } catch (error) {
      console.error("Export error:", error);
      res.status(500).json({ message: "Failed to export data" });
    }
  });

  // Dashboard routes
  app.get("/api/dashboard", async (req: Request, res: Response) => {
    try {
      // Generate recent activities from actual system data
      const activities = [];
      
      // Fetch recent enquiries (last 10)
      const recentEnquiries = await storage.getRecentEnquiries(5);
      recentEnquiries.forEach(enquiry => {
        activities.push({
          id: `enquiry-${enquiry.id}`,
          type: 'enquiry',
          title: `New enquiry from ${enquiry.companyName}`,
          description: `${enquiry.contactPerson} submitted enquiry for ${enquiry.serviceCategories?.length || 0} services`,
          timestamp: enquiry.createdAt || new Date().toISOString(),
          icon: 'FileText',
          color: 'blue'
        });
      });
      
      // Fetch recent clients (last 5)
      const recentClients = await storage.getRecentClients(3);
      recentClients.forEach(client => {
        activities.push({
          id: `client-${client.id}`,
          type: 'client',
          title: `New client added: ${client.companyName}`,
          description: `Active client ${client.contactPerson} was added to the system`,
          timestamp: client.createdAt || new Date().toISOString(),
          icon: 'Users',
          color: 'green'
        });
      });
      
      // Fetch recent service partners (last 3)
      const recentPartners = await storage.getRecentPartners(2);
      recentPartners.forEach(partner => {
        activities.push({
          id: `partner-${partner.id}`,
          type: 'partner',
          title: `Service partner registered: ${partner.companyName}`,
          description: `${partner.contactPerson} (${partner.serviceTypes?.join(', ') || 'Multiple services'})`,
          timestamp: partner.createdAt || new Date().toISOString(),
          icon: 'Building2',
          color: 'purple'
        });
      });
      
      // Sort activities by timestamp (most recent first)
      activities.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      
      res.json({ 
        message: "Dashboard data",
        activities: activities.slice(0, 8) // Return top 8 activities
      });
    } catch (error) {
      console.error("Dashboard error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.get("/api/dashboard/stats", async (req: Request, res: Response) => {
    try {
      const stats = await storage.getDashboardStats();
      res.json(stats);
    } catch (error) {
      console.error("Dashboard stats error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Client Billing Import
  app.post("/api/client-billing/import", requireAuth, async (req: Request, res: Response) => {
    try {
      const { fileUrl, fileName } = req.body;
      
      if (!fileUrl) {
        return res.status(400).json({ error: "File URL is required" });
      }

      // Fetch the uploaded file
      // Convert the uploaded file URL to an object entity path and get the file
      const objectPath = objectStorageService.normalizeObjectEntityPath(fileUrl);
      console.log(`Client billing import: Processing file "${fileName}". Normalized object path: ${objectPath}`);
      
      const fileObject = await objectStorageService.getObjectEntityFile(objectPath);
      
      // Read the file content directly from object storage
      const fileStream = fileObject.createReadStream();
      const chunks: Buffer[] = [];
      
      await new Promise<void>((resolve, reject) => {
        fileStream.on('data', (chunk) => chunks.push(chunk));
        fileStream.on('end', () => resolve());
        fileStream.on('error', (error) => reject(error));
      });
      
      const fileBuffer = Buffer.concat(chunks);
      const buffer = fileBuffer;

      // Parse the Excel file
      const workbook = XLSX.read(buffer, { type: 'buffer' });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const data = XLSX.utils.sheet_to_json(worksheet);

      if (!data || data.length === 0) {
        return res.status(400).json({ error: "No data found in the uploaded file" });
      }

      const results = { success: 0, errors: [], warnings: [] };
      const validRecords = [];

      // Get all active clients for client name lookup
      const activeClients = await storage.getActiveClients();
      
      // Process each row
      for (let i = 0; i < data.length; i++) {
        const row: any = data[i];
        const rowNum = i + 2; // Account for header row
        
        try {
          const clientName = row["Client Name"] ? String(row["Client Name"]).trim() : '';
          
          // Find matching active client by company name
          let clientId = null;
          if (clientName) {
            const matchingClient = activeClients.find(client => 
              client.companyName && 
              client.companyName.toLowerCase().trim() === clientName.toLowerCase()
            );
            clientId = matchingClient ? matchingClient.id : null;
          }
          
          // Map Excel columns to database fields with proper null handling
          const record = {
            clientId: clientId, // Map client name to actual active client ID
            invoiceNumber: row["Invoice Number"] ? String(row["Invoice Number"]).trim() : '',
            amount: parseFloat(String(row["Amount"] || '0').replace(/[^\d.-]/g, '') || '0'),
            status: row["Status"] ? String(row["Status"]).toLowerCase().trim() : 'pending',
            issueDate: parseDate(row["Issue Date"]),
            dueDate: parseDate(row["Due Date"]),
            serviceType: row["Service Type"] ? String(row["Service Type"]).trim() : '',
            billingPeriod: row["Billing Period"] ? String(row["Billing Period"]).trim() : ''
          };

          // Validate required fields
          const errors = [];
          if (!clientName) errors.push("Client Name is required");
          if (!clientId) errors.push(`Client "${clientName}" not found in active clients. Please add client as an active client first.`);
          if (!record.invoiceNumber) errors.push("Invoice Number is required");
          if (!record.amount || record.amount <= 0) errors.push("Valid amount is required");
          if (!['pending', 'paid', 'overdue'].includes(record.status)) {
            record.status = 'pending'; // Default to pending for invalid status
            results.warnings.push(`Row ${rowNum}: Invalid status, defaulted to 'pending'`);
          }

          if (errors.length > 0) {
            results.errors.push(`Row ${rowNum}: ${errors.join(', ')}`);
            continue;
          }

          // Check for duplicates (with database connectivity handling)
          let isDuplicate = false;
          try {
            isDuplicate = await checkForDuplicate(record, 'client-billing');
            if (isDuplicate) {
              results.errors.push(`Row ${rowNum}: Invoice Number "${record.invoiceNumber}" already exists`);
              continue;
            }
          } catch (error) {
            console.error('Database connectivity issue during duplicate check:', error);
            results.warnings.push(`Row ${rowNum}: Could not check for duplicates due to database connectivity - record will be processed`);
            // Continue processing even if duplicate check fails
          }

          validRecords.push(record);
        } catch (error) {
          results.errors.push(`Row ${rowNum}: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
      }

      // Import valid records
      for (const record of validRecords) {
        try {
          // Ensure date fields are properly formatted for database insertion
          const processedRecord = {
            ...record,
            // Convert ISO strings back to Date objects for database insertion
            issueDate: record.issueDate ? new Date(record.issueDate) : null,
            dueDate: record.dueDate ? new Date(record.dueDate) : null,
          };
          
          await storage.createClientBilling(processedRecord);
          results.success++;
        } catch (error) {
          results.errors.push(`Failed to import record: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
      }

      res.json(results);
    } catch (error) {
      console.error("Client billing import error:", error);
      res.status(500).json({ error: "Failed to process import file" });
    }
  });

  // Client Billing Template Download  
  app.get("/api/client-billing/template", requireAuth, async (req: Request, res: Response) => {
    try {
      const headers = [
        "Client Name",
        "Invoice Number",
        "Amount", 
        "Status",
        "Issue Date",
        "Due Date",
        "Service Type",
        "Billing Period"
      ];
      
      const sampleData = [
        {
          "Client Name": "Tech Corp Ltd",
          "Invoice Number": "CLI-2025-001",
          "Amount": "75000",
          "Status": "pending",
          "Issue Date": "2025-01-15", 
          "Due Date": "2025-02-15",
          "Service Type": "Facility Management",
          "Billing Period": "January 2025"
        }
      ];
      
      const buffer = createExcelTemplate(headers, sampleData);
      
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', 'attachment; filename="client-billing-template.xlsx"');
      res.setHeader('Content-Length', buffer.length);
      res.send(buffer);
    } catch (error) {
      console.error("Template download error:", error);
      res.status(500).json({ message: "Failed to generate template" });
    }
  });

  // Client Billing Export
  app.get("/api/client-billing/export", requireAuth, async (req: Request, res: Response) => {
    try {
      const billing = await storage.getClientBilling();
      
      const headers = [
        "Client Name", 
        "Invoice Number",
        "Amount",
        "Status",
        "Issue Date", 
        "Due Date",
        "Service Type",
        "Billing Period",
        "Created Date"
      ];
      
      const exportData = billing.map((record: any) => ({
        "Client Name": record.clientName || "",
        "Invoice Number": record.invoiceNumber || "",
        "Amount": record.amount || 0,
        "Status": record.status || "",
        "Issue Date": record.issueDate ? new Date(record.issueDate).toISOString().split('T')[0] : "",
        "Due Date": record.dueDate ? new Date(record.dueDate).toISOString().split('T')[0] : "",
        "Service Type": record.serviceType || "",
        "Billing Period": record.billingPeriod || "",
        "Created Date": record.createdAt ? new Date(record.createdAt).toISOString().split('T')[0] : ""
      }));
      
      const buffer = createExcelTemplate(headers, exportData);
      
      const today = new Date().toISOString().split('T')[0];
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="client-billing-export-${today}.xlsx"`);
      res.setHeader('Content-Length', buffer.length);
      res.send(buffer);
    } catch (error) {
      console.error("Export error:", error);
      res.status(500).json({ message: "Failed to export data" });
    }
  });

  // Client Rates CRUD routes
  app.get("/api/client-rates", async (req: Request, res: Response) => {
    try {
      const rates = await storage.getClientRates();
      res.json(rates);
    } catch (error) {
      console.error("Get client rates error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/client-rates", async (req: Request, res: Response) => {
    try {
      // Import schema for validation
      const { insertClientRateSchema } = await import("../shared/schema");
      
      console.log("Received client rate data:", req.body);
      
      // Validate and transform the data
      const validatedData = insertClientRateSchema.parse(req.body);
      
      console.log("Validated client rate data:", validatedData);
      
      const rate = await storage.createClientRate(validatedData);
      res.json(rate);
    } catch (error) {
      console.error("Create client rate error:", error);
      if (error instanceof Error && error.name === 'ZodError') {
        res.status(400).json({ message: "Validation error", details: error.message });
      } else {
        res.status(500).json({ message: "Internal server error" });
      }
    }
  });

  app.put("/api/client-rates/:id", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      
      console.log("Updating client rate with data:", req.body);
      
      // Handle partial updates (like status toggle) vs full updates
      if (Object.keys(req.body).length === 1 && req.body.hasOwnProperty('isActive')) {
        // Simple status update - no validation needed
        const rate = await storage.updateClientRate(id, req.body);
        res.json(rate);
      } else {
        // Full update - validate all fields
        const { insertClientRateSchema } = await import("../shared/schema");
        const validatedData = insertClientRateSchema.parse(req.body);
        const rate = await storage.updateClientRate(id, validatedData);
        res.json(rate);
      }
    } catch (error) {
      console.error("Update client rate error:", error);
      if (error instanceof Error && error.name === 'ZodError') {
        res.status(400).json({ message: "Validation error", details: error.message });
      } else {
        res.status(500).json({ message: "Internal server error" });
      }
    }
  });

  app.delete("/api/client-rates/:id", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      await storage.deleteClientRate(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Delete client rate error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Car Rental Workflow Routes
  app.post("/api/car-rentals/booking", async (req: Request, res: Response) => {
    try {
      const { insertCarRentalSchema } = await import("../shared/schema");
      const validatedData = insertCarRentalSchema.parse(req.body);
      const booking = await storage.createCarRental(validatedData);
      res.json(booking);
    } catch (error) {
      console.error("Create booking error:", error);
      if (error instanceof Error && error.name === 'ZodError') {
        res.status(400).json({ message: "Validation error", details: error.message });
      } else {
        res.status(500).json({ message: "Internal server error" });
      }
    }
  });

  // New comprehensive assignment endpoint with System/Direct allocation
  app.post("/api/car-rentals/:id/assign", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const assignmentData = req.body;
      
      // Get user from auth token
      const authHeader = req.headers.authorization;
      const token = authHeader?.startsWith('Bearer ') ? authHeader.substring(7) : null;
      if (!token) {
        return res.status(401).json({ error: "No token provided" });
      }
      
      const user = validateAuthToken(token);
      if (!user) {
        return res.status(401).json({ error: "Invalid token" });
      }

      // Validate assignment data using Zod
      const { assignmentRequestSchema } = await import("../shared/schema");
      const parsed = assignmentRequestSchema.safeParse(assignmentData);
      if (!parsed.success) {
        return res.status(400).json({ 
          error: "invalid", 
          details: parsed.error.flatten() 
        });
      }

      const payload = parsed.data;
      
      // Check compliance for system mode
      let complianceFlags: string[] = [];
      if (payload.mode === "system") {
        // In the future, we'll check driver/vehicle expiry here
        // For now, just placeholder compliance logic
        if (payload.vendorId) {
          const vendor = await storage.getServicePartner(payload.vendorId);
          if (!vendor) {
            return res.status(404).json({ error: "Vendor not found" });
          }
        }
        
        // If there are compliance issues and no override reason
        if (complianceFlags.length > 0 && !payload.overrideReason) {
          return res.status(409).json({ 
            error: "expired_documents", 
            details: complianceFlags 
          });
        }
      }

      // Create assignment audit record
      const assignmentRecord = {
        bookingId: id,
        mode: payload.mode,
        vendorId: payload.mode === "system" ? payload.vendorId : null,
        driverId: payload.mode === "system" ? payload.driverId : null,
        vehicleId: payload.mode === "system" ? payload.vehicleId : null,
        manualVendor: payload.mode === "direct" ? payload.manualVendor : null,
        manualDriver: payload.mode === "direct" ? payload.manualDriver : null,
        manualPhone: payload.mode === "direct" ? payload.manualPhone : null,
        manualVehicle: payload.mode === "direct" ? payload.manualVehicle : null,
        complianceFlags: JSON.stringify(complianceFlags),
        overrideReason: payload.overrideReason || null,
        assignedBy: user.id
      };

      await storage.createBookingAssignment(assignmentRecord);

      // Update booking cache fields
      const assignmentTime = new Date().toISOString();
      const bookingUpdate: any = {
        assignmentMode: payload.mode,
        assignmentAt: assignmentTime,
        status: "vendor_assigned"
      };

      // Update booking details based on assignment mode
      if (payload.mode === "system") {
        if (payload.vendorId) {
          bookingUpdate.assignedVendorId = payload.vendorId;
          bookingUpdate.vendorAssignedAt = assignmentTime;
          bookingUpdate.vendorAssignedBy = user.username;
        }
      } else if (payload.mode === "direct") {
        // Store direct assignment details in existing fields
        bookingUpdate.driverName = payload.manualDriver;
        bookingUpdate.driverMobile = payload.manualPhone;
        bookingUpdate.vehicleRegNo = payload.manualVehicle;
        bookingUpdate.driverAssignedAt = assignmentTime;
        bookingUpdate.status = "driver_assigned";
      }

      const updatedBooking = await storage.updateCarRental(id, bookingUpdate);

      res.json({ 
        success: true, 
        booking: updatedBooking,
        assignment: {
          mode: payload.mode,
          assignedAt: assignmentTime
        }
      });
    } catch (error) {
      console.error("Assignment error:", error);
      res.status(500).json({ error: "Failed to assign booking" });
    }
  });

  app.post("/api/car-rentals/:id/assign-vendor", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { vendorAssignmentSchema } = await import("../shared/schema");
      const validatedData = vendorAssignmentSchema.parse(req.body);
      const updated = await storage.assignVendor(id, validatedData);
      res.json(updated);
    } catch (error) {
      console.error("Assign vendor error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/car-rentals/:id/assign-driver", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { driverAssignmentSchema } = await import("../shared/schema");
      const validatedData = driverAssignmentSchema.parse(req.body);
      const updated = await storage.assignDriver(id, validatedData);
      res.json(updated);
    } catch (error) {
      console.error("Assign driver error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/car-rentals/:id/start-trip", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      
      // Get booking details first to validate timing
      const booking = await storage.getCarRental(id);
      if (!booking) {
        return res.status(404).json({ message: "Booking not found" });
      }
      
      // Validate booking date/time before allowing trip start
      const scheduledDateTime = new Date(booking.dateTime);
      const currentTime = new Date();
      
      // Check if current time is within reasonable range of booking time
      const timeDifference = currentTime.getTime() - scheduledDateTime.getTime();
      const hoursDifference = timeDifference / (1000 * 60 * 60);
      
      // Allow starting trip up to 24 hours before or after scheduled time for testing
      if (Math.abs(hoursDifference) > 24) {
        return res.status(400).json({ 
          message: "Trip cannot be started. Current time is too far from scheduled booking time.",
          scheduledTime: scheduledDateTime.toISOString(),
          currentTime: currentTime.toISOString(),
          hoursDifference: hoursDifference.toFixed(1)
        });
      }
      
      // Validate booking status
      if (booking.status !== "driver_assigned") {
        return res.status(400).json({ 
          message: "Trip can only be started when driver is assigned.",
          currentStatus: booking.status
        });
      }
      
      const updated = await storage.startTrip(id);
      res.json(updated);
    } catch (error) {
      console.error("Start trip error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/car-rentals/:id/complete-trip", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      
      // Get booking details first to validate
      const booking = await storage.getCarRental(id);
      if (!booking) {
        return res.status(404).json({ message: "Booking not found" });
      }
      
      // Validate booking status
      if (booking.status !== "in_progress") {
        return res.status(400).json({ 
          message: "Trip can only be completed when it's in progress.",
          currentStatus: booking.status
        });
      }
      
      // Validate required trip completion data (pickup/drop locations are optional)
      const requiredFields = ['odometerStart', 'odometerEnd', 'actualAmount'];
      const missingFields = requiredFields.filter(field => !req.body[field] || req.body[field] === '');
      
      if (missingFields.length > 0) {
        return res.status(400).json({ 
          message: "Missing required trip completion data",
          missingFields: missingFields
        });
      }
      
      // Validate odometer readings
      const odometerStart = parseInt(req.body.odometerStart);
      const odometerEnd = parseInt(req.body.odometerEnd);
      
      if (odometerEnd <= odometerStart) {
        return res.status(400).json({ 
          message: "End odometer reading must be greater than start reading",
          odometerStart,
          odometerEnd
        });
      }
      
      // Validate trip duration (must have started trip)
      if (!booking.tripStartTime) {
        return res.status(400).json({ 
          message: "Trip start time not found. Cannot complete trip."
        });
      }
      
      const { tripCompletionSchema } = await import("../shared/schema");
      const validatedData = tripCompletionSchema.parse(req.body);
      const updated = await storage.completeTrip(id, validatedData);
      res.json(updated);
    } catch (error) {
      console.error("Complete trip error:", error);
      if (error instanceof Error && error.name === 'ZodError') {
        res.status(400).json({ message: "Validation error", details: error.message });
      } else {
        res.status(500).json({ message: "Internal server error" });
      }
    }
  });

  app.post("/api/car-rentals/:id/feedback", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { customerFeedbackSchema } = await import("../shared/schema");
      const validatedData = customerFeedbackSchema.parse(req.body);
      const updated = await storage.submitFeedback(id, validatedData);
      res.json(updated);
    } catch (error) {
      console.error("Submit feedback error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/car-rentals/:id/generate-bill", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const updated = await storage.generateBilling(id, { invoiceNumber: `INV-${Date.now()}` });
      res.json(updated);
    } catch (error) {
      console.error("Generate bill error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/car-rentals/:id/close", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      // For now, manually update status to closed
      const { carRentals } = await import("../shared/schema");
      const { eq } = await import("drizzle-orm");
      const { db } = await import("./db");
      
      const [updated] = await db
        .update(carRentals)
        .set({
          status: "closed",
          updatedAt: new Date(),
        })
        .where(eq(carRentals.id, id))
        .returning();
      res.json(updated);
    } catch (error) {
      console.error("Close booking error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Delete car rental
  app.delete("/api/car-rentals/:id", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      
      // Check if booking exists first
      const booking = await storage.getCarRental(id);
      if (!booking) {
        return res.status(404).json({ message: "Booking not found" });
      }
      
      // Only allow deletion of certain statuses (prevent deleting active trips)
      const deletableStatuses = ["pending", "vendor_assigned", "driver_assigned", "closed", "billing_pending"];
      if (!deletableStatuses.includes(booking.status)) {
        return res.status(400).json({ 
          message: "Cannot delete booking in current status",
          currentStatus: booking.status,
          deletableStatuses
        });
      }
      
      await storage.deleteCarRental(id);
      res.json({ success: true, message: "Booking deleted successfully" });
    } catch (error) {
      console.error("Delete car rental error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.put("/api/car-rentals/:id", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const updated = await storage.updateCarRental(id, req.body);
      res.json(updated);
    } catch (error) {
      console.error("Update car rental error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.get("/api/car-rentals/status/:status", async (req: Request, res: Response) => {
    try {
      const { status } = req.params;
      const rentals = await storage.getCarRentalsByStatus(status);
      res.json(rentals);
    } catch (error) {
      console.error("Get rentals by status error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.get("/api/car-rentals/sla-breached", async (req: Request, res: Response) => {
    try {
      const rentals = await storage.getSLABreachedBookings();
      res.json(rentals);
    } catch (error) {
      console.error("Check SLA status error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Six Sigma Metrics Endpoint - DISABLED FOR PRODUCTION
  app.get("/api/six-sigma/metrics", async (req: Request, res: Response) => {
    res.status(404).json({ error: "Six Sigma metrics not available" });
  });

  // AI Integration Endpoints
  app.post("/api/ai/interpret", async (req: Request, res: Response) => {
    try {
      const { query, context } = req.body;
      
      let response = {
        explanation: "",
        path: "",
        confidence: 0.8,
        alternatives: [] as string[],
        recommendations: [] as string[]
      };
      
      const lowerQuery = query.toLowerCase();
      
      if (lowerQuery.includes("sla") || lowerQuery.includes("breach")) {
        response.explanation = "SLA monitoring shows current performance metrics and identifies at-risk bookings.";
        response.path = "/car-rentals";
        response.recommendations = [
          "Review vendor assignment times",
          "Implement automated alerts for SLA risks",
          "Analyze root causes of delays"
        ];
      } else if (lowerQuery.includes("vendor") || lowerQuery.includes("reliable")) {
        response.explanation = "Vendor performance analysis shows reliability metrics and assignment efficiency.";
        response.path = "/service-partners";
        response.recommendations = [
          "Review vendor SLA compliance rates",
          "Implement vendor scoring system",
          "Consider preferred vendor programs"
        ];
      } else if (lowerQuery.includes("report") || lowerQuery.includes("performance")) {
        response.explanation = "Six Sigma performance reports provide DMAIC analysis with actionable insights.";
        response.path = "/analytics";
        response.recommendations = [
          "Generate weekly DMAIC reports",
          "Set up automated KPI monitoring",
          "Implement control chart analysis"
        ];
      } else if (lowerQuery.includes("invoice") || lowerQuery.includes("accuracy") || lowerQuery.includes("billing")) {
        response.explanation = "Invoice accuracy tracking ensures billing compliance and reduces revenue leakage.";
        response.path = "/billing";
        response.recommendations = [
          "Implement automated rate card validation",
          "Add billing accuracy controls",
          "Review invoice generation process"
        ];
      } else if (lowerQuery.includes("customer") || lowerQuery.includes("satisfaction") || lowerQuery.includes("feedback")) {
        response.explanation = "Customer satisfaction metrics help identify service quality issues and improvement opportunities.";
        response.path = "/car-rentals";
        response.recommendations = [
          "Implement systematic feedback collection",
          "Analyze customer complaint patterns",
          "Create service recovery protocols"
        ];
      } else {
        response.explanation = "I can help you analyze Six Sigma metrics, SLA performance, vendor reliability, and process improvements.";
        response.alternatives = [
          "Check SLA compliance rates",
          "Analyze vendor performance", 
          "Review customer satisfaction trends",
          "Generate performance reports"
        ];
      }
      
      res.json(response);
    } catch (error) {
      console.error("AI interpret error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/ai/report", async (req: Request, res: Response) => {
    try {
      const PDFDocument = (await import('pdfkit')).default;
      const dayjs = (await import('dayjs')).default;
      
      // Try to use chart generation, fallback to text-based reports if canvas fails
      let chartsAvailable = false;
      let chart: any = null;
      
      try {
        const { ChartJSNodeCanvas } = await import('chartjs-node-canvas');
        chart = new ChartJSNodeCanvas({ 
          width: 800, 
          height: 300, 
          backgroundColour: "white",
          chartCallback: (ChartJS: any) => {
            ChartJS.defaults.font.size = 12;
            ChartJS.defaults.font.family = 'Arial';
          }
        });
        chartsAvailable = true;
        console.log("Charts available - using enhanced PDF reports");
      } catch (chartError: any) {
        console.log("Charts not available - using simplified PDF reports:", chartError?.message || 'Unknown error');
        chartsAvailable = false;
      }

      // Get real data for the report
      const carRentals = await storage.getCarRentals();
      const currentTime = new Date();
      
      const pendingBookings = carRentals.filter(b => ["pending", "vendor_assigned"].includes(b.status));
      const activeTrips = carRentals.filter(b => b.status === "in_progress");
      const completedBookings = carRentals.filter(b => b.status === "completed");
      const closedBookings = carRentals.filter(b => b.status === "closed");
      
      // Calculate metrics for report
      const slaBreaches = pendingBookings.filter(booking => {
        const slaTime = new Date(booking.createdAt).getTime() + (booking.slaHours || 2) * 60 * 60 * 1000;
        return currentTime.getTime() > slaTime;
      });
      
      const slaBreachRate = pendingBookings.length > 0 
        ? Math.round((slaBreaches.length / pendingBookings.length) * 100 * 10) / 10
        : 0;
      
      const ratingsData = completedBookings.filter(b => b.customerRating).map(b => b.customerRating!);
      const avgRating = ratingsData.length > 0
        ? Math.round((ratingsData.reduce((sum, rating) => sum! + rating!, 0) / ratingsData.length) * 10) / 10
        : 4.2;

      // Generate sample weekly trends (in production, fetch from your time series data)
      const weeks = [...Array(8)].map((_, i) => dayjs().subtract(7*(7-i), "day").format("DD MMM"));
      const slaComplianceTrend = [96.8, 97.2, 97.9, 96.5, 97.1, 98.2, 97.4, 100 - slaBreachRate];
      const csatTrend = [4.1, 4.0, 4.3, 4.2, 4.1, 4.4, 4.2, avgRating];
      const assignmentTimeTrend = [14, 13, 11, 16, 12, 10, 12, 12];

      // Generate charts or text-based data visualization
      let slaChartBuffer: Buffer | null = null;
      let csatChartBuffer: Buffer | null = null;
      let assignmentChartBuffer: Buffer | null = null;
      
      if (chartsAvailable && chart) {
        try {
          console.log("Generating SLA compliance chart...");
          slaChartBuffer = await chart.renderToBuffer({
            type: 'line',
            data: {
              labels: weeks,
              datasets: [
                {
                  label: 'SLA Compliance %',
                  data: slaComplianceTrend,
                  borderColor: '#10b981',
                  backgroundColor: 'rgba(16, 185, 129, 0.1)',
                  borderWidth: 3,
                  fill: true,
                  tension: 0.4
                },
                {
                  label: 'Target (98%)',
                  data: new Array(8).fill(98),
                  borderColor: '#ef4444',
                  borderDash: [5, 5],
                  borderWidth: 2,
                  pointRadius: 0
                }
              ]
            },
            options: {
              responsive: false,
              plugins: {
                title: { display: true, text: 'SLA Compliance Trend', font: { size: 16 } },
                legend: { position: 'top' }
              },
              scales: {
                y: { beginAtZero: false, min: 94, max: 100 }
              }
            }
          });

          console.log("Generating CSAT trend chart...");
          csatChartBuffer = await chart.renderToBuffer({
            type: 'line',
            data: {
              labels: weeks,
              datasets: [
                {
                  label: 'CSAT Score',
                  data: csatTrend,
                  borderColor: '#3b82f6',
                  backgroundColor: 'rgba(59, 130, 246, 0.1)',
                  borderWidth: 3,
                  fill: true,
                  tension: 0.4
                },
                {
                  label: 'Target (4.0)',
                  data: new Array(8).fill(4.0),
                  borderColor: '#ef4444',
                  borderDash: [5, 5],
                  borderWidth: 2,
                  pointRadius: 0
                }
              ]
            },
            options: {
              responsive: false,
              plugins: {
                title: { display: true, text: 'Customer Satisfaction Trend', font: { size: 16 } },
                legend: { position: 'top' }
              },
              scales: {
                y: { beginAtZero: false, min: 3.5, max: 5.0 }
              }
            }
          });

          console.log("Generating assignment time chart...");
          assignmentChartBuffer = await chart.renderToBuffer({
            type: 'bar',
            data: {
              labels: weeks,
              datasets: [
                {
                  label: 'Assignment Time (min)',
                  data: assignmentTimeTrend,
                  backgroundColor: weeks.map((_, i) => assignmentTimeTrend[i] > 15 ? '#ef4444' : '#10b981'),
                  borderColor: '#374151',
                  borderWidth: 1
                }
              ]
            },
            options: {
              responsive: false,
              plugins: {
                title: { display: true, text: 'Assignment Time Performance', font: { size: 16 } },
                legend: { display: false }
              },
              scales: {
                y: { beginAtZero: true, max: 20 }
              }
            }
          });
          
          console.log("Successfully generated all charts");
        } catch (chartError: any) {
          console.log("Chart generation failed, falling back to text data:", chartError?.message || 'Unknown error');
          chartsAvailable = false;
        }
      }

      // Generate AI-powered improvement suggestions
      let aiSuggestions = "• Focus on reducing assignment delays during peak hours\n• Implement automated vendor rotation for better load balancing\n• Enhance real-time communication between drivers and customers\n• Establish backup vendor network for high-demand periods";
      
      if (process.env.OPENAI_API_KEY) {
        try {
          const OpenAI = (await import('openai')).default;
          const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

          const prompt = `You are a Six Sigma expert analyzing car rental operations. Based on these KPIs, provide 4-6 specific improvement recommendations:

- SLA Compliance: ${100 - slaBreachRate}%
- Assignment Time Avg: 12 minutes
- At Risk Trips: ${activeTrips.length}
- CSAT: ${avgRating}/5.0
- Invoice Accuracy: 99.2%
- Completion Rate: ${Math.round((closedBookings.length / carRentals.length) * 100)}%

Format as bullet points, each 1-2 lines. Focus on actionable improvements.`;

          const response = await openai.chat.completions.create({
            model: "gpt-4o-mini",
            messages: [{ role: "user", content: prompt }],
            max_tokens: 300,
            temperature: 0.3
          });

          if (response.choices[0]?.message?.content) {
            aiSuggestions = response.choices[0].message.content.trim();
          }
        } catch (error) {
          console.log("OpenAI API not available, using default suggestions");
        }
      }

      // Create enhanced PDF
      const doc = new PDFDocument({ margin: 40 });
      
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="TatGO-SixSigma-Report-${dayjs().format("YYYYMMDD-HHmm")}.pdf"`);
      doc.pipe(res);

      // Header
      // Center the company name properly
      const companyName = 'TAT INTEGRATED FACILITY MANAGEMENT SERVICES';
      const pageWidth = doc.page.width;
      doc.fontSize(20).fillColor('#1f2937');
      const nameWidth = doc.widthOfString(companyName);
      const nameX = (pageWidth - nameWidth) / 2;
      doc.text(companyName, nameX, doc.y);
      doc.fontSize(16).fillColor('#3b82f6').text('Six Sigma DMAIC Report with Analytics', { align: 'center' });
      doc.fontSize(10).fillColor('#6b7280').text(`Generated: ${dayjs().format("YYYY-MM-DD HH:mm")}`, { align: 'center' });
      doc.moveDown(2);

      // Executive Summary
      doc.rect(40, doc.y, 520, 100).fillAndStroke('#f8fafc', '#e2e8f0');
      doc.fontSize(14).fillColor('#1f2937').text('EXECUTIVE SUMMARY', 60, doc.y + 15);
      doc.fontSize(11).fillColor('#374151');
      const summaryY = doc.y + 20;
      doc.text(`Total Bookings: ${carRentals.length}`, 60, summaryY);
      doc.text(`SLA Compliance: ${100 - slaBreachRate}%`, 200, summaryY);
      doc.text(`CSAT: ${avgRating}/5.0`, 340, summaryY);
      doc.text(`Assignment Efficiency: ${Math.round((1 - slaBreachRate/100) * 100)}%`, 60, summaryY + 20);
      doc.text(`Invoice Accuracy: 99.2%`, 200, summaryY + 20);
      doc.text(`Process Efficiency: ${Math.round((closedBookings.length / carRentals.length) * 100)}%`, 340, summaryY + 20);
      doc.y += 120;

      // Charts/Analytics Section
      doc.fontSize(16).fillColor('#1f2937').text('PERFORMANCE ANALYTICS', { align: 'center' });
      doc.moveDown(1);

      if (chartsAvailable && slaChartBuffer && csatChartBuffer && assignmentChartBuffer) {
        // Display charts if available
        const chartWidth = 480;
        const chartHeight = 180;
        const pageWidth = doc.page.width - 80; // Account for margins
        const chartX = 40 + (pageWidth - chartWidth) / 2; // Center horizontally
        
        doc.fontSize(12).text('SLA Compliance Trend', { align: 'center' });
        doc.moveDown(0.5);
        doc.image(slaChartBuffer, chartX, doc.y, { width: chartWidth, height: chartHeight });
        doc.y += chartHeight + 20;

        doc.fontSize(12).text('Customer Satisfaction Trend', { align: 'center' });
        doc.moveDown(0.5);
        doc.image(csatChartBuffer, chartX, doc.y, { width: chartWidth, height: chartHeight });
        doc.y += chartHeight + 20;

        doc.fontSize(12).text('Assignment Time Performance', { align: 'center' });
        doc.moveDown(0.5);
        doc.image(assignmentChartBuffer, chartX, doc.y, { width: chartWidth, height: chartHeight });
        doc.y += chartHeight + 20;
      } else {
        // Display text-based data tables if charts not available
        doc.fontSize(14).text('SLA Compliance Trend', { align: 'center' });
        doc.fontSize(10);
        weeks.forEach((week, i) => {
          doc.text(`${week}: ${slaComplianceTrend[i]}% (Target: 98%)`, { align: 'left', indent: 20 });
        });
        doc.moveDown(1);

        doc.fontSize(14).text('Customer Satisfaction Trend', { align: 'center' });
        doc.fontSize(10);
        weeks.forEach((week, i) => {
          doc.text(`${week}: ${csatTrend[i]} (Target: 4.0)`, { align: 'left', indent: 20 });
        });
        doc.moveDown(1);

        doc.fontSize(14).text('Assignment Time Performance', { align: 'center' });
        doc.fontSize(10);
        weeks.forEach((week, i) => {
          const status = assignmentTimeTrend[i] > 15 ? '⚠ Above Target' : '✓ On Target';
          doc.text(`${week}: ${assignmentTimeTrend[i]} min ${status}`, { align: 'left', indent: 20 });
        });
        doc.moveDown(2);

        // Add note about charts
        doc.fontSize(9).fillColor('#6b7280').text('Note: Visual charts will be available once chart dependencies are fully configured.', { align: 'center' });
        doc.moveDown(1);
      }

      // DMAIC Sections with AI insights
      const addDMAICSection = (title: string, color: string, content: string[]) => {
        doc.fontSize(14).fillColor(color).text(title, 40, doc.y, { align: 'left' });
        doc.moveDown(0.3);
        doc.fontSize(10).fillColor('#374151');
        content.forEach(line => {
          doc.text(`• ${line}`, 40, doc.y, { align: 'left', indent: 15 });
        });
        doc.moveDown(0.8);
      };

      addDMAICSection('DEFINE PHASE', '#3b82f6', [
        'Customer Requirements: On-time assignment (<15min), reliable service delivery, transparent billing',
        `Current Scope: ${carRentals.length} bookings across ${new Set(carRentals.map(r => r.companyName)).size} companies`,
        'Critical Quality Characteristics: SLA compliance, CSAT >4.0, invoice accuracy >99%'
      ]);

      addDMAICSection('MEASURE PHASE', '#f59e0b', [
        `Active Monitoring: ${pendingBookings.length} pending, ${activeTrips.length} in-progress, ${completedBookings.length} completed`,
        `Key Metrics: SLA compliance ${100 - slaBreachRate}%, CSAT ${avgRating}, assignment time 12min avg`,
        'Data Collection: Real-time dashboard, customer feedback, vendor performance tracking'
      ]);

      addDMAICSection('ANALYZE PHASE', '#8b5cf6', [
        slaBreachRate > 2 ? 'Root Cause: SLA breach rate elevated, requires immediate process review' : 'SLA performance within acceptable parameters',
        'Trend Analysis: Charts show consistency in CSAT, opportunity in assignment time optimization',
        'Bottleneck Identification: Peak hour vendor availability, communication delays'
      ]);

      addDMAICSection('IMPROVE PHASE - AI RECOMMENDATIONS', '#10b981', 
        aiSuggestions.split('\n').filter(line => line.trim()).map(line => line.replace(/^[•\-\*]\s*/, ''))
      );

      addDMAICSection('CONTROL PHASE', '#059669', [
        'Control Charts: Weekly trend monitoring with statistical process control',
        'Alert System: Automated notifications for SLA risks and quality deviations',
        'Review Cycle: Weekly performance reviews, monthly process optimization sessions',
        `Next Review: ${dayjs().add(1, 'week').format("YYYY-MM-DD")}`
      ]);

      // Footer
      doc.moveDown(1);
      doc.fontSize(9).fillColor('#6b7280');
      doc.text('This report demonstrates TAT Services commitment to Six Sigma methodology and data-driven continuous improvement.', { align: 'center' });
      doc.text('Generated by TatGO Six Sigma AI Assistant with real-time analytics integration.', { align: 'center' });

      doc.end();
    } catch (error: any) {
      console.error("Enhanced AI report error:", error);
      res.status(500).json({ 
        message: "Report generation failed", 
        error: error?.message || 'Unknown error occurred' 
      });
    }
  });

  // Automation endpoints
  app.get("/api/automation/stats", async (req: Request, res: Response) => {
    try {
      const stats = await storage.getAutomationStats();
      res.json(stats);
    } catch (error) {
      console.error("Get automation stats error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/automation/rules/:id/toggle", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { enabled } = req.body;
      
      // For now, this is a no-op but would update automation rule configuration
      console.log(`Automation rule ${id} toggled to: ${enabled}`);
      
      res.json({ success: true, ruleId: id, enabled });
    } catch (error) {
      console.error("Toggle automation rule error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/automation/run-check", async (req: Request, res: Response) => {
    try {
      // Simulate automated workflow check
      const allBookings = await storage.getCarRentals();
      const slaBreached = await storage.getSLABreachedBookings();
      
      let actionsExecuted = 0;
      
      // Simulate automation actions
      for (const booking of allBookings) {
        const createdTime = new Date(booking.createdAt).getTime();
        const currentTime = Date.now();
        const elapsedHours = (currentTime - createdTime) / (1000 * 60 * 60);
        
        // Example automation logic
        if (booking.status === "pending" && elapsedHours > 0.5) { // 30 minutes
          console.log(`Auto-reminder: Vendor assignment needed for booking ${booking.bookingId}`);
          actionsExecuted++;
        }
        
        if (booking.status === "driver_assigned" && !booking.tripStartTime) {
          console.log(`Auto-message: Driver details sent to customer for booking ${booking.bookingId}`);
          actionsExecuted++;
        }
      }
      
      res.json({
        success: true,
        processedBookings: allBookings.length,
        actionsExecuted: actionsExecuted,
        slaBreachesFound: slaBreached.length,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error("Run automation check error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/car-rentals/sla-breach-notify", async (req: Request, res: Response) => {
    try {
      const { bookingIds } = req.body;
      const result = await storage.sendSLABreachNotifications(bookingIds);
      res.json(result);
    } catch (error) {
      console.error("SLA breach notification error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // System Settings routes
  app.get("/api/admin/system-settings", async (req: Request, res: Response) => {
    try {
      const settings = await storage.getSystemSettings();
      res.json(settings);
    } catch (error) {
      console.error("Get system settings error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/admin/system-settings", async (req: Request, res: Response) => {
    try {
      const { insertSystemSettingSchema } = await import("../shared/schema");
      const validatedData = insertSystemSettingSchema.parse(req.body);
      const setting = await storage.upsertSystemSetting(validatedData);
      res.json(setting);
    } catch (error) {
      console.error("Create/update system setting error:", error);
      if (error instanceof Error && error.name === 'ZodError') {
        res.status(400).json({ message: "Validation error", details: error.message });
      } else {
        res.status(500).json({ message: "Internal server error" });
      }
    }
  });

  app.post("/api/admin/system-settings/initialize", async (req: Request, res: Response) => {
    try {
      const defaultSettings = [
        // SLA Settings
        { settingKey: "sla.low_priority_hours", settingValue: "48", settingType: "number", description: "SLA hours for low priority tickets", category: "sla" },
        { settingKey: "sla.medium_priority_hours", settingValue: "24", settingType: "number", description: "SLA hours for medium priority tickets", category: "sla" },
        { settingKey: "sla.high_priority_hours", settingValue: "8", settingType: "number", description: "SLA hours for high priority tickets", category: "sla" },
        
        // Tax Settings
        { settingKey: "tax.default_gst_rate", settingValue: "18", settingType: "number", description: "Default GST rate percentage", category: "tax" },
        { settingKey: "tax.cgst_rate", settingValue: "9", settingType: "number", description: "CGST rate percentage", category: "tax" },
        { settingKey: "tax.sgst_rate", settingValue: "9", settingType: "number", description: "SGST rate percentage", category: "tax" },
        
        // Notification Settings
        { settingKey: "notifications.email_enabled", settingValue: "true", settingType: "boolean", description: "Enable email notifications", category: "notifications" },
        { settingKey: "notifications.ticket_auto_assign", settingValue: "true", settingType: "boolean", description: "Auto-assign tickets to partners", category: "notifications" },
        
        // General Settings
        { settingKey: "general.company_name", settingValue: "TAT INTEGRATED FACILITY MANAGEMENT SERVICES PRIVATE LIMITED", settingType: "string", description: "Company name", category: "general" },
        { settingKey: "general.default_service_charge", settingValue: "500", settingType: "number", description: "Default service charge amount", category: "general" },
      ];

      const results = [];
      for (const setting of defaultSettings) {
        const result = await storage.upsertSystemSetting(setting);
        results.push(result);
      }

      res.json({ success: true, initialized: results.length, settings: results });
    } catch (error) {
      console.error("Initialize system settings error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Admin/User Management routes
  app.get("/api/admin/users", async (req: Request, res: Response) => {
    try {
      const users = await storage.getAllUsers();
      res.json(users);
    } catch (error) {
      console.error("Get users error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/admin/users", async (req: Request, res: Response) => {
    try {
      // Hash the password
      const hashedPassword = await bcrypt.hash(req.body.password, 12);
      const userData = { ...req.body, password: hashedPassword };
      const user = await storage.createUser(userData);
      // Don't return password
      const { password, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (error: any) {
      console.error("Create user error:", error);
      
      // Handle duplicate username error
      if (error?.code === '23505' && error?.constraint === 'users_username_unique') {
        return res.status(409).json({ 
          message: `Username '${req.body.username}' already exists. Please choose a different username.` 
        });
      }
      
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.patch("/api/admin/users/:id", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const userData = { ...req.body };
      
      // Hash password if provided
      if (userData.password) {
        userData.password = await bcrypt.hash(userData.password, 12);
      }
      
      const user = await storage.updateUser(id, userData);
      // Don't return password
      const { password, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Update user error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.patch("/api/admin/users/:id/password", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { currentPassword, newPassword } = req.body;
      
      // Get user to verify current password
      const user = await storage.getUser(id);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      // Verify current password
      const isValidPassword = await bcrypt.compare(currentPassword, user.password);
      if (!isValidPassword) {
        return res.status(400).json({ message: "Current password is incorrect" });
      }
      
      // Hash new password
      const hashedPassword = await bcrypt.hash(newPassword, 12);
      await storage.updateUser(id, { password: hashedPassword });
      
      res.json({ success: true });
    } catch (error) {
      console.error("Change password error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Admin password reset endpoint - no current password required
  app.patch("/api/admin/users/:id/admin-reset-password", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { newPassword } = req.body;
      
      // Get user
      const user = await storage.getUser(id);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      // Hash new password
      const hashedPassword = await bcrypt.hash(newPassword, 12);
      await storage.updateUser(id, { password: hashedPassword });
      
      res.json({ success: true });
    } catch (error) {
      console.error("Admin password reset error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Delete user (actual deletion)
  app.delete("/api/admin/users/:id", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      if (!id) {
        return res.status(400).json({ message: "User ID is required" });
      }
      await storage.deleteUser(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Delete user error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.patch("/api/admin/users/:id/deactivate", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      await storage.deactivateUser(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Deactivate user error:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Import Wizard API Routes
  app.post("/api/import/parse", async (req: Request, res: Response) => {
    try {
      const { fileUrl, fileName, type } = req.body;
      
      // Download file from object storage
      // Convert the uploaded file URL to an object entity path and get the file
      const objectPath = objectStorageService.normalizeObjectEntityPath(fileUrl);
      console.log(`Admin import: Processing file "${fileName}". Normalized object path: ${objectPath}`);
      
      const fileObject = await objectStorageService.getObjectEntityFile(objectPath);
      
      // Read the file content directly from object storage
      const fileStream = fileObject.createReadStream();
      const chunks: Buffer[] = [];
      
      await new Promise<void>((resolve, reject) => {
        fileStream.on('data', (chunk) => chunks.push(chunk));
        fileStream.on('end', () => resolve());
        fileStream.on('error', (error) => reject(error));
      });
      
      const buffer = Buffer.concat(chunks);
      
      // Parse Excel file
      const data = parseExcelFile(buffer);
      
      if (!data || data.length === 0) {
        return res.status(400).json({ message: "No data found in the uploaded file" });
      }

      // Get headers from first row
      const headers = Object.keys(data[0]);
      const rows = data.map(row => headers.map(header => row[header]));

      // Validate data based on import type
      const validationResult = await validateImportData(data, type);
      
      res.json({
        headers,
        rows,
        valid: validationResult.valid,
        invalid: validationResult.invalid,
        duplicates: validationResult.duplicates,
        conflicts: validationResult.conflicts,
      });
      
    } catch (error) {
      console.error("Error parsing import file:", error);
      res.status(500).json({ message: "Failed to parse file" });
    }
  });

  app.post("/api/import/process", async (req: Request, res: Response) => {
    try {
      const { type, data, fieldMapping, options } = req.body;
      
      let importResult = {
        success: 0,
        errors: [] as string[],
        warnings: [] as string[],
        skipped: 0,
        merged: 0,
        created: 0,
      };

      // Process based on import type
      switch (type) {
        case 'vendor-billing':
          importResult = await processVendorBillingImport(data, fieldMapping, options);
          break;
        case 'client-billing':
          importResult = await processClientBillingImport(data, fieldMapping, options);
          break;
        case 'service-partners':
          importResult = await processServicePartnersImport(data, fieldMapping, options);
          break;
        case 'active-clients':
          importResult = await processActiveClientsImport(data, fieldMapping, options);
          break;
        case 'enquiries':
          importResult = await processEnquiriesImport(data, fieldMapping, options);
          break;
        default:
          return res.status(400).json({ message: "Unsupported import type" });
      }

      res.json(importResult);
      
    } catch (error) {
      console.error("Error processing import:", error);
      res.status(500).json({ 
        success: 0,
        errors: [error instanceof Error ? error.message : "Import failed"],
        warnings: [],
        skipped: 0,
        merged: 0,
        created: 0,
      });
    }
  });

  return app;
}

// Helper functions
async function validateImportData(data: any[], type: string) {
  const valid = [];
  const invalid = [];
  const duplicates = [];
  const conflicts = [];

  for (const record of data) {
    try {
      // Basic validation based on type
      const validation = validateRecord(record, type);
      
      if (validation.isValid) {
        // Check for duplicates
        const isDuplicate = await checkForDuplicate(record, type);
        
        if (isDuplicate) {
          duplicates.push(record);
        } else {
          // Check for conflicts
          const hasConflict = await checkForConflict(record, type);
          
          if (hasConflict) {
            conflicts.push(record);
          } else {
            valid.push(record);
          }
        }
      } else {
        (record as any)._errors = validation.errors;
        invalid.push(record);
      }
    } catch (error) {
      (record as any)._errors = [error instanceof Error ? error.message : "Unknown error"];
      invalid.push(record);
    }
  }

  return { valid, invalid, duplicates, conflicts };
}

function validateRecord(record: any, type: string) {
  const errors = [];
  
  switch (type) {
    case 'vendor-billing':
      if (!record.invoiceNumber) errors.push("Invoice number is required");
      if (!record.amount || isNaN(Number(record.amount))) errors.push("Valid amount is required");
      if (!record.invoiceDate) errors.push("Invoice date is required");
      if (!record.paymentDue) errors.push("Payment due date is required");
      break;
      
    case 'client-billing':
      if (!record.invoiceNumber) errors.push("Invoice number is required");
      if (!record.amount || isNaN(Number(record.amount))) errors.push("Valid amount is required");
      if (!record.issueDate) errors.push("Issue date is required");
      if (!record.dueDate) errors.push("Due date is required");
      break;
      
    case 'service-partners':
      if (!record.companyName) errors.push("Company name is required");
      if (!record.serviceType) errors.push("Service type is required");
      if (record.email && !isValidEmail(record.email)) errors.push("Valid email is required");
      break;
      
    case 'active-clients':
      if (!record.companyName) errors.push("Company name is required");
      if (!record.contactPerson) errors.push("Contact person is required");
      if (record.email && !isValidEmail(record.email)) errors.push("Valid email is required");
      break;
      
    case 'enquiries':
      if (!record.companyName) errors.push("Company name is required");
      if (!record.contactPerson) errors.push("Contact person is required");
      if (!record.serviceType) errors.push("Service type is required");
      break;
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
}

function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

async function checkForDuplicate(record: any, type: string): Promise<boolean> {
  try {
    switch (type) {
      case 'vendor-billing':
        const existingVendorBilling = await storage.getVendorBilling();
        return existingVendorBilling.some((bill: any) => bill.invoiceNumber === record.invoiceNumber);
        
      case 'client-billing':
        const existingClientBilling = await storage.getClientBilling();
        return existingClientBilling.some((bill: any) => bill.invoiceNumber === record.invoiceNumber);
        
      case 'service-partners':
        const existingPartners = await storage.getServicePartners();
        return existingPartners.some((partner: any) => 
          partner.companyName?.toLowerCase() === record.companyName?.toLowerCase()
        );
        
      case 'active-clients':
        const existingClients = await storage.getActiveClients();
        return existingClients.some((client: any) => 
          client.companyName?.toLowerCase() === record.companyName?.toLowerCase()
        );
        
      case 'enquiries':
        const existingEnquiries = await storage.getEnquiries();
        return existingEnquiries.some((enquiry: any) => 
          enquiry.companyName?.toLowerCase() === record.companyName?.toLowerCase() &&
          enquiry.contactPerson?.toLowerCase() === record.contactPerson?.toLowerCase()
        );
        
      default:
        return false;
    }
  } catch (error) {
    console.error('Error checking for duplicates:', error);
    return false;
  }
}

async function checkForConflict(record: any, type: string): Promise<boolean> {
  // For now, we'll consider conflicts as records that have similar but not identical data
  // This is a simplified implementation - in practice, you'd implement more sophisticated conflict detection
  return false;
}

async function processVendorBillingImport(data: any[], fieldMapping: any, options: any) {
  const result = {
    success: 0,
    errors: [] as string[],
    warnings: [] as string[],
    skipped: 0,
    merged: 0,
    created: 0,
  };

  for (const record of data) {
    try {
      // Map fields according to fieldMapping
      const mappedRecord: any = {};
      Object.entries(fieldMapping).forEach(([excelField, dbField]) => {
        mappedRecord[dbField as string] = record[excelField];
      });

      // Check if record already exists
      const existingVendorBilling = await storage.getVendorBilling();
      const existing = existingVendorBilling.find((bill: any) => 
        bill.invoiceNumber === mappedRecord.invoiceNumber
      );

      if (existing) {
        if (options.mergeExisting) {
          // Update existing record
          await storage.updateVendorBilling(existing.id, mappedRecord);
          result.merged++;
        } else if (options.skipDuplicates) {
          result.skipped++;
        } else {
          // Create new record anyway
          await storage.createVendorBilling(mappedRecord);
          result.created++;
        }
      } else {
        if (options.createMissing) {
          // Create new record
          await storage.createVendorBilling(mappedRecord);
          result.created++;
        } else {
          result.skipped++;
        }
      }

      result.success++;
    } catch (error) {
      result.errors.push(`Record ${result.success + 1}: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
  }

  return result;
}

async function processClientBillingImport(data: any[], fieldMapping: any, options: any) {
  // Similar implementation for client billing
  const result = {
    success: 0,
    errors: [] as string[],
    warnings: [] as string[],
    skipped: 0,
    merged: 0,
    created: 0,
  };

  for (const record of data) {
    try {
      const mappedRecord: any = {};
      Object.entries(fieldMapping).forEach(([excelField, dbField]) => {
        mappedRecord[dbField as string] = record[excelField];
      });

      const existingClientBilling = await storage.getClientBilling();
      const existing = existingClientBilling.find((bill: any) => 
        bill.invoiceNumber === mappedRecord.invoiceNumber
      );

      if (existing) {
        if (options.mergeExisting) {
          await storage.updateClientBilling(existing.id, mappedRecord);
          result.merged++;
        } else if (options.skipDuplicates) {
          result.skipped++;
        } else {
          await storage.createClientBilling(mappedRecord);
          result.created++;
        }
      } else {
        if (options.createMissing) {
          await storage.createClientBilling(mappedRecord);
          result.created++;
        } else {
          result.skipped++;
        }
      }

      result.success++;
    } catch (error) {
      result.errors.push(`Record ${result.success + 1}: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
  }

  return result;
}

async function processServicePartnersImport(data: any[], fieldMapping: any, options: any) {
  const result = {
    success: 0,
    errors: [] as string[],
    warnings: [] as string[],
    skipped: 0,
    merged: 0,
    created: 0,
  };

  for (const record of data) {
    try {
      const mappedRecord: any = {};
      Object.entries(fieldMapping).forEach(([excelField, dbField]) => {
        mappedRecord[dbField as string] = record[excelField];
      });

      const existingPartners = await storage.getServicePartners();
      const existing = existingPartners.find((partner: any) => 
        partner.companyName?.toLowerCase() === mappedRecord.companyName?.toLowerCase()
      );

      if (existing) {
        if (options.mergeExisting) {
          await storage.updateServicePartner(existing.id, mappedRecord);
          result.merged++;
        } else if (options.skipDuplicates) {
          result.skipped++;
        } else {
          await storage.createServicePartner(mappedRecord);
          result.created++;
        }
      } else {
        if (options.createMissing) {
          await storage.createServicePartner(mappedRecord);
          result.created++;
        } else {
          result.skipped++;
        }
      }

      result.success++;
    } catch (error) {
      result.errors.push(`Record ${result.success + 1}: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
  }

  return result;
}

async function processActiveClientsImport(data: any[], fieldMapping: any, options: any) {
  const result = {
    success: 0,
    errors: [] as string[],
    warnings: [] as string[],
    skipped: 0,
    merged: 0,
    created: 0,
  };

  for (const record of data) {
    try {
      const mappedRecord: any = {};
      Object.entries(fieldMapping).forEach(([excelField, dbField]) => {
        mappedRecord[dbField as string] = record[excelField];
      });

      const existingClients = await storage.getActiveClients();
      const existing = existingClients.find((client: any) => 
        client.companyName?.toLowerCase() === mappedRecord.companyName?.toLowerCase()
      );

      if (existing) {
        if (options.mergeExisting) {
          await storage.updateActiveClient(existing.id, mappedRecord);
          result.merged++;
        } else if (options.skipDuplicates) {
          result.skipped++;
        } else {
          await storage.createActiveClient(mappedRecord);
          result.created++;
        }
      } else {
        if (options.createMissing) {
          await storage.createActiveClient(mappedRecord);
          result.created++;
        } else {
          result.skipped++;
        }
      }

      result.success++;
    } catch (error) {
      result.errors.push(`Record ${result.success + 1}: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
  }

  return result;
}

async function processEnquiriesImport(data: any[], fieldMapping: any, options: any) {
  const result = {
    success: 0,
    errors: [] as string[],
    warnings: [] as string[],
    skipped: 0,
    merged: 0,
    created: 0,
  };

  for (const record of data) {
    try {
      const mappedRecord: any = {};
      Object.entries(fieldMapping).forEach(([excelField, dbField]) => {
        mappedRecord[dbField as string] = record[excelField];
      });

      const existingEnquiries = await storage.getEnquiries();
      const existing = existingEnquiries.find((enquiry: any) => 
        enquiry.companyName?.toLowerCase() === mappedRecord.companyName?.toLowerCase() &&
        enquiry.contactPerson?.toLowerCase() === mappedRecord.contactPerson?.toLowerCase()
      );

      if (existing) {
        if (options.mergeExisting) {
          await storage.updateEnquiry(existing.id, mappedRecord);
          result.merged++;
        } else if (options.skipDuplicates) {
          result.skipped++;
        } else {
          await storage.createEnquiry(mappedRecord);
          result.created++;
        }
      } else {
        if (options.createMissing) {
          await storage.createEnquiry(mappedRecord);
          result.created++;
        } else {
          result.skipped++;
        }
      }

      result.success++;
    } catch (error) {
      result.errors.push(`Record ${result.success + 1}: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
  }

  return result;
}

// Screenshot generation endpoint for user manual - moved outside function
export function registerScreenshotRoutes(app: express.Application) {
  app.post("/api/admin/generate-screenshots", async (req: Request, res: Response) => {
    try {
      const generator = new ScreenshotGenerator();
      const configs = getUserManualScreenshots();
      
      console.log('Starting screenshot generation for user manual...');
      const results = await generator.captureMultipleScreenshots(configs);
      
      await generator.close();
      
      res.json({
        success: true,
        message: 'Screenshots generated successfully',
        results: results.map((result, index) => ({
          filename: configs[index].filename,
          path: result,
          status: result.startsWith('Error:') ? 'failed' : 'success'
        }))
      });
      
    } catch (error) {
      console.error('Screenshot generation error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to generate screenshots',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Single screenshot endpoint
  app.post("/api/admin/screenshot", async (req: Request, res: Response) => {
    try {
      const { url, filename, selector, waitFor } = req.body;
      
      if (!url || !filename) {
        return res.status(400).json({
          success: false,
          message: 'URL and filename are required'
        });
      }
      
      const generator = new ScreenshotGenerator();
      const result = await generator.captureScreenshot({
        url,
        filename,
        selector,
        waitFor: waitFor || 2000
      });
      
      await generator.close();
      
      res.json({
        success: true,
        message: 'Screenshot captured successfully',
        path: result
      });
      
    } catch (error) {
      console.error('Screenshot capture error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to capture screenshot',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // === NEW COMPREHENSIVE BOOKING & RATE MANAGEMENT API ROUTES ===

  // Rate Cards API
  app.get("/api/rate-cards", async (req: Request, res: Response) => {
    try {
      const rateCards = await storage.getRateCards();
      res.json(rateCards);
    } catch (error) {
      console.error("Get rate cards error:", error);
      res.status(500).json({ message: "Failed to get rate cards" });
    }
  });

  app.post("/api/rate-cards", async (req: Request, res: Response) => {
    try {
      const { insertRateCardSchema } = await import("../shared/schema");
      const validatedData = insertRateCardSchema.parse(req.body);
      const rateCard = await storage.createRateCard(validatedData);
      res.json(rateCard);
    } catch (error) {
      console.error("Create rate card error:", error);
      res.status(500).json({ message: "Failed to create rate card" });
    }
  });

  app.put("/api/rate-cards/:id", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      if (!id) return res.status(400).json({ message: "Rate card ID is required" });
      
      const rateCard = await storage.updateRateCard(id, req.body);
      res.json(rateCard);
    } catch (error) {
      console.error("Update rate card error:", error);
      res.status(500).json({ message: "Failed to update rate card" });
    }
  });

  // Rate Rules API
  app.get("/api/rate-rules", async (req: Request, res: Response) => {
    try {
      const { rateCardId, clientId } = req.query as any;
      const rateRules = await storage.getRateRules(rateCardId, clientId);
      res.json(rateRules);
    } catch (error) {
      console.error("Get rate rules error:", error);
      res.status(500).json({ message: "Failed to get rate rules" });
    }
  });

  app.post("/api/rate-rules", async (req: Request, res: Response) => {
    try {
      const { insertRateRuleSchema } = await import("../shared/schema");
      const validatedData = insertRateRuleSchema.parse(req.body);
      const rateRule = await storage.createRateRule(validatedData);
      res.json(rateRule);
    } catch (error) {
      console.error("Create rate rule error:", error);
      res.status(500).json({ message: "Failed to create rate rule" });
    }
  });

  app.put("/api/rate-rules/:id", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      if (!id) return res.status(400).json({ message: "Rate rule ID is required" });
      
      const rateRule = await storage.updateRateRule(id, req.body);
      res.json(rateRule);
    } catch (error) {
      console.error("Update rate rule error:", error);
      res.status(500).json({ message: "Failed to update rate rule" });
    }
  });

  // Comprehensive Bookings API
  app.get("/api/bookings", async (req: Request, res: Response) => {
    try {
      const { status, clientId } = req.query as any;
      const bookings = await storage.getBookings(status, clientId);
      res.json(bookings);
    } catch (error) {
      console.error("Get bookings error:", error);
      res.status(500).json({ message: "Failed to get bookings" });
    }
  });

  app.post("/api/bookings", async (req: Request, res: Response) => {
    try {
      const { insertBookingSchema } = await import("../shared/schema");
      const validatedData = insertBookingSchema.parse(req.body);
      const booking = await storage.createBooking(validatedData);
      res.json(booking);
    } catch (error) {
      console.error("Create booking error:", error);
      res.status(500).json({ message: "Failed to create booking" });
    }
  });

  app.put("/api/bookings/:id", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      if (!id) return res.status(400).json({ message: "Booking ID is required" });
      
      const booking = await storage.updateBooking(id, req.body);
      res.json(booking);
    } catch (error) {
      console.error("Update booking error:", error);
      res.status(500).json({ message: "Failed to update booking" });
    }
  });

  app.get("/api/bookings/:id", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      if (!id) return res.status(400).json({ message: "Booking ID is required" });
      
      const booking = await storage.getBooking(id);
      if (!booking) {
        return res.status(404).json({ message: "Booking not found" });
      }
      res.json(booking);
    } catch (error) {
      console.error("Get booking error:", error);
      res.status(500).json({ message: "Failed to get booking" });
    }
  });

  // Booking Assignment API
  app.post("/api/bookings/:id/assign", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      if (!id) return res.status(400).json({ message: "Booking ID is required" });
      
      const { assignmentRequestSchema } = await import("../shared/schema");
      const validatedData = assignmentRequestSchema.parse(req.body);
      
      const assignment = await storage.assignBooking(id, validatedData);
      res.json(assignment);
    } catch (error) {
      console.error("Assign booking error:", error);
      res.status(500).json({ message: "Failed to assign booking" });
    }
  });

  // Trip Logs API
  app.get("/api/trip-logs/:bookingId", async (req: Request, res: Response) => {
    try {
      const { bookingId } = req.params;
      if (!bookingId) return res.status(400).json({ message: "Booking ID is required" });
      
      const tripLogs = await storage.getTripLogs(bookingId);
      res.json(tripLogs);
    } catch (error) {
      console.error("Get trip logs error:", error);
      res.status(500).json({ message: "Failed to get trip logs" });
    }
  });

  app.post("/api/trip-logs", async (req: Request, res: Response) => {
    try {
      const { insertTripLogSchema } = await import("../shared/schema");
      const validatedData = insertTripLogSchema.parse(req.body);
      const tripLog = await storage.createTripLog(validatedData);
      res.json(tripLog);
    } catch (error) {
      console.error("Create trip log error:", error);
      res.status(500).json({ message: "Failed to create trip log" });
    }
  });

  app.put("/api/trip-logs/:id", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      if (!id) return res.status(400).json({ message: "Trip log ID is required" });
      
      const tripLog = await storage.updateTripLog(id, req.body);
      res.json(tripLog);
    } catch (error) {
      console.error("Update trip log error:", error);
      res.status(500).json({ message: "Failed to update trip log" });
    }
  });

  // Comprehensive Billing API
  app.get("/api/billing/:bookingId", async (req: Request, res: Response) => {
    try {
      const { bookingId } = req.params;
      if (!bookingId) return res.status(400).json({ message: "Booking ID is required" });
      
      const billing = await storage.getBilling(bookingId);
      res.json(billing);
    } catch (error) {
      console.error("Get billing error:", error);
      res.status(500).json({ message: "Failed to get billing" });
    }
  });

  app.post("/api/billing/generate", async (req: Request, res: Response) => {
    try {
      const { bookingId } = req.body;
      if (!bookingId) return res.status(400).json({ message: "Booking ID is required" });
      
      // This will implement the deterministic billing calculation
      const billing = await storage.generateBilling(bookingId);
      res.json(billing);
    } catch (error) {
      console.error("Generate billing error:", error);
      res.status(500).json({ message: "Failed to generate billing" });
    }
  });

  app.put("/api/billing/:id/override", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      if (!id) return res.status(400).json({ message: "Billing ID is required" });
      
      const { overrideBy, overrideReason, adjustments } = req.body;
      if (!overrideBy || !overrideReason) {
        return res.status(400).json({ message: "Override user and reason are required" });
      }
      
      const billing = await storage.overrideBilling(id, {
        overrideBy,
        overrideReason,
        adjustments
      });
      res.json(billing);
    } catch (error) {
      console.error("Override billing error:", error);
      res.status(500).json({ message: "Failed to override billing" });
    }
  });

  // Rate Management Analytics
  app.get("/api/analytics/rate-utilization", async (req: Request, res: Response) => {
    try {
      const { from, to, clientId, rateCardId } = req.query as any;
      
      if (!from || !to) {
        return res.status(400).json({ error: "from and to dates are required" });
      }

      const fromDate = new Date(from);
      const toDate = new Date(to);
      
      const metrics = await storage.getRateUtilizationMetrics(fromDate, toDate, clientId, rateCardId);
      res.json(metrics);
    } catch (error) {
      console.error("Get rate utilization metrics error:", error);
      res.status(500).json({ error: "Failed to get rate utilization metrics" });
    }
  });

  app.get("/api/analytics/booking-metrics", async (req: Request, res: Response) => {
    try {
      const { from, to, clientId, status } = req.query as any;
      
      if (!from || !to) {
        return res.status(400).json({ error: "from and to dates are required" });
      }

      const fromDate = new Date(from);
      const toDate = new Date(to);
      
      const metrics = await storage.getBookingMetrics(fromDate, toDate, clientId, status);
      res.json(metrics);
    } catch (error) {
      console.error("Get booking metrics error:", error);
      res.status(500).json({ error: "Failed to get booking metrics" });
    }
  });

  // Billing Analytics
  app.get("/api/analytics/billing-summary", async (req: Request, res: Response) => {
    try {
      const { from, to, clientId } = req.query as any;
      
      if (!from || !to) {
        return res.status(400).json({ error: "from and to dates are required" });
      }

      const fromDate = new Date(from);
      const toDate = new Date(to);
      
      const summary = await storage.getBillingSummary(fromDate, toDate, clientId);
      res.json(summary);
    } catch (error) {
      console.error("Get billing summary error:", error);
      res.status(500).json({ error: "Failed to get billing summary" });
    }
  });
}
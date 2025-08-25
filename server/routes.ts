import express, { type Request, type Response } from "express";
import { storage } from "./storage";
import { parseExcelFile } from "./excel-utils";
import { generateAuthToken, validateAuthToken, revokeAuthToken } from "./token-auth";
import bcrypt from "bcryptjs";

export function registerRoutes(app: express.Application) {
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
        permissions: user.permissions || []
      });

      res.json({
        success: true,
        token,
        user: {
          id: user.id,
          username: user.username,
          role: user.role,
          permissions: user.permissions || []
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
  // Import Wizard API Routes
  app.post("/api/import/parse", async (req: Request, res: Response) => {
    try {
      const { fileUrl, fileName, type } = req.body;
      
      // Download file from object storage
      const response = await fetch(fileUrl);
      const buffer = Buffer.from(await response.arrayBuffer());
      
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
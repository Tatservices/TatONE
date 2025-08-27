// Safe Action Executor - Preview + Confirm workflow with audit trail
import { Intent, ExecutionResult } from './intents';
import express from 'express';

// Audit trail interface
interface AuditEntry {
  timestamp: string;
  userId: string;
  intent: Intent;
  preview: any;
  confirmed: boolean;
  result?: ExecutionResult;
  ip?: string | undefined;
  userAgent?: string | undefined;
}

// In-memory audit log (in production, this should be a database)
const auditLog: AuditEntry[] = [];

// Preview generator for different intent types
export async function generatePreview(intent: Intent): Promise<any> {
  switch (intent.kind) {
    case "CREATE_BOOKING":
      return {
        type: "booking_preview",
        summary: `New ${intent.vehicleType} booking for ${intent.company}`,
        details: {
          customer: `${intent.customerName} (${intent.phone})`,
          datetime: intent.datetimeIST,
          route: `${intent.route.pickup} → ${intent.route.drop}`,
          vehicle: `${intent.vehicleType} (${intent.ac ? 'AC' : 'Non-AC'})`,
          booking_type: intent.bookingType,
          estimated_cost: calculateEstimatedCost(intent)
        },
        actions: [
          "Create booking record",
          "Generate booking ID", 
          "Send SMS to customer",
          "Trigger vendor assignment workflow"
        ],
        warnings: checkBookingWarnings(intent)
      };
      
    case "ASSIGN_DRIVER":
      return {
        type: "assignment_preview",
        summary: `Assign driver to booking ${intent.bookingId}`,
        details: {
          booking_id: intent.bookingId,
          driver: intent.driverName || intent.driverId,
          vehicle: intent.vehicleNumber || intent.vehicleId,
          vendor: intent.vendorId
        },
        actions: [
          "Update booking with driver details",
          "Send notification to driver",
          "Send customer SMS with driver info",
          "Update booking status to 'Assigned'"
        ],
        warnings: checkAssignmentWarnings(intent)
      };
      
    case "CLOSE_TRIP":
      const calculatedBill = calculateTripBill(intent);
      return {
        type: "trip_closure_preview", 
        summary: `Close trip ${intent.bookingId}`,
        details: {
          booking_id: intent.bookingId,
          duration: calculateDuration(intent.openTime, intent.closeTime),
          distance: intent.closeKm - intent.openKm,
          toll_parking: (intent.toll || 0) + (intent.parking || 0),
          extra_charges: intent.extraCharges || 0
        },
        billing: calculatedBill,
        actions: [
          "Update trip with final readings",
          "Calculate final bill amount",
          "Generate invoice",
          "Send completion SMS to customer",
          "Update booking status to 'Completed'"
        ],
        warnings: checkTripWarnings(intent)
      };
      
    case "GENERATE_BILL":
      return {
        type: "billing_preview",
        summary: `${intent.dryRun ? 'Preview' : 'Generate'} bill for ${intent.bookingId}`,
        details: {
          booking_id: intent.bookingId,
          dry_run: intent.dryRun
        },
        actions: intent.dryRun ? [
          "Calculate bill components",
          "Show billing breakdown",
          "Validate business rules"
        ] : [
          "Generate final invoice",
          "Update billing status",
          "Send invoice to client",
          "Create accounting entry"
        ]
      };
      
    case "CREATE_ENQUIRY":
      return {
        type: "enquiry_preview",
        summary: `New enquiry from ${intent.company}`,
        details: {
          company: intent.company,
          contact: `${intent.contactPerson} (${intent.phone})`,
          service: intent.serviceCategory,
          requirements: intent.requirements,
          budget: intent.expectedBudget
        },
        actions: [
          "Create enquiry record",
          "Generate enquiry ID",
          "Send acknowledgment email",
          "Assign to sales team",
          "Schedule follow-up"
        ]
      };
      
    case "CREATE_SERVICE_TICKET":
      return {
        type: "ticket_preview",
        summary: `New ${intent.priority} priority ticket`,
        details: {
          client: intent.clientId,
          title: intent.title,
          description: intent.description,
          priority: intent.priority,
          service: intent.serviceCategory,
          assigned_to: intent.assignedTo
        },
        actions: [
          "Create service ticket",
          "Generate ticket ID",
          "Set SLA timers",
          "Notify assigned team",
          "Send confirmation to client"
        ],
        sla: calculateSLA(intent.priority)
      };
      
    default:
      return {
        type: "generic_preview",
        summary: `Execute ${intent.kind}`,
        details: intent,
        actions: ["Execute the requested action"]
      };
  }
}

// Safe execution with preview + confirm pattern
export async function execute(
  intent: Intent, 
  userId: string,
  req?: express.Request,
  previewOnly: boolean = true
): Promise<{ preview: any; confirm?: (approved: boolean) => Promise<ExecutionResult> }> {
  
  const preview = await generatePreview(intent);
  
  // Log the preview generation
  const auditEntry: AuditEntry = {
    timestamp: new Date().toISOString(),
    userId,
    intent,
    preview,
    confirmed: false,
    ip: req?.ip,
    userAgent: req?.get('User-Agent')
  };
  
  auditLog.push(auditEntry);
  
  if (previewOnly) {
    return { preview };
  }
  
  return {
    preview,
    confirm: async (approved: boolean) => {
      auditEntry.confirmed = approved;
      
      if (!approved) {
        auditEntry.result = { success: false, error: "User cancelled action", message: "Action was cancelled by user" };
        return auditEntry.result;
      }
      
      // Execute the actual action
      const result = await executeAction(intent);
      auditEntry.result = result;
      
      return result;
    }
  };
}

// Actual execution logic (calls real APIs)
async function executeAction(intent: Intent): Promise<ExecutionResult> {
  try {
    switch (intent.kind) {
      case "CREATE_BOOKING":
        // Simulate API call to create booking
        const bookingId = generateBookingId();
        return {
          success: true,
          result: { bookingId, status: "created" },
          redirect: `/car-rentals?booking=${bookingId}`,
          message: `Booking ${bookingId} created successfully`
        };
        
      case "ASSIGN_DRIVER":
        // Simulate driver assignment
        return {
          success: true,
          result: { bookingId: intent.bookingId, status: "assigned" },
          redirect: `/car-rentals?booking=${intent.bookingId}`,
          message: `Driver assigned to booking ${intent.bookingId}`
        };
        
      case "CLOSE_TRIP":
        // Simulate trip closure
        const finalAmount = calculateTripBill(intent).total;
        return {
          success: true,
          result: { bookingId: intent.bookingId, finalAmount, status: "completed" },
          redirect: `/car-rentals?booking=${intent.bookingId}`,
          message: `Trip ${intent.bookingId} closed. Final amount: ₹${finalAmount}`
        };
        
      case "GENERATE_BILL":
        if (intent.dryRun) {
          return {
            success: true,
            result: { bookingId: intent.bookingId, preview: true },
            message: "Bill preview generated successfully"
          };
        } else {
          return {
            success: true,
            result: { bookingId: intent.bookingId, invoiceId: `INV-${Date.now()}` },
            redirect: `/billing?invoice=${intent.bookingId}`,
            message: "Invoice generated successfully"
          };
        }
        
      case "CREATE_ENQUIRY":
        const enquiryId = generateEnquiryId();
        return {
          success: true,
          result: { enquiryId, status: "created" },
          redirect: `/enquiries?enquiry=${enquiryId}`,
          message: `Enquiry ${enquiryId} created successfully`
        };
        
      case "CREATE_SERVICE_TICKET":
        const ticketId = generateTicketId();
        return {
          success: true,
          result: { ticketId, status: "created", priority: intent.priority },
          redirect: `/service-tickets?ticket=${ticketId}`,
          message: `Service ticket ${ticketId} created successfully`
        };
        
      default:
        return {
          success: false,
          error: `Execution not implemented for intent type: ${intent.kind}`,
          message: "This action is not yet supported"
        };
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error occurred",
      retry: true,
      message: "Failed to execute action. Please try again."
    };
  }
}

// Helper functions
function calculateEstimatedCost(intent: Intent & { kind: "CREATE_BOOKING" }): number {
  // Basic cost calculation based on booking type and vehicle
  const baseRates: Record<string, number> = {
    'H4_SEDAN': 1200, 'H8_SEDAN': 2400, 'H12_SEDAN': 3600,
    'H4_SUV': 1600, 'H8_SUV': 3200, 'H12_SUV': 4800,
    'H4_CRYSTA': 2000, 'H8_CRYSTA': 4000, 'H12_CRYSTA': 6000
  };
  
  const key = `${intent.bookingType}_${intent.vehicleType}`;
  return baseRates[key] || 2000;
}

function checkBookingWarnings(intent: Intent & { kind: "CREATE_BOOKING" }): string[] {
  const warnings: string[] = [];
  
  const bookingTime = new Date(intent.datetimeIST);
  const now = new Date();
  
  if (bookingTime.getTime() - now.getTime() < 30 * 60 * 1000) {
    warnings.push("Booking is within 30 minutes - check vendor availability");
  }
  
  const hour = bookingTime.getHours();
  if (hour < 6 || hour > 22) {
    warnings.push("Night hours booking - night allowance will apply");
  }
  
  return warnings;
}

function checkAssignmentWarnings(intent: Intent & { kind: "ASSIGN_DRIVER" }): string[] {
  const warnings: string[] = [];
  // Add logic to check driver availability, vehicle status, etc.
  return warnings;
}

function checkTripWarnings(intent: Intent & { kind: "CLOSE_TRIP" }): string[] {
  const warnings: string[] = [];
  
  const distance = intent.closeKm - intent.openKm;
  if (distance > 500) {
    warnings.push("High distance trip - verify readings");
  }
  
  if (intent.extraCharges && intent.extraCharges > 1000) {
    warnings.push("High extra charges - approval may be required");
  }
  
  return warnings;
}

function calculateTripBill(intent: Intent & { kind: "CLOSE_TRIP" }): any {
  const distance = intent.closeKm - intent.openKm;
  const baseAmount = 2400; // Default H8 rate
  const extraCharges = (intent.toll || 0) + (intent.parking || 0) + (intent.extraCharges || 0);
  
  return {
    base_amount: baseAmount,
    distance_km: distance,
    extra_charges: extraCharges,
    total: baseAmount + extraCharges
  };
}

function calculateDuration(startTime: string, endTime: string): string {
  // Simple duration calculation
  return "8 hours 30 minutes"; // Placeholder
}

function calculateSLA(priority: string): string {
  const slaMap: Record<string, string> = {
    'LOW': '24 hours',
    'MEDIUM': '8 hours',
    'HIGH': '4 hours',
    'CRITICAL': '1 hour'
  };
  return slaMap[priority] || '24 hours';
}

function generateBookingId(): string {
  const now = new Date();
  const date = now.getDate().toString().padStart(2, '0');
  const month = (now.getMonth() + 1).toString().padStart(2, '0');
  const year = now.getFullYear().toString().slice(-2);
  const sequence = Math.floor(Math.random() * 900) + 100;
  return `${date}${month}${year}T${sequence}`;
}

function generateEnquiryId(): string {
  return `ENQ${Date.now().toString().slice(-8)}`;
}

function generateTicketId(): string {
  return `TKT${Date.now().toString().slice(-8)}`;
}

// Get audit trail
export function getAuditTrail(userId?: string, limit: number = 50): AuditEntry[] {
  let filtered = auditLog;
  
  if (userId) {
    filtered = auditLog.filter(entry => entry.userId === userId);
  }
  
  return filtered
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, limit);
}

// Clear audit trail (admin only)
export function clearAuditTrail(): void {
  auditLog.length = 0;
}
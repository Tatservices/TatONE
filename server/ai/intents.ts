// AI Intent System for TatONE Copilot
// Structured intents that the AI can understand and execute safely

export type VehicleType =
  | "HATCHBACK" | "SEDAN" | "SUV" | "CRYSTA"
  | "TEMPO_TRAVELLER" | "MINI_BUS" | "BUS" | "ETS" | "CUSTOM";

export type BookingType =
  | "H4" | "H8" | "H12"
  | "AIR_PICK" | "AIR_DROP"
  | "OUTSTATION" | "ETS_ADHOC" | "ETS_PND"
  | "CUSTOM";

export type ServiceType =
  | "FACILITY_MANAGEMENT" | "HOUSEKEEPING" | "SECURITY" 
  | "TRANSPORTATION" | "CATERING" | "MAINTENANCE";

export type Priority = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
export type Status = "PENDING" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED" | "CONFIRMED";

export type Intent =
  | { kind: "CREATE_BOOKING"
      , company: string
      , customerName: string
      , phone: string
      , email?: string
      , datetimeIST: string
      , vehicleType: VehicleType
      , route: { pickup: string, drop: string }
      , bookingType: BookingType
      , ac: boolean
      , specialRequirements?: string }
  | { kind: "ASSIGN_DRIVER"
      , bookingId: string
      , driverId?: string
      , driverName?: string
      , vehicleId?: string
      , vehicleNumber?: string
      , vendorId?: string }
  | { kind: "CLOSE_TRIP"
      , bookingId: string
      , openKm: number
      , closeKm: number
      , openTime: string
      , closeTime: string
      , actualPickup?: string
      , actualDrop?: string
      , toll?: number
      , parking?: number
      , extraCharges?: number
      , extraChargesReason?: string }
  | { kind: "GENERATE_BILL"
      , bookingId: string
      , dryRun: boolean }
  | { kind: "CREATE_ENQUIRY"
      , company: string
      , contactPerson: string
      , phone: string
      , email?: string
      , address?: string
      , serviceCategory: ServiceType
      , subCategory?: string
      , requirements: string
      , expectedBudget?: number }
  | { kind: "CREATE_SERVICE_TICKET"
      , clientId: string
      , title: string
      , description: string
      , priority: Priority
      , serviceCategory: ServiceType
      , assignedTo?: string }
  | { kind: "UPDATE_STATUS"
      , recordId: string
      , recordType: "BOOKING" | "ENQUIRY" | "TICKET"
      , newStatus: Status
      , notes?: string }
  | { kind: "SEARCH_RECORDS"
      , recordType: "BOOKINGS" | "ENQUIRIES" | "CLIENTS" | "TICKETS" | "PARTNERS"
      , filters: Record<string, any>
      , dateRange?: { from: string, to: string } };

export type SlotDefinition = {
  field: string;
  prompt: string;
  required: boolean;
  type: "string" | "number" | "boolean" | "date" | "enum";
  options?: string[];
  validation?: string;
};

export type IntentResult =
  | { ok: true; intent: Intent; confidence: number; explanation: string; preview?: any }
  | { ok: false; needs: SlotDefinition[]; confidence: number; explanation: string; partialIntent?: Partial<Intent> };

export type ExecutionResult =
  | { success: true; result: any; redirect?: string; message: string }
  | { success: false; error: string; retry?: boolean; message: string };

// Slot definitions for each intent type
export const INTENT_SLOTS: Record<string, SlotDefinition[]> = {
  CREATE_BOOKING: [
    { field: "company", prompt: "Which company is this booking for?", required: true, type: "string" },
    { field: "customerName", prompt: "Customer name for the booking?", required: true, type: "string" },
    { field: "phone", prompt: "Customer phone number?", required: true, type: "string", validation: "phone" },
    { field: "datetimeIST", prompt: "Date and time (IST)?", required: true, type: "date" },
    { field: "pickup", prompt: "Pickup location?", required: true, type: "string" },
    { field: "drop", prompt: "Drop location?", required: true, type: "string" },
    { field: "vehicleType", prompt: "Vehicle type?", required: true, type: "enum", options: ["HATCHBACK", "SEDAN", "SUV", "CRYSTA", "TEMPO_TRAVELLER", "MINI_BUS", "BUS", "ETS"] },
    { field: "bookingType", prompt: "Booking type?", required: true, type: "enum", options: ["H4", "H8", "H12", "AIR_PICK", "AIR_DROP", "OUTSTATION", "ETS_ADHOC", "ETS_PND"] },
    { field: "ac", prompt: "AC or Non-AC?", required: true, type: "boolean" }
  ],
  ASSIGN_DRIVER: [
    { field: "bookingId", prompt: "Booking ID to assign?", required: true, type: "string" },
    { field: "driverName", prompt: "Driver name?", required: false, type: "string" },
    { field: "vehicleNumber", prompt: "Vehicle registration number?", required: false, type: "string" }
  ],
  CLOSE_TRIP: [
    { field: "bookingId", prompt: "Booking ID to close?", required: true, type: "string" },
    { field: "openKm", prompt: "Starting KM reading?", required: true, type: "number" },
    { field: "closeKm", prompt: "Ending KM reading?", required: true, type: "number" },
    { field: "openTime", prompt: "Trip start time?", required: true, type: "date" },
    { field: "closeTime", prompt: "Trip end time?", required: true, type: "date" }
  ],
  CREATE_ENQUIRY: [
    { field: "company", prompt: "Company name?", required: true, type: "string" },
    { field: "contactPerson", prompt: "Contact person name?", required: true, type: "string" },
    { field: "phone", prompt: "Phone number?", required: true, type: "string", validation: "phone" },
    { field: "serviceCategory", prompt: "Service category?", required: true, type: "enum", options: ["FACILITY_MANAGEMENT", "HOUSEKEEPING", "SECURITY", "TRANSPORTATION", "CATERING"] },
    { field: "requirements", prompt: "Service requirements?", required: true, type: "string" }
  ],
  CREATE_SERVICE_TICKET: [
    { field: "clientId", prompt: "Client ID?", required: true, type: "string" },
    { field: "title", prompt: "Ticket title?", required: true, type: "string" },
    { field: "description", prompt: "Issue description?", required: true, type: "string" },
    { field: "priority", prompt: "Priority level?", required: true, type: "enum", options: ["LOW", "MEDIUM", "HIGH", "CRITICAL"] },
    { field: "serviceCategory", prompt: "Service category?", required: true, type: "enum", options: ["FACILITY_MANAGEMENT", "HOUSEKEEPING", "SECURITY", "TRANSPORTATION", "CATERING", "MAINTENANCE"] }
  ]
};
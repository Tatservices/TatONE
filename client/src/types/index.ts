export interface DashboardStats {
  totalEnquiries: number;
  activeClients: number;
  activePartners: number;
  openTickets: number;
  monthlyRevenue: number;
  profitMargin: number;
  activeClientsRevenue: number;
}

export interface ServiceCategory {
  category: string;
  subCategory: string;
}

export const SERVICE_CATEGORIES = {
  "Technical Services": [
    "HVAC Maintenance",
    "Electrical Services",
    "Plumbing Services",
    "Generator Maintenance"
  ],
  "Soft & Support Services": [
    "Cleaning Services",
    "Housekeeping",
    "Pantry Services",
    "Reception Services"
  ],
  "Safety & Security": [
    "Security Guards",
    "CCTV Monitoring",
    "Fire Safety",
    "Access Control"
  ],
  "Specialized Services": [
    "Event Management",
    "Landscaping",
    "Pest Control",
    "Waste Management"
  ],
  "Corporate Transport": [
    "Employee Transport",
    "Executive Transport",
    "Logistics Services"
  ],
  "Corporate Gifting": [
    "Promotional Items",
    "Festival Gifts",
    "Corporate Branding"
  ]
} as const;

export const ENQUIRY_MODES = [
  "Referral",
  "Email", 
  "Lead Followup",
  "Call"
] as const;

export const ENQUIRY_STATUSES = [
  "pending",
  "follow-up", 
  "converted",
  "rejected"
] as const;

export const BILLING_CYCLES = [
  "Immediate",
  "Per Service",
  "Weekly", 
  "15 Days",
  "Monthly (1-30)",
  "Monthly (26-25)"
] as const;

export const BILLING_TYPES = [
  "Contract",
  "Fixed",
  "Per Service",
  "On time"
] as const;

export const VEHICLE_TYPES = [
  "sedan",
  "suv", 
  "hatchback",
  "luxury",
  "tempo-traveller"
] as const;

export const BOOKING_TYPES = [
  "one-way",
  "round-trip",
  "hourly",
  "daily"
] as const;

export const TICKET_PRIORITIES = [
  "low",
  "medium",
  "high",
  "critical"
] as const;

export const TICKET_STATUSES = [
  "open",
  "in-progress",
  "resolved",
  "closed"
] as const;

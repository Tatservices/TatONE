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
  "Technical Engineering": [
    "Electrical Systems Management",
    "Power Generation Solutions",
    "HVAC Systems",
    "Fire Protection Systems",
    "Building Management Systems",
    "Water Treatment Solutions",
    "Renewable Energy Systems"
  ],
  "Security & Safety Services": [
    "Integrated Security Solutions",
    "Risk Management",
    "Parking Management",
    "Visitor Management"
  ],
  "Facility Support Services": [
    "Professional Housekeeping",
    "Facade & Window Cleaning",
    "Integrated Pest Management",
    "Landscaping & Horticulture",
    "Waste Management"
  ],
  "Corporate Transportation Services": [
    "Employee Transportation",
    "Executive Transport",
    "Shuttle Services",
    "Car Rental & Airport Transfer Services",
    "Event Transportation",
    "Custom Travel Solutions"
  ],
  "Specialized Solutions": [
    "Common Area Maintenance",
    "Annual Maintenance Contracts",
    "Planned Shutdowns",
    "Inventory management and procurement of consumables",
    "Customer Relations Support - liaison services",
    "Event Management"
  ],
  "Corporate Gifting Solutions": [
    "Employee Welcome Packages",
    "Corporate Branding Solutions",
    "Sustainable Gift Options",
    "Client Appreciation Gifts",
    "Seasonal Gifting Programs",
    "Custom Packaging Solutions"
  ]
} as const;

// Car Rental Service Types (updated to booking types)
export const CAR_RENTAL_SERVICE_TYPES = [
  "Select Service",
  "Local Booking",
  "Outstation Booking", 
  "Airport Pickup",
  "Airport Drop",
  "Airport Escort",
  "4 Hrs / 80 Km",
  "8 Hrs / 80 Km", 
  "12 Hrs / 120 Km",
  "ETS",
  "ETS - Ex",
  "Custom Entry"
] as const;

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
  "Hatchback",
  "Sedan",
  "SUV",
  "Crysta", 
  "Premium Cars",
  "Tempo Traveller",
  "Bus 20",
  "Bus 24",
  "Bus 28", 
  "Bus 32",
  "Bus 36",
  "Bus 42"
] as const;

export const AC_OPTIONS = [
  "AC",
  "Non-AC"
] as const;

export const BOOKING_TYPES = [
  "Hourly 4hrs-40kms",
  "Hourly 8hrs-80kms", 
  "Hourly 12hrs-120kms",
  "Airport Pickup",
  "Airport Transfer",
  "Round Trip",
  "Package",
  "Outstation",
  "Custom"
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

export const RENTAL_STATUSES = [
  "pending",
  "assigned", 
  "confirmed",
  "cancelled"
] as const;

import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(amount: number | null | undefined): string {
  // Handle null, undefined, or NaN values
  if (amount == null || isNaN(Number(amount))) {
    return '₹0';
  }
  
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(amount));
}

export function formatDate(date: string | Date): string {
  return new Intl.DateTimeFormat('en-IN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: 'Asia/Kolkata',
  }).format(new Date(date));
}

export function formatTime(date: string | Date | null): string {
  if (!date) return 'N/A';
  return new Intl.DateTimeFormat('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZone: 'Asia/Kolkata',
  }).format(new Date(date));
}

export function getCurrentISTTime(): string {
  return new Intl.DateTimeFormat('en-IN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZone: 'Asia/Kolkata',
  }).format(new Date());
}

export function formatDateTime(date: string | Date | null): string {
  if (!date) return 'N/A';
  return new Intl.DateTimeFormat('en-IN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Kolkata',
  }).format(new Date(date));
}

export function generateBookingId(): string {
  const now = new Date();
  const date = now.getDate().toString().padStart(2, '0');
  const month = (now.getMonth() + 1).toString().padStart(2, '0');
  const year = now.getFullYear().toString().slice(-2);
  const sequence = Math.floor(Math.random() * 900) + 100;
  return `${date}${month}${year}T${sequence}`;
}

export function generateClientId(companyName: string): string {
  const prefix = companyName.substring(0, 3).toUpperCase();
  const timestamp = Date.now().toString().slice(-6);
  return `${prefix}${timestamp}`;
}

export function generateTicketId(): string {
  const year = new Date().getFullYear();
  const timestamp = Date.now().toString().slice(-4);
  return `ST-${year}-${timestamp}`;
}

export function generateVendorId(companyName: string): string {
  const prefix = companyName.substring(0, 3).toUpperCase();
  const timestamp = Date.now().toString().slice(-6);
  return `${prefix}${timestamp}`;
}

export function getStatusColor(status: string): string {
  switch (status.toLowerCase()) {
    case 'active':
    case 'converted':
    case 'completed':
    case 'resolved':
    case 'confirmed':
      return 'tat-status-active';
    case 'pending':
    case 'on hold':
    case 'contract review':
      return 'tat-status-pending';
    case 'follow-up':
    case 'follow up':
    case 'in-progress':
      return 'tat-status-follow-up';
    case 'rejected':
    case 'cancelled':
      return 'tat-status-rejected';
    default:
      return 'tat-status-pending';
  }
}

export function copyToClipboard(text: string): Promise<void> {
  return navigator.clipboard.writeText(text);
}

export function generateCustomerMessage(data: {
  customerName: string;
  bookingId: string;
  bookingType: string;
  dateTime: string;
  vehicleType: string;
  pickupLocation: string;
  pickupLocationMap?: string;
  dropLocation: string;
  vehicleRegNo: string;
  driverName: string;
  driverMobile: string;
  companyName?: string;
}): string {
  const companyInfo = data.companyName ? ` (${data.companyName})` : '';
  const mapInfo = data.pickupLocationMap ? `\n• Pickup Map: ${data.pickupLocationMap}` : '';
  return `Greeting from TatGO✨

TatGO✨ Booking Confirmed ✅

Dear ${data.customerName}${companyInfo},

Your cab booking has been confirmed.

🚕 Trip Details
• Booking ID: ${data.bookingId}
• Vehicle: ${data.vehicleType} (${data.vehicleRegNo})
• Date/Time: ${data.dateTime}
• Route: ${data.pickupLocation} → ${data.dropLocation}${mapInfo}

👨‍✈️ Driver Information
• Name: ${data.driverName}
• Mobile: +91 ${data.driverMobile}

For any support, contact:
+91 9886852952

TAT IFM Services
"Where Excellence Meets Reliability"`;
}

export function generateDriverMessage(data: {
  companyName: string;
  customerName: string;
  customerPhone: string;
  bookingId: string;
  bookingType: string;
  dateTime: string;
  vehicleType: string;
  pickupLocation: string;
  pickupLocationMap?: string;
  dropLocation: string;
}): string {
  const mapInfo = data.pickupLocationMap ? `\n• Pickup Map: ${data.pickupLocationMap}` : '';
  return `Greeting from TatGO✨

New Trip Assignment 🚗

Dear Driver,

You have been assigned a new trip.

👥 Customer Details
• Company: ${data.companyName}
• Name: ${data.customerName}
• Mobile: +91 ${data.customerPhone}

🚕 Trip Information
• Booking ID: ${data.bookingId}
• Service Type: ${data.bookingType}
• Vehicle: ${data.vehicleType}
• Date/Time: ${data.dateTime}
• Route: ${data.pickupLocation} → ${data.dropLocation}${mapInfo}

For support or assistance:
+91 9886852952

TatGO✨ Services
"Delivering Excellence in Every Journey"`;
}

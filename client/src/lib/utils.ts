import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(date: string | Date): string {
  return new Intl.DateTimeFormat('en-IN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(date));
}

export function formatDateTime(date: string | Date | null): string {
  if (!date) return 'N/A';
  return new Intl.DateTimeFormat('en-IN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(date));
}

export function generateBookingId(): string {
  const prefix = 'CR-';
  const randomNum = Math.floor(1000000 + Math.random() * 9000000);
  return prefix + randomNum;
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
  dropLocation: string;
  vehicleRegNo: string;
  driverName: string;
  driverMobile: string;
}): string {
  return `Greeting from TAT Services
Please note your Booking details
Dear ${data.customerName}
Booking Id: ${data.bookingId}
Booking Type: ${data.bookingType}
Date & Time: ${data.dateTime}
Cab Type: ${data.vehicleType}
Pickup Location: ${data.pickupLocation}
Drop Location: ${data.dropLocation}
Vehicle Reg No: ${data.vehicleRegNo}
Driver Name: ${data.driverName}
Mob No: ${data.driverMobile}

Please feel free to reach us on 9886852952 for further assistance or issues`;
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
  dropLocation: string;
}): string {
  return `Greeting from TAT Services
Please note your Trip Booking details
Company Name: ${data.companyName}
Customer Name: ${data.customerName}
Customer Phone: ${data.customerPhone}
Booking Id: ${data.bookingId}
Booking Type: ${data.bookingType}
Date & Time: ${data.dateTime}
Cab Type: ${data.vehicleType}
Pickup Location: ${data.pickupLocation}
Drop Location: ${data.dropLocation}

Call for any support or information on 9886852952`;
}

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { CarRental } from "@shared/schema";

// Utility function to copy to clipboard
const copyToClipboard = async (text: string): Promise<void> => {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
  } else {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    document.execCommand('copy');
    document.body.removeChild(textArea);
  }
};

// Generate customer message with actual booking data
export const generateCustomerMessage = (booking: CarRental): string => {
  // Extract pickup location details properly
  const pickupAddress = booking.pickupLocation || '[Pickup address not specified]';
  const actualPickupLocation = booking.actualPickupLocation || null;
  const pickupLocationMap = booking.pickupLocationMap || null;
  const dropLocation = booking.dropLocation || '[Drop location not specified]';
  
  // Build pickup location section with proper labeling
  let pickupInfo = `• Pickup Address: ${pickupAddress}`;
  pickupInfo += `\n• Pickup Location: ${pickupAddress}`; // Add extra pickup location field
  if (actualPickupLocation && actualPickupLocation.trim()) {
    pickupInfo += `\n• Actual Pickup Location: ${actualPickupLocation}`;
  }
  if (pickupLocationMap && pickupLocationMap.trim()) {
    pickupInfo += `\n• Pickup Location Map: ${pickupLocationMap}`;
  }
  
  return `TatGO Booking Confirmed ✅

Dear ${booking.customerName},

Your booking has been CONFIRMED!

📋 Booking Details:
• Booking ID: ${booking.bookingId}
• Service: Car Rentals
• Service Type: ${booking.bookingType}
• Date & Time: ${booking.dateTime}
${pickupInfo}
• Drop Location: ${dropLocation}${booking.driverName ? `

👨‍✈️ Driver Details:
• Name: ${booking.driverName}` : ''}${booking.driverMobile ? `
• Phone: +91 ${booking.driverMobile}` : ''}${booking.vehicleRegNo ? `
• Vehicle: ${booking.vehicleModel || booking.vehicleType} (${booking.vehicleRegNo})` : ''}

📞 Support:
Call/WhatsApp: +91 9886852952

TAT IFM Services
"Where Excellence Meets Reliability"`;
};

// Generate driver message with actual booking data
export const generateDriverMessage = (booking: CarRental): string => {
  // Extract pickup location details properly
  const pickupAddress = booking.pickupLocation || '[Pickup address not specified]';
  const actualPickupLocation = booking.actualPickupLocation || null;
  const pickupLocationMap = booking.pickupLocationMap || null;
  const dropLocation = booking.dropLocation || '[Drop location not specified]';
  
  // Build pickup location section with proper labeling
  let pickupInfo = `Pickup Address: ${pickupAddress}`;
  pickupInfo += `\nPickup Location: ${pickupAddress}`; // Add extra pickup location field
  if (actualPickupLocation && actualPickupLocation.trim()) {
    pickupInfo += `\nActual Pickup Location: ${actualPickupLocation}`;
  }
  if (pickupLocationMap && pickupLocationMap.trim()) {
    pickupInfo += `\nPickup Location Map: ${pickupLocationMap}`;
  }
  
  return `Greeting from TAT Services ✨
Please note your Trip Booking details:

Company Name: ${booking.companyName || 'N/A'}
Customer Name: ${booking.customerName}
Phone: +91 ${booking.customerPhone}
Booking ID: ${booking.bookingId}
Booking Type: ${booking.bookingType}
Date & Time: ${booking.dateTime}
Vehicle Type: ${booking.vehicleModel || booking.vehicleType}
${pickupInfo}
Drop Location: ${dropLocation}

Customer Instructions: ${booking.specialRequirements || 'No special requirements'}

For support / Help
Call/ WhatsApp: +919886852952

TAT Services
"Delivering Excellence in Every Journey"`;
};

// Copy message to clipboard with toast notification
export const copyMessageToClipboard = async (message: string, type: string, toast: any): Promise<void> => {
  try {
    await copyToClipboard(message);
    toast({
      title: "Success",
      description: `${type} message copied to clipboard`,
    });
  } catch (error) {
    toast({
      title: "Error",
      description: "Failed to copy message",
      variant: "destructive",
    });
  }
};

export default function MessageTemplates() {
  return (
    <div className="text-center py-8">
      <p className="text-gray-500">Use the Copy Message buttons in the workflow dashboard to copy messages with actual booking data.</p>
    </div>
  );
}

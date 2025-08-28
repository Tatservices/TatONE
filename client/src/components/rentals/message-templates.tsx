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
  const mapInfo = booking.pickupLocationMap ? `\n• Pickup Map: ${booking.pickupLocationMap}` : '';
  return `TatGO Booking Confirmed

Dear ${booking.customerName},

Your booking has been CONFIRMED!

📋 Booking Details:
• Booking ID: ${booking.bookingId}
• Service: Car Rentals
• Service Type: ${booking.bookingType}
• Date: ${booking.dateTime}
• Pickup: ${booking.pickupLocation}
• Drop: ${booking.dropLocation}${mapInfo}${booking.driverName ? `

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
  const mapInfo = booking.pickupLocationMap ? `\nPickup Map: ${booking.pickupLocationMap}` : '';
  return `Greeting from TAT Services ✨
Please note your Trip Booking details:

Company Name: ${booking.companyName}
Customer Name: ${booking.customerName}
Phone: +91 ${booking.customerPhone}
Booking Id: ${booking.bookingId}
Booking Type: ${booking.bookingType}
Date & Time: ${booking.dateTime}
Cab Type: ${booking.vehicleModel || booking.vehicleType}
Pickup: ${booking.pickupLocation}
Drop: ${booking.dropLocation}${mapInfo}

Customer Instructions: ${booking.specialRequirements || 'Special Requirements as Customer Instructions'}

For support / Help
Call/ WhatsApp: +919886852952`;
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

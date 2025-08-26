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
  return `Greeting from TAT Services
Please note your Booking details
Dear ${booking.customerName}
Booking Id: ${booking.bookingId}
Booking Type: ${booking.bookingType}
Date & Time: ${booking.dateTime}
Cab Type: ${booking.vehicleType}
Pickup Location: ${booking.pickupLocation}
Drop Location: ${booking.dropLocation}${booking.vehicleRegNo ? `\nVehicle Reg No: ${booking.vehicleRegNo}` : ''}${booking.driverName ? `\nDriver Name: ${booking.driverName}` : ''}${booking.driverMobile ? `\nMob No: ${booking.driverMobile}` : ''}

Please feel free to reach us on 9886852952 for further assistance or issues`;
};

// Generate driver message with actual booking data
export const generateDriverMessage = (booking: CarRental): string => {
  return `Greeting from TAT Services
Please note your Trip Booking details
Company Name: ${booking.companyName}
Customer Name: ${booking.customerName}
Customer Phone: ${booking.customerPhone}
Booking Id: ${booking.bookingId}
Booking Type: ${booking.bookingType}
Date & Time: ${booking.dateTime}
Cab Type: ${booking.vehicleType}
Pickup Location: ${booking.pickupLocation}
Drop Location: ${booking.dropLocation}

Call for any support or information on 9886852952`;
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

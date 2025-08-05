import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { copyToClipboard } from "@/lib/utils";

export default function MessageTemplates() {
  const { toast } = useToast();

  const customerMessageTemplate = `Greeting from TAT Services
Please note your Booking details
Dear [Customer Name]
Booking Id: [Booking ID]
Booking Type: [Type]
Date & Time: [DateTime]
Cab Type: [Vehicle Type]
Pickup Location: [Pickup]
Drop Location: [Drop]
Vehicle Reg No: [Reg Number]
Driver Name: [Driver Name]
Mob No: [Driver Mobile]

Please feel free to reach us on 9886852952 for further assistance or issues`;

  const driverMessageTemplate = `Greeting from TAT Services
Please note your Trip Booking details
Company Name: [Company]
Customer Name: [Customer]
Customer Phone: [Phone]
Booking Id: [Booking ID]
Booking Type: [Type]
Date & Time: [DateTime]
Cab Type: [Vehicle Type]
Pickup Location: [Pickup]
Drop Location: [Drop]

Call for any support or information on 9886852952`;

  const handleCopyTemplate = (template: string, type: string) => {
    copyToClipboard(template).then(() => {
      toast({
        title: "Success",
        description: `${type} template copied to clipboard`,
      });
    }).catch(() => {
      toast({
        title: "Error",
        description: "Failed to copy template",
        variant: "destructive",
      });
    });
  };

  return (
    <div className="text-center py-8">
      <p className="text-gray-500">Message preview boxes have been removed. Use the Generate Message buttons in the booking form to copy messages with actual data.</p>
    </div>
  );
}

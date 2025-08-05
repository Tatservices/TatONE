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
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="tat-card">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">Customer Message Preview</h3>
        </div>
        <div className="p-6">
          <div className="bg-gray-50 rounded-lg p-4 text-sm font-mono whitespace-pre-line">
            {customerMessageTemplate}
          </div>
          <Button
            onClick={() => handleCopyTemplate(customerMessageTemplate, "Customer message")}
            className="mt-4 w-full tat-btn-success"
          >
            Copy Customer Message Template
          </Button>
        </div>
      </div>

      <div className="tat-card">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">Driver Message Preview</h3>
        </div>
        <div className="p-6">
          <div className="bg-gray-50 rounded-lg p-4 text-sm font-mono whitespace-pre-line">
            {driverMessageTemplate}
          </div>
          <Button
            onClick={() => handleCopyTemplate(driverMessageTemplate, "Driver message")}
            className="mt-4 w-full bg-blue-500 hover:bg-blue-600 text-white"
          >
            Copy Driver Message Template
          </Button>
        </div>
      </div>
    </div>
  );
}

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Edit, Eye, FileText, Receipt, Download, Printer } from "lucide-react";
import { format } from "date-fns";

interface BillingDisplayProps {
  booking: any;
  onEdit?: () => void;
  readonly?: boolean;
}

export default function BillingDisplay({ booking, onEdit, readonly = false }: BillingDisplayProps) {
  const [isGenerating, setIsGenerating] = useState(false);

  const calculateTotals = () => {
    const actualAmount = parseFloat(booking.actualAmount?.toString() || "0");
    const extraCharges = parseFloat(booking.extraCharges?.toString() || "0");
    const total = actualAmount + extraCharges;
    
    return {
      actualAmount,
      extraCharges,
      total,
      totalKms: booking.odometerEnd && booking.odometerStart ? booking.odometerEnd - booking.odometerStart : 0,
      totalHours: booking.tripEndTime && booking.tripStartTime ? 
        Math.ceil((new Date(booking.tripEndTime).getTime() - new Date(booking.tripStartTime).getTime()) / (1000 * 60 * 60)) : 0
    };
  };

  const totals = calculateTotals();
  const hasInvoice = (booking.billingStatus === "generated" || booking.invoiceNumber);
  
  // Debug log
  console.log("Billing Display - Has Invoice:", hasInvoice, "Billing Status:", booking.billingStatus, "Invoice Number:", booking.invoiceNumber);

  const handleGenerateBill = async () => {
    setIsGenerating(true);
    // Simulate bill generation
    setTimeout(() => {
      setIsGenerating(false);
      if (onEdit) onEdit();
    }, 1500);
  };

  return (
    <div className="space-y-6">
      {/* Billing Status */}
      <Card className="border-2 border-blue-200">
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Receipt className="w-5 h-5 text-blue-600" />
              Billing Information
            </div>
            <Badge variant={hasInvoice ? "default" : "secondary"} className={hasInvoice ? "bg-green-100 text-green-800" : ""}>
              {hasInvoice ? "Bill Generated" : "Pending"}
            </Badge>
          </CardTitle>
          <CardDescription>
            Booking ID: {booking.bookingId} | Status: {booking.status}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {hasInvoice && (
            <div className="bg-green-50 p-4 rounded-lg border border-green-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-green-900">Invoice Generated</p>
                  <p className="text-sm text-green-700">Invoice #: {booking.invoiceNumber}</p>
                  <p className="text-sm text-green-700">Generated: {booking.updatedAt ? format(new Date(booking.updatedAt), 'dd/MM/yyyy HH:mm') : 'N/A'}</p>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline">
                    <Eye className="w-4 h-4 mr-1" />
                    View
                  </Button>
                  <Button size="sm" variant="outline">
                    <Download className="w-4 h-4 mr-1" />
                    Download
                  </Button>
                  <Button size="sm" variant="outline">
                    <Printer className="w-4 h-4 mr-1" />
                    Print
                  </Button>
                </div>
              </div>
            </div>
          )}
          
          {/* Trip Summary */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <h4 className="font-medium text-gray-900">Trip Details</h4>
              <div className="text-sm space-y-1">
                <div className="flex justify-between">
                  <span>Total KMs:</span>
                  <span className="font-semibold">{totals.totalKms} km</span>
                </div>
                <div className="flex justify-between">
                  <span>Total Hours:</span>
                  <span className="font-semibold">{totals.totalHours} hrs</span>
                </div>
                <div className="flex justify-between">
                  <span>Vehicle:</span>
                  <span>{booking.vehicleType}</span>
                </div>
              </div>
            </div>
            
            <div className="space-y-2">
              <h4 className="font-medium text-gray-900">Billing Summary</h4>
              <div className="text-sm space-y-1">
                <div className="flex justify-between">
                  <span>Base Amount:</span>
                  <span>₹{totals.actualAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Extra Charges:</span>
                  <span>₹{totals.extraCharges.toFixed(2)}</span>
                </div>
                <Separator className="my-2" />
                <div className="flex justify-between font-semibold">
                  <span>Total Amount:</span>
                  <span>₹{totals.total.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>

          {booking.extraChargesReason && (
            <div className="bg-yellow-50 p-3 rounded-lg border border-yellow-200">
              <p className="text-sm font-medium text-yellow-900">Extra Charges Reason:</p>
              <p className="text-sm text-yellow-700">{booking.extraChargesReason}</p>
            </div>
          )}
          
          {/* Action Buttons */}
          <div className="flex gap-2 pt-4 border-t">
            {!hasInvoice ? (
              <Button 
                onClick={handleGenerateBill}
                disabled={isGenerating}
                className="bg-blue-600 hover:bg-blue-700"
              >
                {isGenerating ? "Generating..." : "Generate Bill"}
                <FileText className="w-4 h-4 ml-2" />
              </Button>
            ) : (
              !readonly && (
                <Button 
                  onClick={onEdit}
                  variant="outline"
                >
                  <Edit className="w-4 h-4 mr-2" />
                  Edit Bill
                </Button>
              )
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
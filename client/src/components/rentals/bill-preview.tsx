import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { FileText, MapPin, Clock, Car, User } from "lucide-react";
import { CarRental } from "@shared/schema";
import { format } from "date-fns";

interface BillPreviewProps {
  booking: CarRental;
}

export default function BillPreview({ booking }: BillPreviewProps) {
  const calculateTotals = () => {
    const baseAmount = parseFloat(booking.actualAmount?.toString() || booking.estimatedAmount?.toString() || "0");
    const extraCharges = parseFloat(booking.extraCharges?.toString() || "0");
    const total = baseAmount + extraCharges;
    const totalKms = booking.odometerEnd && booking.odometerStart ? booking.odometerEnd - booking.odometerStart : 0;
    const totalHours = booking.tripEndTime && booking.tripStartTime ? 
      Math.ceil((new Date(booking.tripEndTime).getTime() - new Date(booking.tripStartTime).getTime()) / (1000 * 60 * 60)) : 0;
    
    return {
      baseAmount,
      extraCharges,
      total,
      totalKms,
      totalHours,
      invoiceNumber: `INV-${booking.bookingId}-${Date.now().toString().slice(-6)}`
    };
  };

  const totals = calculateTotals();

  return (
    <div className="space-y-4">
      {/* Header */}
      <Card className="border-2 border-blue-200">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-blue-600" />
              Invoice Preview
            </div>
            <Badge className="bg-blue-100 text-blue-800">
              {totals.invoiceNumber}
            </Badge>
          </CardTitle>
          <CardDescription>
            Booking ID: {booking.bookingId} | Company: {booking.companyName}
          </CardDescription>
        </CardHeader>
      </Card>

      {/* Customer & Trip Details */}
      <div className="grid grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <User className="w-4 h-4" />
              Customer Details
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div><strong>Name:</strong> {booking.customerName}</div>
            <div><strong>Phone:</strong> {booking.customerPhone}</div>
            <div><strong>Email:</strong> {booking.customerEmail || 'N/A'}</div>
            <div><strong>Company:</strong> {booking.companyName}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <MapPin className="w-4 h-4" />
              Trip Details
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div><strong>Route:</strong> {booking.pickupLocation} → {booking.dropLocation}</div>
            <div><strong>Vehicle:</strong> {booking.vehicleModel || booking.vehicleType}</div>
            <div><strong>Date:</strong> {booking.dateTime}</div>
            <div><strong>Driver:</strong> {booking.driverName || 'N/A'}</div>
          </CardContent>
        </Card>
      </div>

      {/* Service Summary */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-2">
            <Car className="w-4 h-4" />
            Service Summary
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-3 gap-4 text-sm">
            <div className="text-center p-3 bg-gray-50 rounded">
              <div className="font-semibold text-lg">{totals.totalKms}</div>
              <div className="text-gray-600">Total KMs</div>
            </div>
            <div className="text-center p-3 bg-gray-50 rounded">
              <div className="font-semibold text-lg">{totals.totalHours}</div>
              <div className="text-gray-600">Total Hours</div>
            </div>
            <div className="text-center p-3 bg-blue-50 rounded">
              <div className="font-semibold text-lg text-blue-600">₹{totals.total.toFixed(2)}</div>
              <div className="text-blue-600">Total Amount</div>
            </div>
          </div>

          {booking.tripStartTime && booking.tripEndTime && (
            <div className="text-sm text-gray-600">
              <strong>Trip Duration:</strong> {format(new Date(booking.tripStartTime), 'dd/MM/yyyy HH:mm')} 
              - {format(new Date(booking.tripEndTime), 'dd/MM/yyyy HH:mm')}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Billing Breakdown */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">Billing Breakdown</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Base Service Amount:</span>
              <span>₹{totals.baseAmount.toFixed(2)}</span>
            </div>
            
            {totals.extraCharges > 0 && (
              <>
                <div className="flex justify-between text-sm">
                  <span>Extra Charges:</span>
                  <span>₹{totals.extraCharges.toFixed(2)}</span>
                </div>
                {booking.extraChargesReason && (
                  <div className="text-xs text-gray-600 pl-4">
                    Reason: {booking.extraChargesReason}
                  </div>
                )}
              </>
            )}
            
            <Separator />
            
            <div className="flex justify-between font-semibold text-lg">
              <span>Total Amount:</span>
              <span className="text-green-600">₹{totals.total.toFixed(2)}</span>
            </div>
          </div>

          <div className="text-xs text-gray-500 mt-4">
            <div><strong>Generated:</strong> {format(new Date(), 'dd/MM/yyyy HH:mm')}</div>
            <div><strong>Due Date:</strong> {format(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), 'dd/MM/yyyy')}</div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
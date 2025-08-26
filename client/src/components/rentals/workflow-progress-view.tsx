import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, Clock, AlertCircle, User, Car, MapPin, Star, Receipt, FileText } from "lucide-react";
import { CarRental } from "@shared/schema";

interface WorkflowProgressViewProps {
  booking: CarRental;
}

interface WorkflowStep {
  id: string;
  title: string;
  icon: any;
  status: 'completed' | 'current' | 'pending';
  data?: any;
  description?: string;
}

export default function WorkflowProgressView({ booking }: WorkflowProgressViewProps) {
  const getWorkflowSteps = (): WorkflowStep[] => {
    const steps: WorkflowStep[] = [
      {
        id: 'booking',
        title: 'Booking Created',
        icon: FileText,
        status: 'completed',
        data: {
          customer: booking.customerName,
          company: booking.companyName,
          phone: booking.customerPhone,
          email: booking.customerEmail || 'N/A',
          dateTime: booking.dateTime,
          vehicleType: booking.vehicleType,
          route: `${booking.pickupLocation} → ${booking.dropLocation}`,
          specialRequirements: booking.specialRequirements
        }
      },
      {
        id: 'vendor',
        title: 'Vendor Assignment',
        icon: User,
        status: booking.assignedVendorId ? 'completed' : (booking.status === 'pending' ? 'current' : 'pending'),
        data: booking.assignedVendorId ? {
          assignedAt: booking.vendorAssignedAt,
          assignedBy: booking.vendorAssignedBy
        } : null,
        description: booking.assignedVendorId ? 'Vendor assigned successfully' : 'Pending vendor assignment'
      },
      {
        id: 'driver',
        title: 'Driver & Vehicle Assignment',
        icon: Car,
        status: booking.driverName ? 'completed' : (['vendor_assigned', 'assigned'].includes(booking.status) ? 'current' : 'pending'),
        data: booking.driverName ? {
          driverName: booking.driverName,
          driverMobile: booking.driverMobile,
          driverLicense: booking.driverLicense,
          vehicleRegNo: booking.vehicleRegNo,
          vehicleModel: booking.vehicleModel,
          vehicleColor: booking.vehicleColor,
          assignedAt: booking.driverAssignedAt
        } : null,
        description: booking.driverName ? 'Driver and vehicle assigned' : 'Pending driver assignment'
      },
      {
        id: 'trip',
        title: 'Trip Execution',
        icon: MapPin,
        status: booking.tripEndTime ? 'completed' : (booking.tripStartTime ? 'current' : 'pending'),
        data: booking.tripStartTime ? {
          startTime: booking.tripStartTime,
          endTime: booking.tripEndTime,
          actualPickupLocation: booking.actualPickupLocation,
          actualDropLocation: booking.actualDropLocation,
          odometerStart: booking.odometerStart,
          odometerEnd: booking.odometerEnd,
          totalKMs: booking.odometerEnd && booking.odometerStart ? 
            booking.odometerEnd - booking.odometerStart : null
        } : null,
        description: booking.tripEndTime ? 'Trip completed successfully' : 
                    booking.tripStartTime ? 'Trip in progress' : 'Pending trip start'
      },
      {
        id: 'feedback',
        title: 'Customer Feedback',
        icon: Star,
        status: booking.feedbackStatus === 'received' ? 'completed' : 
               (booking.status === 'feedback_pending' ? 'current' : 'pending'),
        data: booking.feedbackStatus === 'received' ? {
          rating: booking.customerRating,
          feedback: booking.customerFeedback,
          complaints: booking.customerComplaints,
          feedbackDate: booking.feedbackDate
        } : null,
        description: booking.feedbackStatus === 'received' ? 'Feedback received' : 'Pending customer feedback'
      },
      {
        id: 'billing',
        title: 'Billing & Invoice',
        icon: Receipt,
        status: booking.billingStatus === 'generated' ? 'completed' : 
               (booking.status === 'billing_pending' ? 'current' : 'pending'),
        data: booking.billingStatus === 'generated' ? {
          invoiceNumber: booking.invoiceNumber,
          actualAmount: booking.actualAmount,
          extraCharges: booking.extraCharges,
          extraChargesReason: booking.extraChargesReason,
          totalAmount: (parseFloat(booking.actualAmount?.toString() || "0") + 
                       parseFloat(booking.extraCharges?.toString() || "0")).toFixed(2)
        } : null,
        description: booking.billingStatus === 'generated' ? 'Invoice generated' : 'Pending billing'
      }
    ];

    return steps;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'text-green-600 bg-green-50 border-green-200';
      case 'current':
        return 'text-blue-600 bg-blue-50 border-blue-200';
      case 'pending':
        return 'text-gray-400 bg-gray-50 border-gray-200';
      default:
        return 'text-gray-400 bg-gray-50 border-gray-200';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-5 h-5 text-green-600" />;
      case 'current':
        return <Clock className="w-5 h-5 text-blue-600" />;
      case 'pending':
        return <AlertCircle className="w-5 h-5 text-gray-400" />;
      default:
        return <AlertCircle className="w-5 h-5 text-gray-400" />;
    }
  };

  const steps = getWorkflowSteps();

  return (
    <div className="space-y-4">
      {/* Overall Status */}
      <Card className="border-2 border-blue-200">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center justify-between">
            <span>Booking Status: {booking.status?.replace('_', ' ').toUpperCase()}</span>
            <Badge className={getStatusColor(booking.status === 'closed' ? 'completed' : 'current')}>
              {booking.status === 'closed' ? 'COMPLETED' : 'IN PROGRESS'}
            </Badge>
          </CardTitle>
          <CardDescription>
            Booking ID: {booking.bookingId} | Priority: {booking.priority?.toUpperCase() || 'MEDIUM'}
          </CardDescription>
        </CardHeader>
      </Card>

      {/* Workflow Steps */}
      <div className="space-y-3">
        {steps.map((step, index) => {
          const StepIcon = step.icon;
          
          // Only show steps that are relevant based on current status
          const shouldShowStep = 
            step.status === 'completed' || 
            step.status === 'current' || 
            (step.status === 'pending' && (
              booking.status === 'pending' || 
              booking.assignedVendorId || 
              booking.driverName || 
              booking.tripStartTime ||
              booking.feedbackStatus === 'received'
            ));

          if (!shouldShowStep && step.id !== 'booking') return null;

          return (
            <Card key={step.id} className={`border-2 ${getStatusColor(step.status)}`}>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-3">
                  <div className="flex items-center gap-2">
                    {getStatusIcon(step.status)}
                    <StepIcon className={`w-5 h-5 ${
                      step.status === 'completed' ? 'text-green-600' :
                      step.status === 'current' ? 'text-blue-600' : 'text-gray-400'
                    }`} />
                  </div>
                  <span className={`text-lg ${
                    step.status === 'completed' ? 'text-green-900' :
                    step.status === 'current' ? 'text-blue-900' : 'text-gray-500'
                  }`}>
                    {step.title}
                  </span>
                  {step.status === 'current' && (
                    <Badge variant="outline" className="text-blue-600 border-blue-300">
                      Current Step
                    </Badge>
                  )}
                </CardTitle>
                <CardDescription className={
                  step.status === 'pending' ? 'text-gray-400' : ''
                }>
                  {step.description}
                </CardDescription>
              </CardHeader>
              
              {step.data && (
                <CardContent className="pt-0">
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    {Object.entries(step.data).map(([key, value]) => {
                      if (value === null || value === undefined || value === '') return null;
                      
                      const displayKey = key.replace(/([A-Z])/g, ' $1')
                        .replace(/^./, str => str.toUpperCase());
                      
                      let displayValue = value;
                      if (key.includes('Time') || key.includes('Date')) {
                        displayValue = new Date(value as string).toLocaleString();
                      }
                      
                      return (
                        <div key={key} className={`${
                          ['route', 'specialRequirements', 'feedback', 'complaints'].includes(key) 
                            ? 'col-span-2' : ''
                        }`}>
                          <span className="font-medium text-gray-700">{displayKey}:</span>
                          <span className="ml-2 text-gray-600">{displayValue?.toString()}</span>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              )}
            </Card>
          );
        })}
      </div>

      {/* Pending Actions Alert */}
      {booking.status !== 'closed' && (
        <Card className="border-2 border-yellow-200 bg-yellow-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-yellow-800">
              <AlertCircle className="w-5 h-5" />
              Next Action Required
            </CardTitle>
            <CardDescription className="text-yellow-700">
              {booking.status === 'pending' && 'Assign vendor to proceed with booking'}
              {['vendor_assigned', 'assigned'].includes(booking.status) && 'Assign driver and vehicle'}
              {booking.status === 'driver_assigned' && 'Start trip when driver arrives'}
              {booking.status === 'in_progress' && 'Complete trip when journey ends'}
              {booking.status === 'completed' && 'Collect customer feedback'}
              {booking.status === 'feedback_pending' && 'Generate invoice and bill'}
              {booking.status === 'billing_pending' && 'Close booking after payment'}
            </CardDescription>
          </CardHeader>
        </Card>
      )}
    </div>
  );
}
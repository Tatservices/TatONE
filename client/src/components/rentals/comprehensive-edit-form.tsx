import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { CarRental } from "@shared/schema";
import AutomatedBilling from "./automated-billing";
import EnhancedBillingForm from "./enhanced-billing-form";
import BillingDisplay from "./billing-display";
import PermissionManager from "./permission-manager";
import { User, Car, Receipt, Star, FileText } from "lucide-react";

interface ComprehensiveEditFormProps {
  booking: CarRental;
  onSuccess: () => void;
  onCancel: () => void;
}

const editSchema = z.object({
  // Booking Details
  companyName: z.string().min(1, "Company name is required"),
  customerName: z.string().min(1, "Customer name is required"),
  customerPhone: z.string().min(1, "Phone number is required"),
  customerEmail: z.string().email().optional().or(z.literal("")),
  dateTime: z.string().min(1, "Date & time is required"),
  bookingType: z.string().min(1, "Booking type is required"),
  vehicleType: z.string().min(1, "Vehicle type is required"),
  pickupLocation: z.string().min(1, "Pickup location is required"),
  dropLocation: z.string().min(1, "Drop location is required"),
  specialRequirements: z.string().optional(),
  
  // Driver & Vehicle Details
  driverName: z.string().optional(),
  driverMobile: z.string().optional(),
  driverLicense: z.string().optional(),
  vehicleRegNo: z.string().optional(),
  vehicleModel: z.string().optional(),
  vehicleColor: z.string().optional(),
  
  // Trip Details
  actualPickupLocation: z.string().optional(),
  actualDropLocation: z.string().optional(),
  odometerStart: z.string().optional(),
  odometerEnd: z.string().optional(),
  
  // Billing Details
  estimatedAmount: z.string().optional(),
  actualAmount: z.string().optional(),
  extraCharges: z.string().optional(),
  extraChargesReason: z.string().optional(),
  
  // Feedback Details
  customerRating: z.string().optional(),
  customerFeedback: z.string().optional(),
  customerComplaints: z.string().optional(),
  
  // Notes
  notes: z.string().optional(),
});

export default function ComprehensiveEditForm({ booking, onSuccess, onCancel }: ComprehensiveEditFormProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Auto-select appropriate tab based on booking status
  const getInitialTab = () => {
    if (booking.status === "closed" && booking.billingStatus === "generated") {
      return "billing"; // Show billing if trip is closed and billed
    } else if (booking.feedbackStatus === "received" || ["billing_pending", "closed"].includes(booking.status)) {
      return "billing"; // Show billing if feedback received or in billing stage
    } else if (booking.status === "completed") {
      return "feedback"; // Show feedback if trip completed but no feedback yet
    }
    return "booking"; // Default to booking tab
  };
  
  const [activeTab, setActiveTab] = useState(getInitialTab());

  // Always call hooks before any conditional returns
  const form = useForm({
    resolver: zodResolver(editSchema),
    defaultValues: {
      companyName: booking.companyName || "",
      customerName: booking.customerName || "",
      customerPhone: booking.customerPhone || "",
      customerEmail: booking.customerEmail || "",
      dateTime: booking.dateTime || "",
      bookingType: booking.bookingType || "",
      vehicleType: booking.vehicleType || "",
      pickupLocation: booking.pickupLocation || "",
      dropLocation: booking.dropLocation || "",
      specialRequirements: booking.specialRequirements || "",
      driverName: booking.driverName || "",
      driverMobile: booking.driverMobile || "",
      driverLicense: booking.driverLicense || "",
      vehicleRegNo: booking.vehicleRegNo || "",
      vehicleModel: booking.vehicleModel || "",
      vehicleColor: booking.vehicleColor || "",
      actualPickupLocation: booking.actualPickupLocation || "",
      actualDropLocation: booking.actualDropLocation || "",
      odometerStart: booking.odometerStart?.toString() || "",
      odometerEnd: booking.odometerEnd?.toString() || "",
      estimatedAmount: booking.estimatedAmount?.toString() || "",
      actualAmount: booking.actualAmount?.toString() || "",
      extraCharges: booking.extraCharges?.toString() || "",
      extraChargesReason: booking.extraChargesReason || "",
      customerRating: booking.customerRating?.toString() || "",
      customerFeedback: booking.customerFeedback || "",
      customerComplaints: booking.customerComplaints || "",
      notes: booking.notes || "",
    },
  });

  // Get current user for admin check  
  const { data: currentUser } = useQuery<{ role: string; user?: { role: string } }>({
    queryKey: ["/api/auth/me"],
  });

  const userRole = currentUser?.role || currentUser?.user?.role;
  const isAdmin = userRole === "admin" || userRole === "super_admin";
  const isWorkflowCompleted = ["closed"].includes(booking.status);
  
  // Debug log
  console.log("Edit Form - User Role:", userRole, "Is Admin:", isAdmin, "Workflow Completed:", isWorkflowCompleted, "Booking Status:", booking.status);

  const updateMutation = useMutation({
    mutationFn: async (data: any) => {
      // Convert string numbers back to numbers
      const processedData = {
        ...data,
        odometerStart: data.odometerStart ? parseInt(data.odometerStart) : null,
        odometerEnd: data.odometerEnd ? parseInt(data.odometerEnd) : null,
        estimatedAmount: data.estimatedAmount ? parseFloat(data.estimatedAmount) : null,
        actualAmount: data.actualAmount ? parseFloat(data.actualAmount) : null,
        extraCharges: data.extraCharges ? parseFloat(data.extraCharges) : null,
        customerRating: data.customerRating ? parseInt(data.customerRating) : null,
      };

      const response = await apiRequest("PUT", `/api/car-rentals/${booking.id}`, processedData);
      return response.json();
    },
    onSuccess: () => {
      toast({ title: "Success", description: "Booking updated successfully" });
      queryClient.invalidateQueries({ queryKey: ["/api/car-rentals"] });
      onSuccess();
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update booking", variant: "destructive" });
    },
  });

  const onSubmit = (data: any) => {
    updateMutation.mutate(data);
  };

  // Determine if fields should be read-only
  const isReadOnly = isWorkflowCompleted && !isAdmin;
  
  // For admin users, never read-only regardless of workflow status
  const shouldDisableField = isReadOnly;

  return (
    <PermissionManager booking={booking} action="edit">
      <div className="max-w-4xl mx-auto">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {isReadOnly && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-4">
                <p className="text-yellow-800 text-sm flex items-center gap-2">
                  <User className="w-4 h-4" />
                  <strong>View Only:</strong> Booking has been completed. Only admin users can edit completed bookings.
                </p>
              </div>
            )}
            
            <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-6">
              <TabsTrigger value="booking">
                <FileText className="w-4 h-4 mr-2" />
                Booking
              </TabsTrigger>
              <TabsTrigger value="driver">
                <User className="w-4 h-4 mr-2" />
                Driver & Vehicle
              </TabsTrigger>
              <TabsTrigger value="trip">
                <Car className="w-4 h-4 mr-2" />
                Trip Details
              </TabsTrigger>
              {/* Show Billing tab when feedback is received or booking is in billing stage */}
              {(booking.feedbackStatus === "received" || ["billing_pending", "closed"].includes(booking.status)) && (
                <TabsTrigger value="billing">
                  <Receipt className="w-4 h-4 mr-2" />
                  {booking.billingStatus === "generated" ? "Bill View" : "Billing"}
                </TabsTrigger>
              )}
              {booking.billingStatus === "generated" && isAdmin && (
                <TabsTrigger value="billing-edit">
                  <Receipt className="w-4 h-4 mr-2" />
                  Edit Bill
                </TabsTrigger>
              )}
              <TabsTrigger value="feedback">
                <Star className="w-4 h-4 mr-2" />
                Feedback
              </TabsTrigger>
            </TabsList>

            <TabsContent value="booking" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Booking Information</CardTitle>
                  <CardDescription>Basic booking and customer details</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="companyName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Company Name</FormLabel>
                          <FormControl>
                            <Input
                    disabled={isReadOnly} {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="customerName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Customer Name</FormLabel>
                          <FormControl>
                            <Input
                    disabled={isReadOnly} {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="customerPhone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Phone Number</FormLabel>
                          <FormControl>
                            <Input
                    disabled={isReadOnly} {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="customerEmail"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Email (Optional)</FormLabel>
                          <FormControl>
                            <Input
                    disabled={isReadOnly} {...field} type="email" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="dateTime"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Date & Time</FormLabel>
                          <FormControl>
                            <Input
                    disabled={isReadOnly} {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="bookingType"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Booking Type</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select booking type" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="Local">Local</SelectItem>
                              <SelectItem value="Outstation">Outstation</SelectItem>
                              <SelectItem value="Airport">Airport</SelectItem>
                              <SelectItem value="Hourly">Hourly</SelectItem>
                              <SelectItem value="Local ( As per package )">Local ( As per package )</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="vehicleType"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Vehicle Type</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select vehicle type" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="Sedan">Sedan</SelectItem>
                              <SelectItem value="SUV">SUV</SelectItem>
                              <SelectItem value="Hatchback">Hatchback</SelectItem>
                              <SelectItem value="Crysta">Crysta</SelectItem>
                              <SelectItem value="Innova">Innova</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="pickupLocation"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Pickup Location</FormLabel>
                          <FormControl>
                            <Input
                    disabled={isReadOnly} {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="dropLocation"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Drop Location</FormLabel>
                          <FormControl>
                            <Input
                    disabled={isReadOnly} {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <FormField
                    control={form.control}
                    name="specialRequirements"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Special Requirements</FormLabel>
                        <FormControl>
                          <Textarea
                    disabled={isReadOnly} {...field} rows={3} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="driver" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Driver & Vehicle Details</CardTitle>
                  <CardDescription>Assigned driver and vehicle information</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="driverName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Driver Name</FormLabel>
                          <FormControl>
                            <Input
                    disabled={isReadOnly} {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="driverMobile"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Driver Mobile</FormLabel>
                          <FormControl>
                            <Input
                    disabled={isReadOnly} {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="driverLicense"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Driver License</FormLabel>
                          <FormControl>
                            <Input
                    disabled={isReadOnly} {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="vehicleRegNo"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Vehicle Registration</FormLabel>
                          <FormControl>
                            <Input
                    disabled={isReadOnly} {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="vehicleModel"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Vehicle Model</FormLabel>
                          <FormControl>
                            <Input
                    disabled={isReadOnly} {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="vehicleColor"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Vehicle Color</FormLabel>
                          <FormControl>
                            <Input
                    disabled={isReadOnly} {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="trip" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Trip Execution Details</CardTitle>
                  <CardDescription>Actual trip details and readings with time tracking</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="actualPickupLocation"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Actual Pickup Location</FormLabel>
                          <FormControl>
                            <Input
                    disabled={isReadOnly} {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="actualDropLocation"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Actual Drop Location</FormLabel>
                          <FormControl>
                            <Input
                    disabled={isReadOnly} {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div>
                      <label className="text-sm font-medium">Start Time</label>
                      <div className="mt-1 text-sm text-gray-600 p-2 bg-gray-50 rounded">
                        {booking.tripStartTime ? new Date(booking.tripStartTime).toLocaleString() : 'Not started'}
                      </div>
                    </div>
                    <div>
                      <label className="text-sm font-medium">End Time</label>
                      <div className="mt-1 text-sm text-gray-600 p-2 bg-gray-50 rounded">
                        {booking.tripEndTime ? new Date(booking.tripEndTime).toLocaleString() : 'Not completed'}
                      </div>
                    </div>
                    <FormField
                      control={form.control}
                      name="odometerStart"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Odometer Start (KM)</FormLabel>
                          <FormControl>
                            <Input
                    disabled={isReadOnly} {...field} type="number" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="odometerEnd"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Odometer End (KM)</FormLabel>
                          <FormControl>
                            <Input
                    disabled={isReadOnly} {...field} type="number" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  
                  {/* Display calculated totals */}
                  {form.watch("odometerStart") && form.watch("odometerEnd") && (
                    <div className="mt-4 p-3 bg-blue-50 rounded-lg">
                      <h4 className="font-medium text-blue-900 mb-2">Calculated Totals</h4>
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>Total KMs: <span className="font-semibold">{parseInt(form.watch("odometerEnd") || "0") - parseInt(form.watch("odometerStart") || "0")} km</span></div>
                        <div>Total Hours: <span className="font-semibold">Auto-calculated based on trip duration</span></div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Show Billing tab content when feedback is received or booking is in billing stage */}
            {(booking.feedbackStatus === "received" || ["billing_pending", "closed"].includes(booking.status)) && (
              <TabsContent value="billing" className="space-y-4">
                {/* Show billing display if bill is generated (check both billingStatus and invoiceNumber) */}
                {(booking.billingStatus === "generated" || booking.invoiceNumber) ? (
                  <BillingDisplay 
                    booking={booking} 
                    onEdit={() => setActiveTab("billing-edit")}
                    readonly={!isAdmin}
                  />
                ) : (
                <>
                  {/* Automated Billing Component */}
                  <AutomatedBilling 
                    booking={booking} 
                    onCalculate={(billingData: any) => {
                      // Update form with calculated values
                      Object.keys(billingData).forEach(key => {
                        if (form.setValue && billingData[key] !== undefined) {
                          try {
                            form.setValue(key as any, billingData[key].toString());
                          } catch (e) {
                            console.log('Could not set form value for:', key);
                          }
                        }
                      });
                    }}
                  />
                  
                  <EnhancedBillingForm 
                    form={form} 
                    booking={booking} 
                    clientId={booking.companyName} 
                    onLoadRates={(rates) => {
                      // Callback when rates are loaded from rate card
                      console.log('Rates loaded:', rates);
                    }}
                  />
                </>
                )}
              </TabsContent>
            )}

            <TabsContent value="billing-edit" className="space-y-4">
              <div className="mb-4">
                <Button 
                  variant="outline" 
                  onClick={() => setActiveTab("billing")}
                  className="mb-4"
                >
                  ← Back to Bill View
                </Button>
              </div>
              <EnhancedBillingForm 
                form={form} 
                booking={booking} 
                clientId={booking.companyName} 
                onLoadRates={(rates) => {
                  console.log('Rates loaded in billing edit:', rates);
                }}
              />
            </TabsContent>

            <TabsContent value="feedback" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Customer Feedback</CardTitle>
                  <CardDescription>Customer rating and feedback details</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="customerRating"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Customer Rating (1-5)</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select rating" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="1">⭐ 1 Star</SelectItem>
                              <SelectItem value="2">⭐⭐ 2 Stars</SelectItem>
                              <SelectItem value="3">⭐⭐⭐ 3 Stars</SelectItem>
                              <SelectItem value="4">⭐⭐⭐⭐ 4 Stars</SelectItem>
                              <SelectItem value="5">⭐⭐⭐⭐⭐ 5 Stars</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <FormField
                    control={form.control}
                    name="customerFeedback"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Customer Feedback</FormLabel>
                        <FormControl>
                          <Textarea
                    disabled={isReadOnly} {...field} rows={3} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="customerComplaints"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Customer Complaints</FormLabel>
                        <FormControl>
                          <Textarea
                    disabled={isReadOnly} {...field} rows={3} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="notes"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Internal Notes</FormLabel>
                        <FormControl>
                          <Textarea
                    disabled={isReadOnly} {...field} rows={3} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          <div className="flex justify-end space-x-2 pt-4 border-t">
            <Button type="button" variant="outline" onClick={onCancel}>
              Cancel
            </Button>
            <Button type="submit" disabled={updateMutation.isPending}>
              {updateMutation.isPending ? "Updating..." : "Update Booking"}
            </Button>
          </div>
        </form>
      </Form>
      </div>
    </PermissionManager>
  );
}
import { useState, useEffect } from "react";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { generateCustomerMessage, generateDriverMessage, copyToClipboard } from "@/lib/utils";
import { VEHICLE_TYPES, BOOKING_TYPES, AC_OPTIONS, CUSTOMER_TYPES } from "@/types";
import { CarRental } from "@shared/schema";

const rentalSchema = z.object({
  bookingId: z.string().min(1, "Booking ID is required"),
  customerType: z.enum(CUSTOMER_TYPES),
  companyName: z.string().optional(), // Will be validated conditionally
  customerName: z.string().min(1, "Customer name is required"),
  customerPhone: z.string().min(1, "Customer phone is required"),
  customerEmail: z.string().email().optional().or(z.literal("")),
  bookingType: z.enum(BOOKING_TYPES),
  dateTime: z.string().min(1, "Date & time is required"),
  vehicleType: z.enum(VEHICLE_TYPES),
  acOption: z.enum(AC_OPTIONS),
  pickupLocation: z.string().min(1, "Pickup address is required"),
  pickupLocationMap: z.string().optional(),
  dropLocation: z.string().min(1, "Drop location is required"),
  specialRequirements: z.string().optional(),
  // Driver and vehicle details will be assigned later in workflow
  driverName: z.string().optional(),
  driverMobile: z.string().optional(),
  vehicleRegNo: z.string().optional(),
}).refine((data) => {
  // B2B requires company name, B2C makes it optional
  if (data.customerType === "B2B" && (!data.companyName || data.companyName.trim() === "")) {
    return false;
  }
  return true;
}, {
  message: "Company name is required for B2B bookings",
  path: ["companyName"],
});

type RentalFormData = z.infer<typeof rentalSchema>;

interface RentalFormProps {
  editingRental?: CarRental | null;
  onCancel?: () => void;
}

export default function RentalForm({ editingRental, onCancel }: RentalFormProps) {
  const [currentBookingId, setCurrentBookingId] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const isEditing = !!editingRental;

  // Fetch active clients for B2B bookings
  const { data: activeClients = [] } = useQuery({
    queryKey: ['/api/active-clients'],
  });

  const form = useForm<RentalFormData>({
    resolver: zodResolver(rentalSchema),
    defaultValues: {
      bookingId: editingRental?.bookingId || "",
      customerType: "B2C", // Default to B2C
      companyName: editingRental?.companyName || "",
      customerName: editingRental?.customerName || "",
      customerPhone: editingRental?.customerPhone || "",
      customerEmail: editingRental?.customerEmail || "",
      bookingType: (editingRental?.bookingType as any) || "Hourly – 4hrs/40kms",
      dateTime: editingRental?.dateTime || "",
      vehicleType: (editingRental?.vehicleType as any) || "Hatchback",
      acOption: (editingRental?.acOption as any) || "AC",
      pickupLocation: editingRental?.pickupLocation || "",
      pickupLocationMap: editingRental?.pickupLocationMap || "",
      dropLocation: editingRental?.dropLocation || "",
      specialRequirements: editingRental?.specialRequirements || "",
      driverName: editingRental?.driverName || "",
      driverMobile: editingRental?.driverMobile || "",
      vehicleRegNo: editingRental?.vehicleRegNo || "",
    },
  });

  // Generate booking ID on component mount (only for new bookings)
  useEffect(() => {
    if (!isEditing) {
      generateNewBookingId();
    } else {
      setCurrentBookingId(editingRental?.bookingId || "");
      // Reset form with editing data
      if (editingRental) {
        form.reset({
          bookingId: editingRental.bookingId,
          customerType: editingRental.companyName ? "B2B" : "B2C", // Infer customer type
          companyName: editingRental.companyName,
          customerName: editingRental.customerName,
          customerPhone: editingRental.customerPhone,
          customerEmail: editingRental.customerEmail,
          bookingType: editingRental.bookingType as any,
          dateTime: editingRental.dateTime,
          vehicleType: editingRental.vehicleType as any,
          acOption: (editingRental.acOption as any) || "AC",
          pickupLocation: editingRental.pickupLocation,
          pickupLocationMap: editingRental.pickupLocationMap,
          dropLocation: editingRental.dropLocation,
          specialRequirements: editingRental.specialRequirements,
          vehicleRegNo: editingRental.vehicleRegNo,
          driverName: editingRental.driverName,
          driverMobile: editingRental.driverMobile,
        });
      }
    }
  }, [isEditing, editingRental, form]);

  const generateNewBookingId = async (bookingType = 'Hourly') => {
    try {
      const response = await fetch(`/api/car-rentals/generate-booking-id?bookingType=${encodeURIComponent(bookingType)}`);
      const data = await response.json();
      const bookingId = data.bookingId;
      setCurrentBookingId(bookingId);
      form.setValue("bookingId", bookingId);
    } catch (error) {
      // Fallback to client-side generation
      const date = new Date();
      const year = date.getFullYear().toString().slice(-2);
      const month = (date.getMonth() + 1).toString().padStart(2, '0');
      const day = date.getDate().toString().padStart(2, '0');
      const serial = Math.floor(Math.random() * 999).toString().padStart(3, '0');
      const bookingId = `${year}${month}${day}H${serial}`;
      setCurrentBookingId(bookingId);
      form.setValue("bookingId", bookingId);
    }
  };

  const createRentalMutation = useMutation({
    mutationFn: async (data: RentalFormData) => {
      const url = isEditing ? `/api/car-rentals/${editingRental?.id}` : "/api/car-rentals";
      const method = isEditing ? "PUT" : "POST";
      const response = await apiRequest(method, url, {
        ...data,
        dateTime: data.dateTime,
      });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: `TatGo booking ${isEditing ? 'updated' : 'created'} successfully`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/car-rentals"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      
      if (isEditing) {
        onCancel?.();
      } else {
        form.reset({
          bookingId: "",
          companyName: "",
          customerName: "",
          customerPhone: "",
          bookingType: "Hourly 4hrs-40kms",
          dateTime: "",
          vehicleType: "Hatchback",
          acOption: "AC",
          vehicleRegNo: "",
          pickupLocation: "",
          dropLocation: "",
          driverName: "",
          driverMobile: "",
        });
        generateNewBookingId();
      }
    },
    onError: () => {
      toast({
        title: "Error",
        description: `Failed to ${isEditing ? 'update' : 'create'} TatGo booking`,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: any) => {
    createRentalMutation.mutate(data);
  };

  const handleGenerateCustomerMessage = () => {
    const formData = form.getValues();
    if (!formData.customerName || !formData.bookingId) {
      toast({
        title: "Error",
        description: "Please fill in customer details first",
        variant: "destructive",
      });
      return;
    }

    const message = generateCustomerMessage({
      customerName: formData.customerName,
      bookingId: formData.bookingId,
      bookingType: formData.bookingType,
      dateTime: formData.dateTime,
      vehicleType: formData.vehicleType,
      pickupLocation: formData.pickupLocation,
      dropLocation: formData.dropLocation,
      vehicleRegNo: formData.vehicleRegNo,
      driverName: formData.driverName,
      driverMobile: formData.driverMobile,
    });

    copyToClipboard(message).then(() => {
      toast({
        title: "Success",
        description: "Customer message copied to clipboard",
      });
    }).catch(() => {
      toast({
        title: "Error",
        description: "Failed to copy message",
        variant: "destructive",
      });
    });
  };

  const handleGenerateDriverMessage = () => {
    const formData = form.getValues();
    if (!formData.companyName || !formData.customerName) {
      toast({
        title: "Error",
        description: "Please fill in booking details first",
        variant: "destructive",
      });
      return;
    }

    const message = generateDriverMessage({
      companyName: formData.companyName,
      customerName: formData.customerName,
      customerPhone: formData.customerPhone,
      bookingId: formData.bookingId,
      bookingType: formData.bookingType,
      dateTime: formData.dateTime,
      vehicleType: formData.vehicleType,
      pickupLocation: formData.pickupLocation,
      dropLocation: formData.dropLocation,
    });

    copyToClipboard(message).then(() => {
      toast({
        title: "Success",
        description: "Driver message copied to clipboard",
      });
    }).catch(() => {
      toast({
        title: "Error",
        description: "Failed to copy message",
        variant: "destructive",
      });
    });
  };

  return (
    <div className="tat-card">
      <div className="px-6 py-4 border-b border-gray-200">
        <h3 className="text-lg font-medium text-gray-900">{isEditing ? 'Edit Booking' : 'New Booking'}</h3>
      </div>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="p-6 space-y-6">
          {/* Auto-generated Booking ID */}
          <div className="bg-blue-50 rounded-lg p-4">
            <div className="flex items-center">
              <span className="material-icons text-blue-600 mr-2">confirmation_number</span>
              <span className="text-sm font-medium text-blue-800">Booking ID: </span>
              <span className="text-sm font-bold text-blue-900 ml-2">{currentBookingId}</span>
              {!isEditing && (
                <Button type="button" variant="ghost" size="sm" onClick={() => generateNewBookingId()} className="ml-auto text-blue-600 hover:text-blue-800" title="Generate New Booking ID">
                  <span className="material-icons text-sm">refresh</span>
                </Button>
              )}
            </div>
          </div>

          {/* Customer Type Selection */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <FormField
              control={form.control}
              name="customerType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Customer Type *</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger className="tat-form-input">
                        <SelectValue placeholder="Select customer type" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="B2B">B2B (Business)</SelectItem>
                      <SelectItem value="B2C">B2C (Individual)</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            {/* B2B Company Selection or B2C Manual Entry */}
            <FormField
              control={form.control}
              name="companyName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    Company Name {form.watch("customerType") === "B2B" && "*"}
                  </FormLabel>
                  <FormControl>
                    {form.watch("customerType") === "B2B" ? (
                      <Select onValueChange={field.onChange} value={field.value}>
                        <SelectTrigger className="tat-form-input">
                          <SelectValue placeholder="Select from Active Clients" />
                        </SelectTrigger>
                        <SelectContent>
                          {activeClients.map((client: any) => (
                            <SelectItem key={client.id} value={client.companyName}>
                              {client.companyName}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <Input 
                        placeholder="Enter company name (optional)" 
                        className="tat-form-input" 
                        {...field} 
                      />
                    )}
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
                  <FormLabel>Customer Name *</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter customer name" className="tat-form-input" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <FormField
              control={form.control}
              name="customerPhone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Customer Phone *</FormLabel>
                  <FormControl>
                    <Input type="tel" placeholder="Enter phone number" className="tat-form-input" {...field} />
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
                  <FormLabel>Customer Email</FormLabel>
                  <FormControl>
                    <Input type="email" placeholder="Enter email address" className="tat-form-input" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {/* Trip Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <FormField
              control={form.control}
              name="bookingType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Booking Type *</FormLabel>
                  <Select onValueChange={(value) => {
                    field.onChange(value);
                    if (!isEditing) {
                      generateNewBookingId(value);
                    }
                  }} value={field.value}>
                    <FormControl>
                      <SelectTrigger className="tat-form-input">
                        <SelectValue placeholder="Select Type" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {BOOKING_TYPES.map((type) => (
                        <SelectItem key={type} value={type}>
                          {type}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="dateTime"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Date & Time *</FormLabel>
                  <FormControl>
                    <Input type="datetime-local" className="tat-form-input" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {/* Vehicle Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <FormField
              control={form.control}
              name="vehicleType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Vehicle Type *</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger className="tat-form-input">
                        <SelectValue placeholder="Select Vehicle Type" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {VEHICLE_TYPES.map((type) => (
                        <SelectItem key={type} value={type}>
                          {type}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="acOption"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>AC Option *</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger className="tat-form-input">
                        <SelectValue placeholder="Select AC Option" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {AC_OPTIONS.map((option) => (
                        <SelectItem key={option} value={option}>
                          {option}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {/* Location Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <FormField
              control={form.control}
              name="pickupLocation"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Pickup Address *</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter pickup address" className="tat-form-input" {...field} />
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
                  <FormLabel>Drop Location *</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter drop location" className="tat-form-input" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {/* Pickup Location Map */}
          <FormField
            control={form.control}
            name="pickupLocationMap"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Pickup Location Map</FormLabel>
                <FormControl>
                  <Input placeholder="Enter Google Maps URL for precise location sharing" className="tat-form-input" {...field} />
                </FormControl>
                <FormMessage />
                <p className="text-xs text-gray-500">Optional: Add Google Maps URL to help driver and customer locate pickup point easily</p>
              </FormItem>
            )}
          />

          {/* Special Requirements */}
          <FormField
            control={form.control}
            name="specialRequirements"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Special Requirements</FormLabel>
                <FormControl>
                  <Input placeholder="Any special requirements or notes" className="tat-form-input" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Vehicle and Driver Assignment - Optional (Assigned later in workflow) */}
          {isEditing && (
            <>
              <div className="border-t pt-6">
                <h4 className="text-md font-medium text-gray-900 mb-4">Vehicle & Driver Assignment</h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <FormField
                    control={form.control}
                    name="vehicleRegNo"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Vehicle Registration</FormLabel>
                        <FormControl>
                          <Input placeholder="Assign vehicle reg number" className="tat-form-input" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="driverName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Driver Name</FormLabel>
                        <FormControl>
                          <Input placeholder="Assign driver name" className="tat-form-input" {...field} />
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
                          <Input type="tel" placeholder="Assign driver mobile" className="tat-form-input" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>
            </>
          )}

          <div className="flex space-x-3">
            <Button type="button" variant="outline" onClick={onCancel || (() => form.reset())}>
              Cancel
            </Button>
            <Button type="submit" className="tat-btn-primary" disabled={createRentalMutation.isPending}>
              {createRentalMutation.isPending ? "Saving..." : isEditing ? "Update Booking" : "Save Booking"}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}

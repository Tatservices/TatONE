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
import { VEHICLE_TYPES, BOOKING_TYPES, AC_OPTIONS } from "@/types";
import { CarRental } from "@shared/schema";

const rentalSchema = z.object({
  bookingId: z.string().min(1, "Booking ID is required"),
  companyName: z.string().min(1, "Company name is required"),
  customerName: z.string().min(1, "Customer name is required"),
  customerPhone: z.string().min(1, "Customer phone is required"),
  bookingType: z.enum(BOOKING_TYPES),
  dateTime: z.string().min(1, "Date & time is required"),
  vehicleType: z.enum(VEHICLE_TYPES),
  acOption: z.enum(AC_OPTIONS),
  vehicleRegNo: z.string().min(1, "Vehicle registration number is required"),
  pickupLocation: z.string().min(1, "Pickup location is required"),
  dropLocation: z.string().min(1, "Drop location is required"),
  driverName: z.string().min(1, "Driver name is required"),
  driverMobile: z.string().min(1, "Driver mobile is required"),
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

  const form = useForm<RentalFormData>({
    resolver: zodResolver(rentalSchema),
    defaultValues: {
      bookingId: editingRental?.bookingId || "",
      companyName: editingRental?.companyName || "",
      customerName: editingRental?.customerName || "",
      customerPhone: editingRental?.customerPhone || "",
      bookingType: (editingRental?.bookingType as typeof BOOKING_TYPES[number]) || "Hourly 4hrs-40kms",
      dateTime: editingRental?.dateTime || "",
      vehicleType: (editingRental?.vehicleType as typeof VEHICLE_TYPES[number]) || "Hatchback",
      acOption: (editingRental?.acOption as typeof AC_OPTIONS[number]) || "AC",
      vehicleRegNo: editingRental?.vehicleRegNo || "",
      pickupLocation: editingRental?.pickupLocation || "",
      dropLocation: editingRental?.dropLocation || "",
      driverName: editingRental?.driverName || "",
      driverMobile: editingRental?.driverMobile || "",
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
          companyName: editingRental.companyName,
          customerName: editingRental.customerName,
          customerPhone: editingRental.customerPhone,
          bookingType: editingRental.bookingType as any,
          dateTime: editingRental.dateTime,
          vehicleType: editingRental.vehicleType as any,
          acOption: (editingRental.acOption as typeof AC_OPTIONS[number]) || "AC",
          vehicleRegNo: editingRental.vehicleRegNo,
          pickupLocation: editingRental.pickupLocation,
          dropLocation: editingRental.dropLocation,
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
        description: `Car rental booking ${isEditing ? 'updated' : 'created'} successfully`,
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
        description: `Failed to ${isEditing ? 'update' : 'create'} car rental booking`,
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

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <FormField
              control={form.control}
              name="companyName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Company Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter company name" className="tat-form-input" {...field} />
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
                  <FormLabel>Customer Phone</FormLabel>
                  <FormControl>
                    <Input type="tel" placeholder="Enter phone number" className="tat-form-input" {...field} />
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
                  <Select onValueChange={(value) => {
                    field.onChange(value);
                    if (!isEditing) {
                      generateNewBookingId(value);
                    }
                  }} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger className="tat-form-input">
                        <SelectValue placeholder="Select Type" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {BOOKING_TYPES.map((type) => (
                        <SelectItem key={type} value={type}>
                          {type.charAt(0).toUpperCase() + type.slice(1).replace('-', ' ')}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <FormField
              control={form.control}
              name="dateTime"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Date & Time</FormLabel>
                  <FormControl>
                    <Input type="datetime-local" className="tat-form-input" {...field} />
                  </FormControl>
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
                  <FormLabel>AC Option</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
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

          <FormField
            control={form.control}
            name="vehicleRegNo"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Vehicle Registration Number</FormLabel>
                <FormControl>
                  <Input placeholder="Enter vehicle reg number" className="tat-form-input" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <FormField
              control={form.control}
              name="pickupLocation"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Pickup Location</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter pickup location" className="tat-form-input" {...field} />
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
                    <Input placeholder="Enter drop location" className="tat-form-input" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <FormField
              control={form.control}
              name="driverName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Driver Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter driver name" className="tat-form-input" {...field} />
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
                    <Input type="tel" placeholder="Enter driver mobile" className="tat-form-input" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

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

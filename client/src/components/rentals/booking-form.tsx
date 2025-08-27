import { useState, useEffect } from "react";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { VEHICLE_TYPES, BOOKING_TYPES, AC_OPTIONS, CUSTOMER_TYPES } from "@/types";
import { insertCarRentalSchema, type InsertCarRental } from "@shared/schema";

interface BookingFormProps {
  onSuccess?: () => void;
  onCancel?: () => void;
}

export default function BookingForm({ onSuccess, onCancel }: BookingFormProps) {
  const [currentBookingId, setCurrentBookingId] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch active clients for B2B bookings
  const { data: activeClients = [] } = useQuery({
    queryKey: ['/api/active-clients'],
  });

  const form = useForm<InsertCarRental>({
    resolver: zodResolver(insertCarRentalSchema),
    defaultValues: {
      bookingId: "",
      customerType: "B2C",
      companyName: "",
      customerName: "",
      customerPhone: "",
      customerEmail: "",
      bookingType: "Local",
      dateTime: "",
      pickupLocation: "",
      pickupLocationMap: "",
      dropLocation: "",
      vehicleType: "Hatchback",
      acOption: "AC",
      specialRequirements: "",
      priority: "medium",
    },
  });

  // Generate booking ID on component mount
  useEffect(() => {
    generateNewBookingId();
  }, []);

  const generateNewBookingId = async () => {
    try {
      const response = await fetch(`/api/car-rentals/generate-booking-id`);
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
      const bookingId = `${year}${month}${day}T${serial}`;
      setCurrentBookingId(bookingId);
      form.setValue("bookingId", bookingId);
    }
  };

  const createBookingMutation = useMutation({
    mutationFn: async (data: InsertCarRental) => {
      const response = await apiRequest("POST", "/api/car-rentals/booking", {
        ...data,
        createdBy: "system", // TODO: Get from auth context
      });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "TatGO booking created successfully! Vendor assignment pending.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/car-rentals"] });
      onSuccess?.();
      form.reset();
      generateNewBookingId();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create booking",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: InsertCarRental) => {
    createBookingMutation.mutate(data);
  };

  return (
    <div className="space-y-6">
      <div className="bg-blue-50 dark:bg-blue-950 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
        <h3 className="font-semibold text-blue-900 dark:text-blue-100 mb-2">
          📋 Booking Stage - Customer Details Only
        </h3>
        <p className="text-sm text-blue-700 dark:text-blue-300">
          At this stage, we only collect customer requirements. Driver and vehicle details will be assigned later by the vendor.
        </p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Booking ID */}
            <FormField
              control={form.control}
              name="bookingId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Booking ID</FormLabel>
                  <FormControl>
                    <Input {...field} disabled className="font-mono" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Priority */}
            <FormField
              control={form.control}
              name="priority"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Priority</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value || "medium"}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select priority" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="low">🟢 Low</SelectItem>
                      <SelectItem value="medium">🟡 Medium</SelectItem>
                      <SelectItem value="high">🟠 High</SelectItem>
                      <SelectItem value="urgent">🔴 Urgent</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {/* Customer Information */}
          <div className="space-y-4">
            <h4 className="font-medium text-gray-900 dark:text-gray-100">Customer Information</h4>
            
            {/* Customer Type Selection */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <FormField
                control={form.control}
                name="customerType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Customer Type *</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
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
                        <Select onValueChange={field.onChange} value={field.value || ""}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select from Active Clients" />
                          </SelectTrigger>
                          <SelectContent>
                            {(activeClients as any[]).map((client: any) => (
                              <SelectItem key={client.id} value={client.companyName}>
                                {client.companyName}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ) : (
                        <Input {...field} placeholder="Enter company name" />
                      )}
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

              <FormField
                control={form.control}
                name="customerName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Customer Name</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Enter customer name" />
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
                    <FormLabel>Customer Phone</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Enter phone number" />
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
                    <FormLabel>Customer Email (Optional)</FormLabel>
                    <FormControl>
                      <Input {...field} type="email" placeholder="Enter email address" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </div>

          {/* Trip Details */}
          <div className="space-y-4">
            <h4 className="font-medium text-gray-900 dark:text-gray-100">Trip Details</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                    <FormLabel>Date & Time</FormLabel>
                    <FormControl>
                      <Input {...field} type="datetime-local" />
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
                        <SelectTrigger>
                          <SelectValue placeholder="Select vehicle type" />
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
                        <SelectTrigger>
                          <SelectValue placeholder="Select AC option" />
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

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="pickupLocation"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Pickup Location</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Enter pickup location" />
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
                      <Input {...field} placeholder="Enter drop location" />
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
                    <Input {...field} placeholder="Enter Google Maps URL for precise location sharing" />
                  </FormControl>
                  <FormMessage />
                  <p className="text-xs text-gray-500">Optional: Add Google Maps URL to help driver and customer locate pickup point easily</p>
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="specialRequirements"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Special Requirements (Optional)</FormLabel>
                  <FormControl>
                    <Textarea
                      {...field}
                      placeholder="Any special requirements or instructions..."
                      rows={3}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="flex gap-4">
            <Button
              type="submit"
              disabled={createBookingMutation.isPending}
              className="flex-1"
              data-testid="button-create-booking"
            >
              {createBookingMutation.isPending ? "Creating..." : "Create Booking"}
            </Button>
            {onCancel && (
              <Button type="button" variant="outline" onClick={onCancel}>
                Cancel
              </Button>
            )}
          </div>
        </form>
      </Form>
    </div>
  );
}
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { driverAssignmentSchema, type DriverAssignmentData } from "@shared/schema";

interface DriverAssignmentFormProps {
  bookingId: string;
  onSuccess?: () => void;
}

export default function DriverAssignmentForm({ bookingId, onSuccess }: DriverAssignmentFormProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<DriverAssignmentData>({
    resolver: zodResolver(driverAssignmentSchema),
    defaultValues: {
      driverName: "",
      driverMobile: "",
      driverLicense: "",
      vehicleRegNo: "",
      vehicleModel: "",
      vehicleColor: "",
    },
  });

  const assignDriverMutation = useMutation({
    mutationFn: async (data: DriverAssignmentData) => {
      const response = await apiRequest("POST", `/api/car-rentals/${bookingId}/assign-driver`, data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Driver and vehicle assigned successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/car-rentals"] });
      onSuccess?.();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to assign driver",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: DriverAssignmentData) => {
    assignDriverMutation.mutate(data);
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <div className="bg-blue-50 dark:bg-blue-950 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
          <h4 className="font-semibold text-blue-900 dark:text-blue-100 mb-2">
            🚗 Driver & Vehicle Assignment
          </h4>
          <p className="text-sm text-blue-700 dark:text-blue-300">
            This information will be shared with the customer and used for trip tracking.
          </p>
        </div>

        <div className="space-y-4">
          <h4 className="font-medium">Driver Information</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="driverName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Driver Name</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="Enter driver's full name" />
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
                    <Input {...field} placeholder="Enter mobile number" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="driverLicense"
              render={({ field }) => (
                <FormItem className="md:col-span-2">
                  <FormLabel>Driver License Number</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="Enter license number" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </div>

        <div className="space-y-4">
          <h4 className="font-medium">Vehicle Information</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="vehicleRegNo"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Vehicle Registration Number</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="e.g., KA01AB1234" />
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
                    <Input {...field} placeholder="e.g., Honda City, Maruti Swift" />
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
                    <Input {...field} placeholder="e.g., White, Silver, Black" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </div>

        <div className="flex gap-2 pt-4">
          <Button
            type="submit"
            disabled={assignDriverMutation.isPending}
            className="flex-1"
          >
            {assignDriverMutation.isPending ? "Assigning..." : "Assign Driver & Vehicle"}
          </Button>
        </div>
      </form>
    </Form>
  );
}
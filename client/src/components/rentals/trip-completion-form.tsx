import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { tripCompletionSchema, type TripCompletionData } from "@shared/schema";

interface TripCompletionFormProps {
  bookingId: string;
  onSuccess?: () => void;
}

export default function TripCompletionForm({ bookingId, onSuccess }: TripCompletionFormProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<TripCompletionData>({
    resolver: zodResolver(tripCompletionSchema),
    defaultValues: {
      actualPickupLocation: "",
      actualDropLocation: "",
      odometerStart: undefined,
      odometerEnd: undefined,
      hoursStart: "",
      hoursEnd: "",
      actualAmount: undefined,
      extraCharges: undefined,
      extraChargesReason: "",
    },
  });

  const completeTripMutation = useMutation({
    mutationFn: async (data: TripCompletionData) => {
      const response = await apiRequest("POST", `/api/car-rentals/${bookingId}/complete-trip`, data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Trip completed successfully. Ready for customer feedback.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/car-rentals"] });
      onSuccess?.();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to complete trip",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: TripCompletionData) => {
    completeTripMutation.mutate(data);
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <div className="bg-green-50 dark:bg-green-950 p-4 rounded-lg border border-green-200 dark:border-green-800">
          <h4 className="font-semibold text-green-900 dark:text-green-100 mb-2">
            ✅ Trip Completion
          </h4>
          <p className="text-sm text-green-700 dark:text-green-300">
            Record final trip details and billing information. This will move the booking to feedback stage.
          </p>
        </div>

        <div className="space-y-4">
          <h4 className="font-medium">Trip Details</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="actualPickupLocation"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Actual Pickup Location (Optional)</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="If different from booked location" />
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
                  <FormLabel>Actual Drop Location (Optional)</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="If different from booked location" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="odometerStart"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Starting KMs Reading</FormLabel>
                  <FormControl>
                    <Input 
                      {...field} 
                      type="number" 
                      placeholder="Enter starting KMs"
                      value={field.value || ""}
                      onChange={e => field.onChange(e.target.value ? Number(e.target.value) : undefined)}
                    />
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
                  <FormLabel>Ending KMs Reading</FormLabel>
                  <FormControl>
                    <Input 
                      {...field} 
                      type="number" 
                      placeholder="Enter ending KMs"
                      value={field.value || ""}
                      onChange={e => field.onChange(e.target.value ? Number(e.target.value) : undefined)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="hoursStart"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Start Time</FormLabel>
                  <FormControl>
                    <Input 
                      {...field} 
                      type="time"
                      placeholder="Select start time"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="hoursEnd"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>End Time</FormLabel>
                  <FormControl>
                    <Input 
                      {...field} 
                      type="time"
                      placeholder="Select end time"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </div>

        <div className="space-y-4">
          <h4 className="font-medium">Billing Information</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="actualAmount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Final Amount (₹)</FormLabel>
                  <FormControl>
                    <Input 
                      {...field} 
                      type="number" 
                      step="0.01"
                      placeholder="Enter total trip amount"
                      value={field.value || ""}
                      onChange={e => field.onChange(e.target.value ? Number(e.target.value) : undefined)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="extraCharges"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Extra Charges (₹) (Optional)</FormLabel>
                  <FormControl>
                    <Input 
                      {...field} 
                      type="number" 
                      step="0.01"
                      placeholder="Enter additional charges if any"
                      value={field.value || ""}
                      onChange={e => field.onChange(e.target.value ? Number(e.target.value) : undefined)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="extraChargesReason"
              render={({ field }) => (
                <FormItem className="md:col-span-2">
                  <FormLabel>Extra Charges Reason (Optional)</FormLabel>
                  <FormControl>
                    <Textarea
                      {...field}
                      placeholder="Explain any additional charges (tolls, parking, waiting time, etc.)"
                      rows={3}
                    />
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
            disabled={completeTripMutation.isPending}
            className="flex-1"
          >
            {completeTripMutation.isPending ? "Completing..." : "Complete Trip"}
          </Button>
        </div>
      </form>
    </Form>
  );
}
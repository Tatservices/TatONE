import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { tripCompletionSchema, type TripCompletionData } from "@shared/schema";
import AutomatedBilling from "./automated-billing";
import { Calculator, Zap } from "lucide-react";

interface TripCompletionFormProps {
  bookingId: string;
  onSuccess?: () => void;
}

export default function TripCompletionForm({ bookingId, onSuccess }: TripCompletionFormProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [showAutomatedBilling, setShowAutomatedBilling] = useState(false);
  const [calculatedBilling, setCalculatedBilling] = useState<any>(null);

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

  // Get booking data for automated billing
  const { data: booking } = useQuery({
    queryKey: ["/api/car-rentals"],
    select: (data: any) => data.find((b: any) => b.id === bookingId)
  });

  const handleAutomatedBillingCalculation = (billingData: any) => {
    setCalculatedBilling(billingData);
    // Auto-populate the form with calculated values
    form.setValue("actualAmount", billingData.actualAmount);
    form.setValue("extraCharges", billingData.totalExtraCharges);
    form.setValue("extraChargesReason", "Auto-calculated: " + (billingData.aiSuggestions?.costOptimization?.join(", ") || "Standard rates applied"));
    setShowAutomatedBilling(false);
    toast({
      title: "✅ RM Integration Complete",
      description: `Automated billing calculated: ₹${billingData.actualAmount.toFixed(2)} (with ₹${billingData.totalExtraCharges.toFixed(2)} optimized charges)`,
    });
  };

  return (
    <div className="space-y-6">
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
                        onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)}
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
                        onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)}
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
                    <FormLabel>Trip Start Time</FormLabel>
                    <FormControl>
                      <Input {...field} type="time" />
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
                    <FormLabel>Trip End Time</FormLabel>
                    <FormControl>
                      <Input {...field} type="time" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-medium">Billing Information</h4>
              <Button
                type="button"
                variant="outline"
                className="flex items-center gap-2"
                onClick={() => setShowAutomatedBilling(!showAutomatedBilling)}
              >
                <Calculator className="w-4 h-4" />
                {calculatedBilling ? "✅ Auto-Calculated" : "Auto Calculate"}
              </Button>
            </div>

            {showAutomatedBilling && booking && (
              <Card className="border-purple-200 bg-purple-50/50">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-purple-700">
                    <Zap className="w-5 h-5" />
                    Revenue Management - Automated Billing
                  </CardTitle>
                  <CardDescription>
                    AI-powered billing calculation with cost optimization suggestions
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <AutomatedBilling 
                    booking={{...booking, ...form.getValues()}} 
                    onCalculate={handleAutomatedBillingCalculation}
                  />
                </CardContent>
              </Card>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="actualAmount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Actual Amount (₹) {calculatedBilling && "🤖"}</FormLabel>
                    <FormControl>
                      <Input 
                        {...field} 
                        type="number" 
                        step="0.01"
                        placeholder="Enter actual billing amount"
                        value={field.value || ""}
                        onChange={(e) => field.onChange(e.target.value ? parseFloat(e.target.value) : undefined)}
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
                    <FormLabel>Extra Charges (₹) {calculatedBilling && "🤖"}</FormLabel>
                    <FormControl>
                      <Input 
                        {...field} 
                        type="number" 
                        step="0.01"
                        placeholder="Any additional charges"
                        value={field.value || ""}
                        onChange={(e) => field.onChange(e.target.value ? parseFloat(e.target.value) : undefined)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="extraChargesReason"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Extra Charges Reason {calculatedBilling && "🤖"}</FormLabel>
                  <FormControl>
                    <Textarea 
                      {...field} 
                      placeholder="Explain any extra charges"
                      rows={2}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="flex gap-3 pt-4">
            <Button 
              type="submit" 
              className="bg-green-600 hover:bg-green-700 text-white"
              disabled={completeTripMutation.isPending}
            >
              {completeTripMutation.isPending ? "Completing..." : "Complete Trip"}
            </Button>
            {calculatedBilling && (
              <div className="text-sm text-green-600 flex items-center gap-1">
                <Zap className="w-4 h-4" />
                RM Integration Active - Auto-calculated billing applied
              </div>
            )}
          </div>
        </form>
      </Form>
    </div>
  );
}
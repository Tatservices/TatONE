import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { Calculator, TrendingUp, DollarSign, Download } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import type { ClientRate } from "@shared/schema";

interface EnhancedBillingFormProps {
  form: any;
  booking: any;
  clientId?: string;
  onLoadRates?: (rates: any) => void;
}

export default function EnhancedBillingForm({ form, booking, clientId, onLoadRates }: EnhancedBillingFormProps) {
  const { toast } = useToast();
  
  // Fetch client rates for auto-populating rate fields
  const { data: clientRates } = useQuery<ClientRate[]>({
    queryKey: ['/api/client-rates', clientId],
    enabled: !!clientId,
  });

  const loadRatesFromCard = () => {
    if (!clientRates || clientRates.length === 0) {
      toast({
        title: "No Rate Cards Found",
        description: "No rate cards found for this client. Please create rate cards first.",
        variant: "destructive",
      });
      return;
    }

    // Get the most recent active rate card for the client
    const activeRate = clientRates.find(rate => 
      rate.isActive && 
      rate.serviceType?.toLowerCase().includes('car') || rate.serviceType?.toLowerCase().includes('rental')
    ) || clientRates[0];

    if (activeRate) {
      // Auto-populate the form with rate card data
      form.setValue('basicSlabRate', activeRate.baseRate?.toString() || '');
      form.setValue('extraKmRate', activeRate.extraKmsRate?.toString() || '');
      form.setValue('extraHourRate', activeRate.extraHourRate?.toString() || '');
      
      // Set standard slab values if not already set
      if (!form.getValues('slabKms')) {
        form.setValue('slabKms', '50'); // Default 50 km slab
      }
      if (!form.getValues('slabHours')) {
        form.setValue('slabHours', '8'); // Default 8 hour slab
      }

      toast({
        title: "Rates Loaded",
        description: `Loaded rates from ${activeRate.serviceType} - ${activeRate.vehicleType} rate card`,
      });

      if (onLoadRates) {
        onLoadRates(activeRate);
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Rate Structure Configuration */}
      <Card className="border-purple-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-purple-600" />
            Rate Structure (For Auto-Billing)
          </CardTitle>
          <CardDescription>
            Configure rate structure to enable automated billing calculations
          </CardDescription>
          <div className="flex justify-end mt-2">
            <Button 
              type="button"
              variant="outline" 
              size="sm"
              onClick={loadRatesFromCard}
              disabled={!clientId}
              className="text-xs"
            >
              <Download className="w-3 h-3 mr-1" />
              Load from Rate Card
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-3 gap-4">
            <FormField
              control={form.control}
              name="basicSlabRate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Basic Slab Rate (₹)</FormLabel>
                  <FormControl>
                    <Input {...field} type="number" step="0.01" placeholder="2300" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="slabKms"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Slab KMs</FormLabel>
                  <FormControl>
                    <Input {...field} type="number" placeholder="50" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="slabHours"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Slab Hours</FormLabel>
                  <FormControl>
                    <Input {...field} type="number" placeholder="8" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="extraKmRate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Extra KM Rate (₹/km)</FormLabel>
                  <FormControl>
                    <Input {...field} type="number" step="0.01" placeholder="18" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="extraHourRate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Extra Hour Rate (₹/hr)</FormLabel>
                  <FormControl>
                    <Input {...field} type="number" step="0.01" placeholder="225" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </CardContent>
      </Card>

      {/* Additional Charges */}
      <Card className="border-green-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-green-600" />
            Additional Charges
          </CardTitle>
          <CardDescription>
            Additional fees and charges as per rate card
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-3 gap-4">
            <FormField
              control={form.control}
              name="driverBata"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Driver Bata (₹)</FormLabel>
                  <FormControl>
                    <Input {...field} type="number" step="0.01" placeholder="0" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="permitCharges"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Permit Charges (₹)</FormLabel>
                  <FormControl>
                    <Input {...field} type="number" step="0.01" placeholder="0" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="parkingToll"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Parking/Toll (₹)</FormLabel>
                  <FormControl>
                    <Input {...field} type="number" step="0.01" placeholder="0" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </CardContent>
      </Card>

      {/* Standard Billing Fields */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calculator className="w-5 h-5 text-blue-600" />
            Billing Information
          </CardTitle>
          <CardDescription>Final billing amounts and calculations</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="estimatedAmount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Estimated Amount (₹)</FormLabel>
                  <FormControl>
                    <Input {...field} type="number" step="0.01" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="actualAmount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Actual Amount (₹)</FormLabel>
                  <FormControl>
                    <Input {...field} type="number" step="0.01" />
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
                  <FormLabel>Extra Charges (₹)</FormLabel>
                  <FormControl>
                    <Input {...field} type="number" step="0.01" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="extraChargesReason"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Extra Charges Reason</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
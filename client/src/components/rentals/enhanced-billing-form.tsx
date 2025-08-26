import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Calculator, TrendingUp, DollarSign } from "lucide-react";

interface EnhancedBillingFormProps {
  form: any;
  booking: any;
}

export default function EnhancedBillingForm({ form, booking }: EnhancedBillingFormProps) {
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
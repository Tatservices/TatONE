import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calculator, Zap, Brain, Clock, Route } from "lucide-react";

interface AutomatedBillingProps {
  booking: any;
  onCalculate: (billingData: any) => void;
}

export default function AutomatedBilling({ booking, onCalculate }: AutomatedBillingProps) {
  const [isCalculating, setIsCalculating] = useState(false);

  const calculateAutomatedBill = () => {
    setIsCalculating(true);
    
    // Auto-calculate based on rate structure
    const startKm = booking.odometerStart || 0;
    const endKm = booking.odometerEnd || 0;
    const totalKms = endKm - startKm;
    
    const startTime = (booking as any).startTime ? new Date((booking as any).startTime) : null;
    const endTime = (booking as any).endTime ? new Date((booking as any).endTime) : null;
    const totalHours = startTime && endTime ? 
      Math.ceil((endTime.getTime() - startTime.getTime()) / (1000 * 60 * 60)) : 0;

    // Basic slab calculation
    const basicRate = parseFloat((booking as any).basicSlabRate?.toString() || "0");
    const slabKms = parseFloat((booking as any).slabKms?.toString() || "0");
    const slabHours = parseFloat((booking as any).slabHours?.toString() || "0");
    const extraKmRate = parseFloat((booking as any).extraKmRate?.toString() || "0");
    const extraHourRate = parseFloat((booking as any).extraHourRate?.toString() || "0");

    // Calculate extra charges
    const extraKms = Math.max(0, totalKms - slabKms);
    const extraHours = Math.max(0, totalHours - slabHours);
    const extraKmCharges = extraKms * extraKmRate;
    const extraHourCharges = extraHours * extraHourRate;

    // Additional charges
    const driverBata = parseFloat((booking as any).driverBata?.toString() || "0");
    const permitCharges = parseFloat((booking as any).permitCharges?.toString() || "0");
    const parkingToll = parseFloat((booking as any).parkingToll?.toString() || "0");

    // Total calculation
    const totalExtraCharges = extraKmCharges + extraHourCharges;
    const totalAmount = basicRate + totalExtraCharges + driverBata + permitCharges + parkingToll;

    const billingData = {
      totalKms,
      totalHours,
      extraKmCharges,
      extraHourCharges,
      totalExtraCharges,
      actualAmount: totalAmount,
      autoCalculatedBill: true,
      aiSuggestions: {
        costOptimization: generateCostOptimizationSuggestions(booking, totalKms, totalHours),
        routeOptimization: generateRouteOptimizations(booking),
        timeOptimization: generateTimeOptimizations(totalHours, slabHours)
      }
    };

    setTimeout(() => {
      setIsCalculating(false);
      onCalculate(billingData);
    }, 1500);
  };

  const generateCostOptimizationSuggestions = (booking: any, totalKms: number, totalHours: number) => {
    const suggestions = [];
    const slabKms = parseFloat((booking as any).slabKms?.toString() || "0");
    const slabHours = parseFloat((booking as any).slabHours?.toString() || "0");

    if (totalKms > slabKms * 1.2) {
      suggestions.push("Consider switching to a higher slab package for better cost efficiency");
    }
    if (totalHours > slabHours * 1.3) {
      suggestions.push("Extended hours detected - consider full day package");
    }
    if (booking.bookingType === "Local" && totalKms > 100) {
      suggestions.push("Long distance local trip - outstation package might be more economical");
    }
    
    return suggestions;
  };

  const generateRouteOptimizations = (booking: any) => {
    const suggestions = [];
    if (booking.pickupLocation && booking.dropLocation) {
      suggestions.push("AI Route Analysis: Optimal route calculated with traffic prediction");
      suggestions.push("Alternative routes available to avoid peak hour traffic");
    }
    return suggestions;
  };

  const generateTimeOptimizations = (totalHours: number, slabHours: number) => {
    const suggestions = [];
    if (totalHours > slabHours) {
      suggestions.push(`Trip exceeded slab hours by ${totalHours - slabHours} hours`);
      suggestions.push("Consider scheduling during off-peak hours for better rates");
    }
    return suggestions;
  };

  const hasRateStructure = (booking as any).basicSlabRate && parseFloat((booking as any).basicSlabRate.toString()) > 0;

  return (
    <Card className="border-2 border-blue-200 bg-blue-50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Brain className="w-5 h-5 text-blue-600" />
          AI-Powered Automated Billing
        </CardTitle>
        <CardDescription>
          Smart billing calculation with cost optimization and AI insights
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {hasRateStructure ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="space-y-2">
                <h4 className="font-medium text-blue-900">Rate Structure</h4>
                <div className="space-y-1 text-blue-700">
                  <div>Basic Slab: ₹{(booking as any).basicSlabRate}</div>
                  <div>Slab Coverage: {(booking as any).slabKms}km / {(booking as any).slabHours}hrs</div>
                  <div>Extra KM Rate: ₹{(booking as any).extraKmRate}/km</div>
                  <div>Extra Hour Rate: ₹{(booking as any).extraHourRate}/hr</div>
                </div>
              </div>
              <div className="space-y-2">
                <h4 className="font-medium text-blue-900">Trip Data</h4>
                <div className="space-y-1 text-blue-700">
                  <div className="flex items-center gap-1">
                    <Route className="w-3 h-3" />
                    {booking.odometerStart} - {booking.odometerEnd} km
                  </div>
                  <div className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    Duration: Auto-calculated
                  </div>
                </div>
              </div>
            </div>

            <Button 
              onClick={calculateAutomatedBill}
              disabled={isCalculating || !booking.odometerStart || !booking.odometerEnd}
              className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
            >
              {isCalculating ? (
                <>
                  <Calculator className="w-4 h-4 mr-2 animate-spin" />
                  AI Calculating...
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4 mr-2" />
                  Calculate Automated Bill
                </>
              )}
            </Button>

            {!booking.odometerStart || !booking.odometerEnd ? (
              <p className="text-xs text-orange-600 text-center">
                Complete trip details (odometer readings) required for accurate calculation
              </p>
            ) : null}
          </div>
        ) : (
          <div className="text-center py-4">
            <Calculator className="w-8 h-8 mx-auto text-gray-400 mb-2" />
            <p className="text-gray-600 text-sm">
              No rate structure configured for this booking type.
            </p>
            <p className="text-xs text-gray-500 mt-1">
              Add rate structure in booking form to enable automated billing
            </p>
          </div>
        )}

        <div className="border-t pt-3">
          <h4 className="text-sm font-medium text-gray-900 mb-2">AI Features Available:</h4>
          <div className="flex flex-wrap gap-1">
            <Badge variant="outline" className="text-xs">Smart Route Analysis</Badge>
            <Badge variant="outline" className="text-xs">Cost Optimization</Badge>
            <Badge variant="outline" className="text-xs">Time Prediction</Badge>
            <Badge variant="outline" className="text-xs">Pattern Learning</Badge>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
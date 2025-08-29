import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { 
  Play, 
  Square, 
  Clock, 
  MapPin, 
  Fuel, 
  CreditCard, 
  FileText,
  Calculator,
  Moon,
  Sun,
  Receipt
} from "lucide-react";

interface TripLifecycleProps {
  bookingId: string;
  rateCardId?: string;
  vehicleClass: string;
  bookingType: string;
}

interface TripData {
  id: string;
  status: string;
  openKm?: number;
  openTime?: Date;
  closeKm?: number;
  closeTime?: Date;
  tollAmount?: number;
  parkingAmount?: number;
  permitAmount?: number;
  otherAmount?: number;
  actualPickupLocation?: string;
  actualDropLocation?: string;
  remarks?: string;
}

interface RateCalculation {
  baseAmount: number;
  extraKmAmount: number;
  extraHrAmount: number;
  daDayAmount: number;
  daNightAmount: number;
  tollAmount: number;
  parkingAmount: number;
  permitAmount: number;
  otherAmount: number;
  subtotalAmount: number;
  gstAmount: number;
  finalAmount: number;
  nightAllowanceApplied: boolean;
}

export default function TripLifecycle({ bookingId, rateCardId, vehicleClass, bookingType }: TripLifecycleProps) {
  const [tripData, setTripData] = useState<TripData | null>(null);
  const [openKm, setOpenKm] = useState<string>("");
  const [closeKm, setCloseKm] = useState<string>("");
  const [tollAmount, setTollAmount] = useState<string>("");
  const [parkingAmount, setParkingAmount] = useState<string>("");
  const [permitAmount, setPermitAmount] = useState<string>("");
  const [otherAmount, setOtherAmount] = useState<string>("");
  const [actualPickupLocation, setActualPickupLocation] = useState<string>("");
  const [actualDropLocation, setActualDropLocation] = useState<string>("");
  const [remarks, setRemarks] = useState<string>("");
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch trip log data
  const { data: trip, isLoading } = useQuery({
    queryKey: ["/api/trip-logs", bookingId],
    queryFn: async () => {
      const response = await fetch(`/api/trip-logs/${bookingId}`);
      if (!response.ok) return null;
      return response.json();
    },
  });

  // Fetch rate card for billing calculation
  const { data: rateCard } = useQuery({
    queryKey: ["/api/rate-cards", rateCardId],
    queryFn: async () => {
      if (!rateCardId) return null;
      const response = await fetch(`/api/rate-cards/${rateCardId}`);
      if (!response.ok) return null;
      return response.json();
    },
    enabled: !!rateCardId,
  });

  useEffect(() => {
    if (trip) {
      setTripData(trip);
      setOpenKm(trip.openKm?.toString() || "");
      setCloseKm(trip.closeKm?.toString() || "");
      setTollAmount(trip.tollAmount?.toString() || "");
      setParkingAmount(trip.parkingAmount?.toString() || "");
      setPermitAmount(trip.permitAmount?.toString() || "");
      setOtherAmount(trip.otherAmount?.toString() || "");
      setActualPickupLocation(trip.actualPickupLocation || "");
      setActualDropLocation(trip.actualDropLocation || "");
      setRemarks(trip.remarks || "");
    }
  }, [trip]);

  // Start trip mutation
  const startTripMutation = useMutation({
    mutationFn: async (data: { openKm: number; actualPickupLocation: string }) => {
      return apiRequest("POST", `/api/trip-logs/${bookingId}/start`, {
        openKm: data.openKm,
        openTime: new Date().toISOString(),
        actualPickupLocation: data.actualPickupLocation,
      });
    },
    onSuccess: () => {
      toast({ title: "Success", description: "Trip started successfully" });
      queryClient.invalidateQueries({ queryKey: ["/api/trip-logs", bookingId] });
    },
    onError: (error: any) => {
      toast({ 
        title: "Error", 
        description: error.message || "Failed to start trip",
        variant: "destructive" 
      });
    },
  });

  // Complete trip mutation
  const completeTripMutation = useMutation({
    mutationFn: async (data: { 
      closeKm: number; 
      actualDropLocation: string;
      tollAmount: number;
      parkingAmount: number;
      permitAmount: number;
      otherAmount: number;
      remarks?: string;
    }) => {
      return apiRequest("POST", `/api/trip-logs/${bookingId}/complete`, {
        closeKm: data.closeKm,
        closeTime: new Date().toISOString(),
        actualDropLocation: data.actualDropLocation,
        tollAmount: data.tollAmount,
        parkingAmount: data.parkingAmount,
        permitAmount: data.permitAmount,
        otherAmount: data.otherAmount,
        remarks: data.remarks,
      });
    },
    onSuccess: () => {
      toast({ title: "Success", description: "Trip completed successfully" });
      queryClient.invalidateQueries({ queryKey: ["/api/trip-logs", bookingId] });
      // Trigger billing calculation
      generateBillMutation.mutate();
    },
    onError: (error: any) => {
      toast({ 
        title: "Error", 
        description: error.message || "Failed to complete trip",
        variant: "destructive" 
      });
    },
  });

  // Generate bill mutation
  const generateBillMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", `/api/billing/${bookingId}/generate`);
    },
    onSuccess: () => {
      toast({ title: "Success", description: "Bill generated successfully" });
      queryClient.invalidateQueries({ queryKey: ["/api/billing", bookingId] });
    },
    onError: (error: any) => {
      toast({ 
        title: "Warning", 
        description: "Trip completed but billing failed. Please generate manually.",
        variant: "destructive" 
      });
    },
  });

  const handleStartTrip = () => {
    if (!openKm || !actualPickupLocation) {
      toast({ 
        title: "Error", 
        description: "Please enter opening KM and pickup location",
        variant: "destructive" 
      });
      return;
    }

    startTripMutation.mutate({
      openKm: parseInt(openKm),
      actualPickupLocation,
    });
  };

  const handleCompleteTrip = () => {
    if (!closeKm || !actualDropLocation) {
      toast({ 
        title: "Error", 
        description: "Please enter closing KM and drop location",
        variant: "destructive" 
      });
      return;
    }

    if (parseInt(closeKm) <= parseInt(openKm)) {
      toast({ 
        title: "Error", 
        description: "Closing KM must be greater than opening KM",
        variant: "destructive" 
      });
      return;
    }

    completeTripMutation.mutate({
      closeKm: parseInt(closeKm),
      actualDropLocation,
      tollAmount: parseFloat(tollAmount) || 0,
      parkingAmount: parseFloat(parkingAmount) || 0,
      permitAmount: parseFloat(permitAmount) || 0,
      otherAmount: parseFloat(otherAmount) || 0,
      remarks,
    });
  };

  // Calculate night allowance
  const calculateNightAllowance = (): boolean => {
    if (!tripData?.openTime || !tripData?.closeTime) return false;
    
    const startTime = new Date(tripData.openTime);
    const endTime = new Date(tripData.closeTime);
    
    // Check if trip overlaps 10PM - 6AM
    const startHour = startTime.getHours();
    const endHour = endTime.getHours();
    
    return (startHour >= 22 || startHour <= 6) || (endHour >= 22 || endHour <= 6);
  };

  // Calculate trip duration in hours
  const getTripDuration = (): number => {
    if (!tripData?.openTime || !tripData?.closeTime) return 0;
    
    const startTime = new Date(tripData.openTime);
    const endTime = new Date(tripData.closeTime);
    
    return Math.round((endTime.getTime() - startTime.getTime()) / (1000 * 60 * 60));
  };

  // Calculate total KMs
  const getTotalKms = (): number => {
    if (!tripData?.openKm || !tripData?.closeKm) return 0;
    return tripData.closeKm - tripData.openKm;
  };

  const isStarted = tripData?.openTime;
  const isCompleted = tripData?.closeTime;
  const nightAllowanceApplied = calculateNightAllowance();

  if (isLoading) {
    return <div className="animate-pulse">Loading trip data...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Trip Status Header */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Trip Lifecycle
            </div>
            <div className="flex gap-2">
              {!isStarted && (
                <Badge variant="outline">Not Started</Badge>
              )}
              {isStarted && !isCompleted && (
                <Badge variant="default" className="bg-blue-600">In Progress</Badge>
              )}
              {isCompleted && (
                <Badge variant="default" className="bg-green-600">Completed</Badge>
              )}
              {nightAllowanceApplied && (
                <Badge variant="outline" className="border-purple-600 text-purple-600">
                  <Moon className="h-3 w-3 mr-1" />
                  Night Allowance
                </Badge>
              )}
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isCompleted && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              <div className="text-center p-4 bg-blue-50 rounded-lg">
                <div className="text-2xl font-bold text-blue-600">{getTotalKms()}</div>
                <div className="text-sm text-blue-700">Total KMs</div>
              </div>
              <div className="text-center p-4 bg-green-50 rounded-lg">
                <div className="text-2xl font-bold text-green-600">{getTripDuration()}</div>
                <div className="text-sm text-green-700">Hours</div>
              </div>
              <div className="text-center p-4 bg-purple-50 rounded-lg">
                <div className="text-2xl font-bold text-purple-600">
                  {nightAllowanceApplied ? "Yes" : "No"}
                </div>
                <div className="text-sm text-purple-700">Night Allowance</div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Trip Start Section */}
      {!isStarted && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Play className="h-5 w-5 text-green-600" />
              Start Trip
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="open-km">Opening KM Reading *</Label>
                <Input
                  id="open-km"
                  type="number"
                  value={openKm}
                  onChange={(e) => setOpenKm(e.target.value)}
                  placeholder="Enter vehicle KM reading"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="pickup-location">Actual Pickup Location *</Label>
                <Input
                  id="pickup-location"
                  value={actualPickupLocation}
                  onChange={(e) => setActualPickupLocation(e.target.value)}
                  placeholder="Enter actual pickup address"
                />
              </div>
            </div>
            <Button 
              onClick={handleStartTrip}
              disabled={startTripMutation.isPending}
              className="w-full"
            >
              {startTripMutation.isPending ? "Starting..." : "Start Trip"}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Trip Complete Section */}
      {isStarted && !isCompleted && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Square className="h-5 w-5 text-red-600" />
              Complete Trip
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="close-km">Closing KM Reading *</Label>
                <Input
                  id="close-km"
                  type="number"
                  value={closeKm}
                  onChange={(e) => setCloseKm(e.target.value)}
                  placeholder="Enter final KM reading"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="drop-location">Actual Drop Location *</Label>
                <Input
                  id="drop-location"
                  value={actualDropLocation}
                  onChange={(e) => setActualDropLocation(e.target.value)}
                  placeholder="Enter actual drop address"
                />
              </div>
            </div>

            {/* Additional Charges */}
            <div className="space-y-4">
              <h4 className="font-medium flex items-center gap-2">
                <Receipt className="h-4 w-4" />
                Additional Charges
              </h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="toll">Toll Amount</Label>
                  <Input
                    id="toll"
                    type="number"
                    step="0.01"
                    value={tollAmount}
                    onChange={(e) => setTollAmount(e.target.value)}
                    placeholder="0.00"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="parking">Parking Amount</Label>
                  <Input
                    id="parking"
                    type="number"
                    step="0.01"
                    value={parkingAmount}
                    onChange={(e) => setParkingAmount(e.target.value)}
                    placeholder="0.00"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="permit">Permit Amount</Label>
                  <Input
                    id="permit"
                    type="number"
                    step="0.01"
                    value={permitAmount}
                    onChange={(e) => setPermitAmount(e.target.value)}
                    placeholder="0.00"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="other">Other Amount</Label>
                  <Input
                    id="other"
                    type="number"
                    step="0.01"
                    value={otherAmount}
                    onChange={(e) => setOtherAmount(e.target.value)}
                    placeholder="0.00"
                  />
                </div>
              </div>
            </div>

            {/* Remarks */}
            <div className="space-y-2">
              <Label htmlFor="remarks">Trip Remarks</Label>
              <Textarea
                id="remarks"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Any additional notes about the trip..."
                rows={3}
              />
            </div>

            <Button 
              onClick={handleCompleteTrip}
              disabled={completeTripMutation.isPending}
              className="w-full"
            >
              {completeTripMutation.isPending ? "Completing..." : "Complete Trip & Generate Bill"}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Trip Summary (for completed trips) */}
      {isCompleted && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Trip Summary
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <h4 className="font-medium">Trip Details</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>Start Time:</span>
                    <span>{tripData?.openTime ? new Date(tripData.openTime).toLocaleString() : "N/A"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>End Time:</span>
                    <span>{tripData?.closeTime ? new Date(tripData.closeTime).toLocaleString() : "N/A"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Duration:</span>
                    <span>{getTripDuration()} hours</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Distance:</span>
                    <span>{getTotalKms()} KMs</span>
                  </div>
                </div>
              </div>
              
              <div className="space-y-3">
                <h4 className="font-medium">Additional Charges</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>Toll:</span>
                    <span>₹{tripData?.tollAmount || 0}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Parking:</span>
                    <span>₹{tripData?.parkingAmount || 0}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Permit:</span>
                    <span>₹{tripData?.permitAmount || 0}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Other:</span>
                    <span>₹{tripData?.otherAmount || 0}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 flex gap-4">
              <Button variant="outline" className="flex items-center gap-2">
                <Calculator className="h-4 w-4" />
                View Bill
              </Button>
              <Button variant="outline" className="flex items-center gap-2">
                <FileText className="h-4 w-4" />
                Generate Invoice
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
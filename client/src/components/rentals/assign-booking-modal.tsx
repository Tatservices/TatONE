import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { ExpiryBadge, getVehicleExpiredFlags, getDriverExpiredFlags } from "./expiry-badge";
import { Car, User, AlertTriangle, Phone } from "lucide-react";

interface AssignmentSelection {
  type: "vendor" | "roster" | "manual";
  driverId?: string;
  vehicleId?: string;
  vendorId?: string;
  manual?: {
    driverName: string;
    phone: string;
    vehicleReg: string;
    make: string;
    model: string;
  };
  overrideReason?: string;
}

interface AssignBookingModalProps {
  booking: any;
  isOpen: boolean;
  onClose: (success?: boolean) => void;
}

export function AssignBookingModal({ booking, isOpen, onClose }: AssignBookingModalProps) {
  const [selection, setSelection] = useState<AssignmentSelection>({ type: "vendor" });
  const [showOverride, setShowOverride] = useState(false);
  const [overrideReason, setOverrideReason] = useState("");
  const { toast } = useToast();

  // Mock data - replace with actual API calls
  const vendors = [
    { id: "1", name: "Ramesh Transport Services" },
    { id: "2", name: "Suresh Cab Services" },
    { id: "3", name: "City Taxi Partners" },
  ];

  const vehicles = [
    {
      id: "1",
      registrationNumber: "KA-01-AB-1234",
      make: "Maruti",
      model: "Swift",
      vendorId: "1",
      vendorName: "Ramesh Transport Services",
      rcExpiryDate: "2025-06-15",
      fitnessExpiryDate: "2024-12-20",
      permitExpiryDate: "2025-08-10",
      insuranceExpiryDate: "2025-03-15",
      pucExpiryDate: "2024-09-10",
      roadTaxExpiryDate: "2025-01-15",
    },
    {
      id: "2",
      registrationNumber: "KA-02-CD-5678",
      make: "Toyota",
      model: "Innova",
      vendorId: "2",
      vendorName: "Suresh Cab Services",
      rcExpiryDate: "2026-12-20",
      fitnessExpiryDate: "2025-11-15",
      permitExpiryDate: "2025-09-20",
      insuranceExpiryDate: "2025-01-10",
      pucExpiryDate: "2025-03-05",
      roadTaxExpiryDate: "2025-02-28",
    },
  ];

  const drivers = [
    {
      id: "1",
      name: "Rajesh Kumar",
      phone: "9876543210",
      licenseNumber: "KA2020123456",
      licenseExpiryDate: "2024-11-20",
      vendorId: "1",
      vendorName: "Ramesh Transport Services",
    },
    {
      id: "2",
      name: "Suresh Reddy",
      phone: "9123456780",
      licenseNumber: "KA2021789012",
      licenseExpiryDate: "2026-05-15",
      vendorId: "2",
      vendorName: "Suresh Cab Services",
    },
  ];

  const checkCompliance = (entity: any, type: "vehicle" | "driver") => {
    const flags = type === "vehicle" 
      ? getVehicleExpiredFlags(entity) 
      : getDriverExpiredFlags(entity);
    return { ok: flags.length === 0, flags };
  };

  const getSelectedDriver = () => drivers.find(d => d.id === selection.driverId);
  const getSelectedVehicle = () => vehicles.find(v => v.id === selection.vehicleId);

  const canAssign = () => {
    if (selection.type === "manual") return true;
    
    const driver = getSelectedDriver();
    const vehicle = getSelectedVehicle();
    
    const driverCompliance = driver ? checkCompliance(driver, "driver") : { ok: true, flags: [] };
    const vehicleCompliance = vehicle ? checkCompliance(vehicle, "vehicle") : { ok: true, flags: [] };
    
    return driverCompliance.ok && vehicleCompliance.ok;
  };

  const handleAssign = async () => {
    const driver = getSelectedDriver();
    const vehicle = getSelectedVehicle();
    
    // Check compliance
    const driverCompliance = driver ? checkCompliance(driver, "driver") : { ok: true, flags: [] };
    const vehicleCompliance = vehicle ? checkCompliance(vehicle, "vehicle") : { ok: true, flags: [] };
    
    const hasExpiredDocs = !driverCompliance.ok || !vehicleCompliance.ok;
    
    if (hasExpiredDocs && !overrideReason) {
      const errors = [];
      if (!driverCompliance.ok) errors.push(`Driver: ${driverCompliance.flags.join(", ")}`);
      if (!vehicleCompliance.ok) errors.push(`Vehicle: ${vehicleCompliance.flags.join(", ")}`);
      
      toast({
        title: "Expired Documents Found",
        description: `Cannot assign: ${errors.join("; ")}. Provide override reason to proceed.`,
        variant: "destructive",
      });
      setShowOverride(true);
      return;
    }

    try {
      // Simulate API call
      console.log("Assigning booking:", {
        bookingId: booking.id,
        selection,
        overrideReason: hasExpiredDocs ? overrideReason : undefined,
      });

      toast({
        title: "Assignment Successful",
        description: "Booking has been assigned successfully.",
      });
      
      onClose(true);
    } catch (error) {
      toast({
        title: "Assignment Failed",
        description: "Failed to assign booking. Please try again.",
        variant: "destructive",
      });
    }
  };

  const filteredVehicles = selection.vendorId 
    ? vehicles.filter(v => v.vendorId === selection.vendorId)
    : vehicles;
    
  const filteredDrivers = selection.vendorId 
    ? drivers.filter(d => d.vendorId === selection.vendorId)
    : drivers;

  return (
    <Dialog open={isOpen} onOpenChange={() => onClose(false)}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            Assign Booking #{booking?.id?.slice(-6)} - {booking?.clientName}
          </DialogTitle>
        </DialogHeader>

        <Tabs value={selection.type} onValueChange={(value: any) => setSelection({ type: value })}>
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="vendor">By Vendor</TabsTrigger>
            <TabsTrigger value="roster">By Roster</TabsTrigger>
            <TabsTrigger value="manual">Manual Entry</TabsTrigger>
          </TabsList>

          <TabsContent value="vendor" className="space-y-4">
            <div>
              <Label>Select Vendor</Label>
              <Select value={selection.vendorId} onValueChange={(value) => 
                setSelection(prev => ({ ...prev, vendorId: value, driverId: undefined, vehicleId: undefined }))
              }>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a vendor" />
                </SelectTrigger>
                <SelectContent>
                  {vendors.map(vendor => (
                    <SelectItem key={vendor.id} value={vendor.id}>
                      {vendor.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {selection.vendorId && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label>Select Driver</Label>
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {filteredDrivers.map(driver => {
                      const compliance = checkCompliance(driver, "driver");
                      return (
                        <Card key={driver.id} 
                              className={`cursor-pointer border-2 ${selection.driverId === driver.id ? 'border-blue-500' : 'border-gray-200'}`}
                              onClick={() => setSelection(prev => ({ ...prev, driverId: driver.id }))}>
                          <CardContent className="p-3">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <User className="h-4 w-4" />
                                <div>
                                  <div className="font-medium">{driver.name}</div>
                                  <div className="text-sm text-gray-500">{driver.phone}</div>
                                </div>
                              </div>
                              <div className="space-y-1">
                                <ExpiryBadge date={driver.licenseExpiryDate} label="License" />
                                {!compliance.ok && (
                                  <Badge variant="destructive" className="text-xs">
                                    <AlertTriangle className="h-3 w-3 mr-1" />
                                    Expired
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <Label>Select Vehicle</Label>
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {filteredVehicles.map(vehicle => {
                      const compliance = checkCompliance(vehicle, "vehicle");
                      return (
                        <Card key={vehicle.id}
                              className={`cursor-pointer border-2 ${selection.vehicleId === vehicle.id ? 'border-blue-500' : 'border-gray-200'}`}
                              onClick={() => setSelection(prev => ({ ...prev, vehicleId: vehicle.id }))}>
                          <CardContent className="p-3">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <Car className="h-4 w-4" />
                                <div>
                                  <div className="font-medium">{vehicle.registrationNumber}</div>
                                  <div className="text-sm text-gray-500">{vehicle.make} {vehicle.model}</div>
                                </div>
                              </div>
                              <div className="space-y-1">
                                <ExpiryBadge date={vehicle.roadTaxExpiryDate} label="Road Tax" />
                                <ExpiryBadge date={vehicle.insuranceExpiryDate} label="Insurance" />
                                {!compliance.ok && (
                                  <Badge variant="destructive" className="text-xs">
                                    <AlertTriangle className="h-3 w-3 mr-1" />
                                    {compliance.flags.length} Expired
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="roster" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label>All Drivers</Label>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {drivers.map(driver => {
                    const compliance = checkCompliance(driver, "driver");
                    return (
                      <Card key={driver.id}
                            className={`cursor-pointer border-2 ${selection.driverId === driver.id ? 'border-blue-500' : 'border-gray-200'}`}
                            onClick={() => setSelection(prev => ({ ...prev, driverId: driver.id }))}>
                        <CardContent className="p-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <User className="h-4 w-4" />
                              <div>
                                <div className="font-medium">{driver.name}</div>
                                <div className="text-sm text-gray-500">{driver.vendorName}</div>
                              </div>
                            </div>
                            <div className="space-y-1">
                              <ExpiryBadge date={driver.licenseExpiryDate} label="License" />
                              {!compliance.ok && (
                                <Badge variant="destructive" className="text-xs">
                                  <AlertTriangle className="h-3 w-3 mr-1" />
                                  Expired
                                </Badge>
                              )}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </div>

              <div>
                <Label>All Vehicles</Label>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {vehicles.map(vehicle => {
                    const compliance = checkCompliance(vehicle, "vehicle");
                    return (
                      <Card key={vehicle.id}
                            className={`cursor-pointer border-2 ${selection.vehicleId === vehicle.id ? 'border-blue-500' : 'border-gray-200'}`}
                            onClick={() => setSelection(prev => ({ ...prev, vehicleId: vehicle.id }))}>
                        <CardContent className="p-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Car className="h-4 w-4" />
                              <div>
                                <div className="font-medium">{vehicle.registrationNumber}</div>
                                <div className="text-sm text-gray-500">{vehicle.make} {vehicle.model}</div>
                              </div>
                            </div>
                            <div className="space-y-1">
                              <ExpiryBadge date={vehicle.roadTaxExpiryDate} label="Road Tax" />
                              <ExpiryBadge date={vehicle.insuranceExpiryDate} label="Insurance" />
                              {!compliance.ok && (
                                <Badge variant="destructive" className="text-xs">
                                  <AlertTriangle className="h-3 w-3 mr-1" />
                                  {compliance.flags.length} Expired
                                </Badge>
                              )}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="manual" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label>Driver Name</Label>
                <Input 
                  placeholder="Enter driver name"
                  value={selection.manual?.driverName || ""}
                  onChange={(e) => setSelection(prev => ({ 
                    ...prev, 
                    manual: { ...prev.manual, driverName: e.target.value } as any 
                  }))}
                />
              </div>
              <div>
                <Label>Phone Number</Label>
                <Input 
                  placeholder="Enter phone number"
                  value={selection.manual?.phone || ""}
                  onChange={(e) => setSelection(prev => ({ 
                    ...prev, 
                    manual: { ...prev.manual, phone: e.target.value } as any 
                  }))}
                />
              </div>
              <div>
                <Label>Vehicle Registration</Label>
                <Input 
                  placeholder="e.g., KA-01-AB-1234"
                  value={selection.manual?.vehicleReg || ""}
                  onChange={(e) => setSelection(prev => ({ 
                    ...prev, 
                    manual: { ...prev.manual, vehicleReg: e.target.value.toUpperCase() } as any 
                  }))}
                />
              </div>
              <div>
                <Label>Make</Label>
                <Input 
                  placeholder="e.g., Toyota"
                  value={selection.manual?.make || ""}
                  onChange={(e) => setSelection(prev => ({ 
                    ...prev, 
                    manual: { ...prev.manual, make: e.target.value } as any 
                  }))}
                />
              </div>
              <div>
                <Label>Model</Label>
                <Input 
                  placeholder="e.g., Innova"
                  value={selection.manual?.model || ""}
                  onChange={(e) => setSelection(prev => ({ 
                    ...prev, 
                    manual: { ...prev.manual, model: e.target.value } as any 
                  }))}
                />
              </div>
            </div>
          </TabsContent>
        </Tabs>

        {showOverride && (
          <div className="p-4 bg-red-50 border border-red-200 rounded">
            <Label className="text-red-700">Admin Override Reason (Required)</Label>
            <Input 
              className="mt-2"
              placeholder="Provide reason for assigning expired documents"
              value={overrideReason}
              onChange={(e) => setOverrideReason(e.target.value)}
            />
          </div>
        )}

        <div className="flex justify-end gap-2 pt-4 border-t">
          <Button variant="outline" onClick={() => onClose(false)}>
            Cancel
          </Button>
          <Button 
            onClick={handleAssign}
            disabled={(selection.type !== "manual" && (!canAssign() && !overrideReason))}
            className="bg-blue-600 hover:bg-blue-700"
          >
            Assign Booking
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useQuery } from "@tanstack/react-query";
import { Truck, User, Car, MapPin, Phone } from "lucide-react";

interface AssignmentToggleProps {
  onAssignmentChange: (assignment: AssignmentData) => void;
  initialMode?: 'vendor' | 'manual';
}

interface AssignmentData {
  mode: 'vendor' | 'manual';
  vendorId?: string;
  vehicleId?: string;
  driverId?: string;
  manualVendor?: string;
  manualDriver?: string;
  manualPhone?: string;
  manualVehicle?: string;
}

export default function AssignmentToggle({ onAssignmentChange, initialMode = 'vendor' }: AssignmentToggleProps) {
  const [assignmentMode, setAssignmentMode] = useState<'vendor' | 'manual'>(initialMode);
  const [selectedVendor, setSelectedVendor] = useState<string>("");
  const [selectedVehicle, setSelectedVehicle] = useState<string>("");
  const [selectedDriver, setSelectedDriver] = useState<string>("");
  
  // Manual assignment fields
  const [manualVendor, setManualVendor] = useState<string>("");
  const [manualDriver, setManualDriver] = useState<string>("");
  const [manualPhone, setManualPhone] = useState<string>("");
  const [manualVehicle, setManualVehicle] = useState<string>("");

  // Fetch transport vendors (from Service Partners)
  const { data: vendors } = useQuery({
    queryKey: ["/api/service-partners/transport-vendors"],
    queryFn: async () => {
      const response = await fetch("/api/service-partners");
      if (!response.ok) throw new Error("Failed to fetch vendors");
      const servicePartners = await response.json();
      
      return servicePartners.filter((partner: any) => 
        Array.isArray(partner.serviceCategories) && 
        partner.serviceCategories.some((cat: any) => 
          cat.category?.toLowerCase().includes('transport') || 
          cat.category?.toLowerCase().includes('car') ||
          cat.category?.toLowerCase().includes('vehicle')
        )
      );
    },
  });

  // Fetch vehicles for selected vendor
  const { data: vehicles } = useQuery({
    queryKey: ["/api/vehicles", selectedVendor],
    queryFn: async () => {
      if (!selectedVendor) return [];
      const response = await fetch(`/api/vehicles?vendorId=${selectedVendor}`);
      if (!response.ok) return [];
      return response.json();
    },
    enabled: !!selectedVendor && assignmentMode === 'vendor',
  });

  // Fetch drivers for selected vendor
  const { data: drivers } = useQuery({
    queryKey: ["/api/drivers", selectedVendor],
    queryFn: async () => {
      if (!selectedVendor) return [];
      const response = await fetch(`/api/drivers?vendorId=${selectedVendor}`);
      if (!response.ok) return [];
      return response.json();
    },
    enabled: !!selectedVendor && assignmentMode === 'vendor',
  });

  const handleModeChange = (isVendorMode: boolean) => {
    const newMode = isVendorMode ? 'vendor' : 'manual';
    setAssignmentMode(newMode);
    
    // Reset all selections when switching modes
    setSelectedVendor("");
    setSelectedVehicle("");
    setSelectedDriver("");
    setManualVendor("");
    setManualDriver("");
    setManualPhone("");
    setManualVehicle("");
    
    notifyChange(newMode);
  };

  const notifyChange = (mode = assignmentMode) => {
    const assignmentData: AssignmentData = {
      mode,
      ...(mode === 'vendor' ? {
        vendorId: selectedVendor,
        vehicleId: selectedVehicle,
        driverId: selectedDriver,
      } : {
        manualVendor,
        manualDriver,
        manualPhone,
        manualVehicle,
      })
    };
    
    onAssignmentChange(assignmentData);
  };

  const handleVendorChange = (vendorId: string) => {
    setSelectedVendor(vendorId);
    setSelectedVehicle(""); // Reset vehicle when vendor changes
    setSelectedDriver(""); // Reset driver when vendor changes
    notifyChange();
  };

  const handleVehicleChange = (vehicleId: string) => {
    setSelectedVehicle(vehicleId);
    notifyChange();
  };

  const handleDriverChange = (driverId: string) => {
    setSelectedDriver(driverId);
    notifyChange();
  };

  const handleManualFieldChange = (field: string, value: string) => {
    switch (field) {
      case 'vendor':
        setManualVendor(value);
        break;
      case 'driver':
        setManualDriver(value);
        break;
      case 'phone':
        setManualPhone(value);
        break;
      case 'vehicle':
        setManualVehicle(value);
        break;
    }
    
    // Use setTimeout to ensure state is updated before calling notifyChange
    setTimeout(notifyChange, 0);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Truck className="h-5 w-5" />
          Assignment Method
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Assignment Mode Toggle */}
        <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
          <div className="flex items-center space-x-4">
            <Label htmlFor="assignment-mode" className="text-sm font-medium">
              Assignment Type:
            </Label>
            <div className="flex items-center space-x-2">
              <span className={`text-sm ${assignmentMode === 'manual' ? 'font-medium text-blue-600' : 'text-gray-600'}`}>
                Manual Assign
              </span>
              <Switch
                id="assignment-mode"
                checked={assignmentMode === 'vendor'}
                onCheckedChange={handleModeChange}
              />
              <span className={`text-sm ${assignmentMode === 'vendor' ? 'font-medium text-blue-600' : 'text-gray-600'}`}>
                Assign from Vendor
              </span>
            </div>
          </div>
        </div>

        {/* Vendor Assignment Mode */}
        {assignmentMode === 'vendor' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Vendor Selection */}
              <div className="space-y-2">
                <Label htmlFor="vendor">Select Vendor</Label>
                <Select value={selectedVendor} onValueChange={handleVendorChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose vendor..." />
                  </SelectTrigger>
                  <SelectContent>
                    {vendors?.map((vendor: any) => (
                      <SelectItem key={vendor.id} value={vendor.id}>
                        <div className="flex items-center gap-2">
                          <Building className="h-4 w-4" />
                          {vendor.companyName}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Vehicle Selection */}
              <div className="space-y-2">
                <Label htmlFor="vehicle">Select Vehicle</Label>
                <Select 
                  value={selectedVehicle} 
                  onValueChange={handleVehicleChange}
                  disabled={!selectedVendor}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Choose vehicle..." />
                  </SelectTrigger>
                  <SelectContent>
                    {vehicles?.map((vehicle: any) => (
                      <SelectItem key={vehicle.id} value={vehicle.id}>
                        <div className="flex items-center gap-2">
                          <Car className="h-4 w-4" />
                          {vehicle.registrationNumber} - {vehicle.model}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Driver Selection */}
              <div className="space-y-2">
                <Label htmlFor="driver">Select Driver</Label>
                <Select 
                  value={selectedDriver} 
                  onValueChange={handleDriverChange}
                  disabled={!selectedVendor}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Choose driver..." />
                  </SelectTrigger>
                  <SelectContent>
                    {drivers?.map((driver: any) => (
                      <SelectItem key={driver.id} value={driver.id}>
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4" />
                          {driver.name} - {driver.phone}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {selectedVendor && (
              <div className="p-4 bg-blue-50 rounded-lg">
                <p className="text-sm text-blue-700">
                  ✓ System will auto-assign from vendor's available fleet and drivers
                </p>
              </div>
            )}
          </div>
        )}

        {/* Manual Assignment Mode */}
        {assignmentMode === 'manual' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="manual-vendor">Vendor/Company Name</Label>
                <Input
                  id="manual-vendor"
                  value={manualVendor}
                  onChange={(e) => handleManualFieldChange('vendor', e.target.value)}
                  placeholder="Enter vendor name..."
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="manual-driver">Driver Name</Label>
                <Input
                  id="manual-driver"
                  value={manualDriver}
                  onChange={(e) => handleManualFieldChange('driver', e.target.value)}
                  placeholder="Enter driver name..."
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="manual-phone">Driver Phone</Label>
                <Input
                  id="manual-phone"
                  value={manualPhone}
                  onChange={(e) => handleManualFieldChange('phone', e.target.value)}
                  placeholder="Enter phone number..."
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="manual-vehicle">Vehicle Details</Label>
                <Input
                  id="manual-vehicle"
                  value={manualVehicle}
                  onChange={(e) => handleManualFieldChange('vehicle', e.target.value)}
                  placeholder="Enter vehicle reg/model..."
                />
              </div>
            </div>

            <div className="p-4 bg-yellow-50 rounded-lg">
              <p className="text-sm text-yellow-700">
                ⚠️ Manual assignment - Ensure all details are accurate for customer communication
              </p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
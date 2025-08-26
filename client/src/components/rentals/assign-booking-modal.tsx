import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { AlertTriangle, CheckCircle, User, Wrench, Building2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CarRental, ServicePartner } from '@shared/schema';

interface SystemAssignmentData {
  mode: 'system';
  vendorId?: string;
  driverId?: string;
  vehicleId?: string;
  overrideReason?: string;
}

interface DirectAssignmentData {
  mode: 'direct';
  manualVendor?: string;
  manualDriver: string;
  manualPhone: string;
  manualVehicle: string;
  overrideReason?: string;
}

type AssignmentData = SystemAssignmentData | DirectAssignmentData;

interface AssignBookingModalProps {
  booking: CarRental | null;
  isOpen: boolean;
  onClose: () => void;
}

export function AssignBookingModal({ booking, isOpen, onClose }: AssignBookingModalProps) {
  const [activeTab, setActiveTab] = useState<'system' | 'direct' | 'partner'>('system');
  const [systemData, setSystemData] = useState<SystemAssignmentData>({
    mode: 'system',
    vendorId: '',
    driverId: '',
    vehicleId: '',
    overrideReason: ''
  });
  const [directData, setDirectData] = useState<DirectAssignmentData>({
    mode: 'direct',
    manualVendor: '',
    manualDriver: '',
    manualPhone: '',
    manualVehicle: '',
    overrideReason: ''
  });
  const [complianceIssues, setComplianceIssues] = useState<string[]>([]);
  const [showOverride, setShowOverride] = useState(false);

  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Get vendors for system allocation
  const { data: vendors = [] } = useQuery<ServicePartner[]>({
    queryKey: ['/api/service-partners'],
    enabled: isOpen
  });

  // Get drivers for assignment
  const { data: drivers = [] } = useQuery({
    queryKey: ['/api/drivers'],
    enabled: isOpen,
    queryFn: async () => {
      const token = localStorage.getItem('auth-token');
      const response = await fetch('/api/drivers', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      return response.json();
    }
  });

  // Get vehicles for assignment
  const { data: vehicles = [] } = useQuery({
    queryKey: ['/api/vehicles'],
    enabled: isOpen,
    queryFn: async () => {
      const token = localStorage.getItem('auth-token');
      const response = await fetch('/api/vehicles', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      return response.json();
    }
  });

  // Assignment mutation
  const assignMutation = useMutation({
    mutationFn: async (data: AssignmentData) => {
      const response = await fetch(`/api/car-rentals/${booking?.id}/assign`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(data)
      });

      if (!response.ok) {
        const error = await response.json();
        
        // Handle compliance issues
        if (error.error === 'expired_documents') {
          setComplianceIssues(error.details);
          setShowOverride(true);
          throw new Error('Compliance issues found');
        }
        
        throw new Error(error.error || 'Assignment failed');
      }

      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Booking assigned successfully",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/car-rentals'] });
      handleClose();
    },
    onError: (error) => {
      if (error.message !== 'Compliance issues found') {
        toast({
          title: "Error",
          description: error.message,
          variant: "destructive",
        });
      }
    }
  });

  const handleClose = () => {
    setSystemData({
      mode: 'system',
      vendorId: '',
      driverId: '',
      vehicleId: '',
      overrideReason: ''
    });
    setDirectData({
      mode: 'direct',
      manualVendor: '',
      manualDriver: '',
      manualPhone: '',
      manualVehicle: '',
      overrideReason: ''
    });
    setComplianceIssues([]);
    setShowOverride(false);
    setActiveTab('system');
    onClose();
  };

  const handleSubmit = () => {
    const data = activeTab === 'system' ? systemData : directData;
    
    // Validation
    if (activeTab === 'direct') {
      if (!directData.manualDriver || !directData.manualPhone || !directData.manualVehicle) {
        toast({
          title: "Error",
          description: "Driver name, phone, and vehicle are required for direct allocation",
          variant: "destructive",
        });
        return;
      }
      
      // Validate phone number
      if (!/^\d{10}$/.test(directData.manualPhone)) {
        toast({
          title: "Error", 
          description: "Phone number must be exactly 10 digits",
          variant: "destructive",
        });
        return;
      }
    }
    
    assignMutation.mutate(data);
  };

  const isFormValid = () => {
    if (activeTab === 'system') {
      return true; // System mode is always valid (vendor is optional)
    } else {
      return directData.manualDriver && 
             directData.manualPhone && 
             directData.manualVehicle &&
             /^\d{10}$/.test(directData.manualPhone);
    }
  };

  if (!booking) return null;

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Assign Booking: {booking.bookingId}</DialogTitle>
          <div className="text-sm text-muted-foreground">
            {booking.customerName} • {booking.pickupLocation} → {booking.dropLocation}
          </div>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as 'system' | 'direct' | 'partner')}>
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="system" className="flex items-center gap-2">
              <User className="h-4 w-4" />
              System Auto
            </TabsTrigger>
            <TabsTrigger value="partner" className="flex items-center gap-2">
              <Building2 className="h-4 w-4" />
              Partner Select
            </TabsTrigger>
            <TabsTrigger value="direct" className="flex items-center gap-2">
              <Wrench className="h-4 w-4" />
              Direct Entry
            </TabsTrigger>
          </TabsList>

          <TabsContent value="system" className="space-y-4">
            <div className="space-y-4">
              <div>
                <Label htmlFor="vendor">Vendor (Optional)</Label>
                <Select 
                  value={systemData.vendorId} 
                  onValueChange={(value) => setSystemData({...systemData, vendorId: value})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select vendor from master data" />
                  </SelectTrigger>
                  <SelectContent>
                    {vendors.map((vendor) => (
                      <SelectItem key={vendor.id} value={vendor.id}>
                        <div className="flex items-center justify-between w-full">
                          <span>{vendor.companyName}</span>
                          <Badge variant="outline" className="ml-2">
                            {vendor.rating ? `${vendor.rating}★` : 'New'}
                          </Badge>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground mt-1">
                  Select from registered vendors in your system
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="driver">Driver (Optional)</Label>
                  <Select 
                    value={systemData.driverId} 
                    onValueChange={(value) => setSystemData({...systemData, driverId: value})}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select driver" />
                    </SelectTrigger>
                    <SelectContent>
                      {drivers.map((driver: any) => (
                        <SelectItem key={driver.id} value={driver.id}>
                          <div className="flex items-center justify-between w-full">
                            <span>{driver.name}</span>
                            <Badge variant="outline" className="ml-2">
                              {driver.status === 'available' ? '✓' : 'Busy'}
                            </Badge>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label htmlFor="vehicle">Vehicle (Optional)</Label>
                  <Select 
                    value={systemData.vehicleId} 
                    onValueChange={(value) => setSystemData({...systemData, vehicleId: value})}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select vehicle" />
                    </SelectTrigger>
                    <SelectContent>
                      {vehicles.map((vehicle: any) => (
                        <SelectItem key={vehicle.id} value={vehicle.id}>
                          <div className="flex items-center justify-between w-full">
                            <span>{vehicle.registrationNumber} ({vehicle.model})</span>
                            <Badge variant="outline" className="ml-2">
                              {vehicle.status === 'available' ? '✓' : vehicle.status}
                            </Badge>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                <div className="flex items-center gap-2 text-blue-800">
                  <CheckCircle className="h-4 w-4" />
                  <span className="text-sm font-medium">System Allocation Benefits</span>
                </div>
                <ul className="text-xs text-blue-700 mt-1 space-y-1">
                  <li>• Automatic compliance checking</li>
                  <li>• Performance history tracking</li>
                  <li>• Integrated with master data</li>
                </ul>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="partner" className="space-y-4">
            <div className="space-y-4">
              <div>
                <Label htmlFor="partnerVendor">Select Partner/Vendor *</Label>
                <Select 
                  value={systemData.vendorId} 
                  onValueChange={(value) => setSystemData({...systemData, vendorId: value})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Choose from registered partners" />
                  </SelectTrigger>
                  <SelectContent>
                    {vendors.map((vendor) => (
                      <SelectItem key={vendor.id} value={vendor.id}>
                        <div className="flex items-center justify-between w-full">
                          <span>{vendor.companyName}</span>
                          <Badge variant="outline" className="ml-2">
                            {vendor.rating ? `${vendor.rating}★` : 'New'}
                          </Badge>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="partnerDriver">Driver from Partner</Label>
                  <Select 
                    value={systemData.driverId} 
                    onValueChange={(value) => setSystemData({...systemData, driverId: value})}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select driver" />
                    </SelectTrigger>
                    <SelectContent>
                      {drivers.filter((driver: any) => driver.vendorId === systemData.vendorId).map((driver: any) => (
                        <SelectItem key={driver.id} value={driver.id}>
                          <div className="flex items-center justify-between w-full">
                            <span>{driver.name}</span>
                            <Badge variant="outline" className="ml-2">
                              {driver.status === 'available' ? '✓' : 'Busy'}
                            </Badge>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label htmlFor="partnerVehicle">Vehicle from Partner</Label>
                  <Select 
                    value={systemData.vehicleId} 
                    onValueChange={(value) => setSystemData({...systemData, vehicleId: value})}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select vehicle" />
                    </SelectTrigger>
                    <SelectContent>
                      {vehicles.filter((vehicle: any) => vehicle.vendorId === systemData.vendorId).map((vehicle: any) => (
                        <SelectItem key={vehicle.id} value={vehicle.id}>
                          <div className="flex items-center justify-between w-full">
                            <span>{vehicle.registrationNumber} ({vehicle.model})</span>
                            <Badge variant="outline" className="ml-2">
                              {vehicle.status === 'available' ? '✓' : vehicle.status}
                            </Badge>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="p-3 bg-purple-50 rounded-lg border border-purple-200">
                <div className="flex items-center gap-2 text-purple-800">
                  <Building2 className="h-4 w-4" />
                  <span className="text-sm font-medium">Partner Assignment</span>
                </div>
                <p className="text-xs text-purple-700 mt-1">
                  Assign from specific partner's driver and vehicle roster. Partner rates and commissions apply.
                </p>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="direct" className="space-y-4">
            <div className="space-y-4">
              <div>
                <Label htmlFor="manualVendor">Vendor Name (Optional)</Label>
                <Input
                  placeholder="e.g., Elite Car Rentals"
                  value={directData.manualVendor}
                  onChange={(e) => setDirectData({...directData, manualVendor: e.target.value})}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="manualDriver">Driver Name *</Label>
                  <Input
                    placeholder="e.g., Rajesh Kumar"
                    value={directData.manualDriver}
                    onChange={(e) => setDirectData({...directData, manualDriver: e.target.value})}
                    className={!directData.manualDriver ? "border-red-300" : ""}
                  />
                </div>
                
                <div>
                  <Label htmlFor="manualPhone">Driver Phone *</Label>
                  <Input
                    placeholder="10-digit phone number"
                    value={directData.manualPhone}
                    onChange={(e) => setDirectData({...directData, manualPhone: e.target.value.replace(/\D/g, '').slice(0, 10)})}
                    className={!/^\d{10}$/.test(directData.manualPhone) && directData.manualPhone ? "border-red-300" : ""}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="manualVehicle">Vehicle Details *</Label>
                <Input
                  placeholder="e.g., KA-01-AB-1234 (Swift Dzire)"
                  value={directData.manualVehicle}
                  onChange={(e) => setDirectData({...directData, manualVehicle: e.target.value})}
                  className={!directData.manualVehicle ? "border-red-300" : ""}
                />
              </div>

              <div className="p-3 bg-orange-50 rounded-lg border border-orange-200">
                <div className="flex items-center gap-2 text-orange-800">
                  <AlertTriangle className="h-4 w-4" />
                  <span className="text-sm font-medium">Direct Allocation Notice</span>
                </div>
                <p className="text-xs text-orange-700 mt-1">
                  Direct allocation won't update master data. Consider adding to roster for future system allocation.
                </p>
              </div>
            </div>
          </TabsContent>
        </Tabs>

        {/* Compliance Issues */}
        {complianceIssues.length > 0 && (
          <div className="p-3 bg-red-50 rounded-lg border border-red-200">
            <div className="flex items-center gap-2 text-red-800 mb-2">
              <AlertTriangle className="h-4 w-4" />
              <span className="text-sm font-medium">Compliance Issues Found</span>
            </div>
            <ul className="text-xs text-red-700 space-y-1">
              {complianceIssues.map((issue, index) => (
                <li key={index}>• {issue}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Override Reason */}
        {showOverride && (
          <div>
            <Label htmlFor="overrideReason">Override Reason (Required)</Label>
            <Textarea
              placeholder="Explain why you're overriding compliance issues..."
              value={activeTab === 'system' ? systemData.overrideReason : directData.overrideReason}
              onChange={(e) => {
                if (activeTab === 'system') {
                  setSystemData({...systemData, overrideReason: e.target.value});
                } else {
                  setDirectData({...directData, overrideReason: e.target.value});
                }
              }}
            />
          </div>
        )}

        <div className="flex justify-end space-x-2 pt-4">
          <Button variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button 
            onClick={handleSubmit}
            disabled={assignMutation.isPending || !isFormValid()}
            className="bg-blue-600 hover:bg-blue-700"
          >
            {assignMutation.isPending ? 'Assigning...' : 'Assign Booking'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
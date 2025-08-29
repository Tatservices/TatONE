import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { usePermissions } from "@/hooks/usePermissions";
import { User, Car, Plus, Edit, Trash2, UserCheck, CarFront, Lock } from "lucide-react";

interface Driver {
  id: string;
  name: string;
  phone: string;
  licenseNumber: string;
  licenseExpiry: string;
  experience: number;
  vehicleAssigned: string;
  vendorId: string;
  status: string;
  rating: number;
  address: string;
  totalTrips: number;
  monthlyEarnings: number;
  joinDate: string;
}

interface Vehicle {
  id: string;
  registrationNumber: string;
  ownerName: string;
  ownerContactNumber: string;
  vehicleClass: string;
  fuelType: string;
  make: string;
  model: string;
  dateOfInduction: string;
  rcExpiryDate: string;
  fitnessExpiryDate: string;
  permitExpiryDate: string;
  insuranceExpiryDate: string;
  pucExpiryDate: string;
  roadTaxExpiryDate: string;
  vendorId: string;
  status: string;
  totalKms: number;
}

interface DriverVehicleAssignmentProps {
  partnerId: string;
  partnerName: string;
  isTransportPartner: boolean;
}

export default function DriverVehicleAssignment({ 
  partnerId, 
  partnerName, 
  isTransportPartner 
}: DriverVehicleAssignmentProps) {
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [showDriverModal, setShowDriverModal] = useState(false);
  const [showVehicleModal, setShowVehicleModal] = useState(false);
  const { toast } = useToast();
  const { canEditServicePartners, userRole } = usePermissions();

  // Only show for transport partners
  if (!isTransportPartner) {
    return null;
  }

  // Fetch drivers and vehicles for this partner
  const fetchData = async () => {
    if (!canEditServicePartners) {
      setLoading(false);
      return;
    }

    try {
      const token = localStorage.getItem('tat_access_token');
      
      // Fetch drivers
      const driversResponse = await fetch(`/api/service-partners/${partnerId}/drivers`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      
      if (driversResponse.ok) {
        const driversData = await driversResponse.json();
        setDrivers(driversData);
      }

      // Fetch vehicles
      const vehiclesResponse = await fetch(`/api/service-partners/${partnerId}/vehicles`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      
      if (vehiclesResponse.ok) {
        const vehiclesData = await vehiclesResponse.json();
        setVehicles(vehiclesData);
      }
    } catch (error) {
      console.error('❌ Error fetching data:', error);
      toast({
        title: "Error",
        description: "Failed to load drivers and vehicles",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [partnerId, canEditServicePartners]);

  // Get status color for drivers
  const getDriverStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case "available": return "bg-green-100 text-green-800";
      case "busy": return "bg-yellow-100 text-yellow-800";
      case "offline": return "bg-red-100 text-red-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  // Get status color for vehicles
  const getVehicleStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case "available": return "bg-green-100 text-green-800";
      case "in_use": return "bg-blue-100 text-blue-800";
      case "maintenance": return "bg-yellow-100 text-yellow-800";
      case "suspended": return "bg-red-100 text-red-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  // Permission check
  if (!canEditServicePartners) {
    return (
      <Card className="mt-6">
        <CardContent className="p-6 text-center">
          <Lock className="h-8 w-8 text-gray-400 mx-auto mb-2" />
          <div className="text-sm text-gray-600">
            You don't have permission to manage drivers and vehicles
          </div>
        </CardContent>
      </Card>
    );
  }

  if (loading) {
    return (
      <Card className="mt-6">
        <CardContent className="p-6 text-center">
          <div className="text-sm text-gray-600">Loading assignments...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="mt-6 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserCheck className="h-5 w-5" />
            Driver & Vehicle Management - {partnerName}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {/* Stats Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <Card className="bg-gradient-to-r from-blue-500 to-blue-600 text-white">
              <CardContent className="p-4 text-center">
                <div className="text-2xl font-bold">{drivers.length}</div>
                <div className="text-sm opacity-90">Total Drivers</div>
              </CardContent>
            </Card>
            <Card className="bg-gradient-to-r from-green-500 to-green-600 text-white">
              <CardContent className="p-4 text-center">
                <div className="text-2xl font-bold">
                  {drivers.filter(d => d.status === 'available').length}
                </div>
                <div className="text-sm opacity-90">Available</div>
              </CardContent>
            </Card>
            <Card className="bg-gradient-to-r from-purple-500 to-purple-600 text-white">
              <CardContent className="p-4 text-center">
                <div className="text-2xl font-bold">{vehicles.length}</div>
                <div className="text-sm opacity-90">Total Vehicles</div>
              </CardContent>
            </Card>
            <Card className="bg-gradient-to-r from-yellow-500 to-yellow-600 text-white">
              <CardContent className="p-4 text-center">
                <div className="text-2xl font-bold">
                  {vehicles.filter(v => v.status === 'available').length}
                </div>
                <div className="text-sm opacity-90">Available</div>
              </CardContent>
            </Card>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-4 mb-6">
            <Button 
              onClick={() => setShowDriverModal(true)}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Driver
            </Button>
            <Button 
              onClick={() => setShowVehicleModal(true)}
              className="bg-green-600 hover:bg-green-700 text-white"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Vehicle
            </Button>
          </div>

          {/* Drivers Section */}
          <div className="mb-8">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <User className="h-5 w-5" />
              Drivers ({drivers.length})
            </h3>
            {drivers.length === 0 ? (
              <div className="text-center p-6 text-gray-500">
                <User className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                <div>No drivers assigned to this partner</div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {drivers.map((driver) => (
                  <Card key={driver.id} className="border-l-4 border-l-blue-500">
                    <CardContent className="p-4">
                      <div className="flex justify-between items-start mb-2">
                        <div className="font-medium">{driver.name}</div>
                        <Badge className={getDriverStatusColor(driver.status)}>
                          {driver.status}
                        </Badge>
                      </div>
                      <div className="space-y-1 text-sm text-gray-600">
                        <div>📱 {driver.phone}</div>
                        <div>🆔 {driver.licenseNumber}</div>
                        <div>📅 Exp: {driver.licenseExpiry}</div>
                        <div>🚗 Vehicle: {driver.vehicleAssigned || 'Not assigned'}</div>
                        <div>⭐ Rating: {driver.rating}/5</div>
                        <div>🚛 Trips: {driver.totalTrips}</div>
                      </div>
                      <div className="flex gap-2 mt-3">
                        <Button variant="ghost" size="sm">
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm" className="text-red-600">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>

          {/* Vehicles Section */}
          <div>
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Car className="h-5 w-5" />
              Vehicles ({vehicles.length})
            </h3>
            {vehicles.length === 0 ? (
              <div className="text-center p-6 text-gray-500">
                <Car className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                <div>No vehicles assigned to this partner</div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {vehicles.map((vehicle) => (
                  <Card key={vehicle.id} className="border-l-4 border-l-green-500">
                    <CardContent className="p-4">
                      <div className="flex justify-between items-start mb-2">
                        <div className="font-medium">{vehicle.registrationNumber}</div>
                        <Badge className={getVehicleStatusColor(vehicle.status)}>
                          {vehicle.status}
                        </Badge>
                      </div>
                      <div className="space-y-1 text-sm text-gray-600">
                        <div>🚗 {vehicle.make} {vehicle.model}</div>
                        <div>🏷️ {vehicle.vehicleClass}</div>
                        <div>⛽ {vehicle.fuelType}</div>
                        <div>👤 {vehicle.ownerName}</div>
                        <div>📱 {vehicle.ownerContactNumber}</div>
                        <div>📊 KMs: {vehicle.totalKms}</div>
                        <div>📅 RC Exp: {vehicle.rcExpiryDate}</div>
                      </div>
                      <div className="flex gap-2 mt-3">
                        <Button variant="ghost" size="sm">
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm" className="text-red-600">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Add Driver Modal */}
      <Dialog open={showDriverModal} onOpenChange={setShowDriverModal}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Add New Driver</DialogTitle>
          </DialogHeader>
          <div className="p-4 text-center text-gray-500">
            Driver form will be implemented next...
          </div>
        </DialogContent>
      </Dialog>

      {/* Add Vehicle Modal */}
      <Dialog open={showVehicleModal} onOpenChange={setShowVehicleModal}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Add New Vehicle</DialogTitle>
          </DialogHeader>
          <div className="p-4 text-center text-gray-500">
            Vehicle form will be implemented next...
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { UserCheck, Plus, Search, Edit, Phone, Star, Calendar } from "lucide-react";
import { insertCarRentalDriverSchema } from "@shared/schema";
import { z } from "zod";

const insertDriverSchema = insertCarRentalDriverSchema.extend({
  vehicleTypes: z.array(z.string()).optional(),
});

type DriverFormData = z.infer<typeof insertDriverSchema>;

export default function CarDriverManagement() {
  const [showForm, setShowForm] = useState(false);
  const [editingDriver, setEditingDriver] = useState<any>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [formData, setFormData] = useState<DriverFormData>({
    vendorId: "",
    driverName: "",
    licenseNumber: "",
    phone: "",
    address: "",
    emergencyContact: "",
    emergencyPhone: "",
    vehicleTypes: [],
    licenseExpiry: "",
    experienceYears: 0,
    status: "available",
    rating: "0",
    totalTrips: 0,
    notes: "",
  });

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: drivers = [], isLoading } = useQuery({
    queryKey: ["/api/car-rental-drivers", searchTerm],
    queryFn: () => fetch(`/api/car-rental-drivers?search=${searchTerm}`).then(res => res.json()),
  });

  const { data: vendors = [] } = useQuery({
    queryKey: ["/api/car-rental-vendors"],
    queryFn: () => fetch("/api/car-rental-vendors").then(res => res.json()),
  });

  const createDriverMutation = useMutation({
    mutationFn: (data: DriverFormData) => 
      fetch("/api/car-rental-drivers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }).then(res => res.json()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/car-rental-drivers"] });
      setShowForm(false);
      resetForm();
      toast({ title: "Success", description: "Driver created successfully" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to create driver", variant: "destructive" });
    },
  });

  const updateDriverMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<DriverFormData> }) =>
      fetch(`/api/car-rental-drivers/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }).then(res => res.json()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/car-rental-drivers"] });
      setEditingDriver(null);
      setShowForm(false);
      toast({ title: "Success", description: "Driver updated successfully" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update driver", variant: "destructive" });
    },
  });

  const resetForm = () => {
    setFormData({
      vendorId: "",
      driverName: "",
      licenseNumber: "",
      phone: "",
      address: "",
      emergencyContact: "",
      emergencyPhone: "",
      vehicleTypes: [],
      licenseExpiry: "",
      experienceYears: 0,
      status: "available",
      rating: "0",
      totalTrips: 0,
      notes: "",
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingDriver) {
      updateDriverMutation.mutate({ id: editingDriver.id, data: formData });
    } else {
      createDriverMutation.mutate(formData);
    }
  };

  const startEdit = (driver: any) => {
    setEditingDriver(driver);
    setFormData({
      vendorId: driver.vendorId || "",
      driverName: driver.driverName || "",
      licenseNumber: driver.licenseNumber || "",
      phone: driver.phone || "",
      address: driver.address || "",
      emergencyContact: driver.emergencyContact || "",
      emergencyPhone: driver.emergencyPhone || "",
      vehicleTypes: driver.vehicleTypes || [],
      licenseExpiry: driver.licenseExpiry ? driver.licenseExpiry.split('T')[0] : "",
      experienceYears: driver.experienceYears || 0,
      status: driver.status || "available",
      rating: driver.rating || "0",
      totalTrips: driver.totalTrips || 0,
      notes: driver.notes || "",
    });
    setShowForm(true);
  };

  const getVendorName = (vendorId: string) => {
    const vendor = vendors.find((v: any) => v.id === vendorId);
    return vendor?.vendorName || "Unknown Vendor";
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "available": return "default";
      case "busy": return "destructive";
      case "inactive": return "secondary";
      default: return "secondary";
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Car Rental Drivers</h2>
          <p className="text-gray-600">Manage driver profiles and availability</p>
        </div>
        <Button onClick={() => setShowForm(true)} className="flex items-center gap-2">
          <Plus className="h-4 w-4" />
          Add Driver
        </Button>
      </div>

      {/* Search */}
      <div className="flex items-center gap-2 max-w-md">
        <Search className="h-4 w-4 text-gray-400" />
        <Input
          placeholder="Search drivers..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {/* Driver Form */}
      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>{editingDriver ? "Edit Driver" : "Add New Driver"}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="driverName">Driver Name *</Label>
                <Input
                  id="driverName"
                  required
                  value={formData.driverName}
                  onChange={(e) => setFormData(prev => ({ ...prev, driverName: e.target.value }))}
                />
              </div>
              <div>
                <Label htmlFor="vendorId">Vendor *</Label>
                <Select value={formData.vendorId} onValueChange={(value) => setFormData(prev => ({ ...prev, vendorId: value }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select vendor" />
                  </SelectTrigger>
                  <SelectContent>
                    {vendors.map((vendor: any) => (
                      <SelectItem key={vendor.id} value={vendor.id}>
                        {vendor.vendorName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="licenseNumber">License Number *</Label>
                <Input
                  id="licenseNumber"
                  required
                  value={formData.licenseNumber}
                  onChange={(e) => setFormData(prev => ({ ...prev, licenseNumber: e.target.value }))}
                />
              </div>
              <div>
                <Label htmlFor="phone">Phone *</Label>
                <Input
                  id="phone"
                  required
                  value={formData.phone}
                  onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                />
              </div>
              <div>
                <Label htmlFor="licenseExpiry">License Expiry</Label>
                <Input
                  id="licenseExpiry"
                  type="date"
                  value={formData.licenseExpiry}
                  onChange={(e) => setFormData(prev => ({ ...prev, licenseExpiry: e.target.value }))}
                />
              </div>
              <div>
                <Label htmlFor="experienceYears">Experience (Years)</Label>
                <Input
                  id="experienceYears"
                  type="number"
                  value={formData.experienceYears}
                  onChange={(e) => setFormData(prev => ({ ...prev, experienceYears: parseInt(e.target.value) || 0 }))}
                />
              </div>
              <div>
                <Label htmlFor="emergencyContact">Emergency Contact</Label>
                <Input
                  id="emergencyContact"
                  value={formData.emergencyContact}
                  onChange={(e) => setFormData(prev => ({ ...prev, emergencyContact: e.target.value }))}
                />
              </div>
              <div>
                <Label htmlFor="emergencyPhone">Emergency Phone</Label>
                <Input
                  id="emergencyPhone"
                  value={formData.emergencyPhone}
                  onChange={(e) => setFormData(prev => ({ ...prev, emergencyPhone: e.target.value }))}
                />
              </div>
              <div>
                <Label htmlFor="status">Status</Label>
                <Select value={formData.status} onValueChange={(value) => setFormData(prev => ({ ...prev, status: value }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="available">Available</SelectItem>
                    <SelectItem value="busy">Busy</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="rating">Rating</Label>
                <Input
                  id="rating"
                  type="number"
                  step="0.1"
                  min="0"
                  max="5"
                  value={formData.rating}
                  onChange={(e) => setFormData(prev => ({ ...prev, rating: e.target.value }))}
                />
              </div>
              <div className="md:col-span-2">
                <Label htmlFor="address">Address</Label>
                <Textarea
                  id="address"
                  value={formData.address}
                  onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}
                />
              </div>
              <div className="md:col-span-2">
                <Label htmlFor="notes">Notes</Label>
                <Textarea
                  id="notes"
                  value={formData.notes}
                  onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                />
              </div>
              <div className="md:col-span-2 flex gap-2">
                <Button type="submit" disabled={createDriverMutation.isPending || updateDriverMutation.isPending}>
                  {editingDriver ? "Update" : "Create"} Driver
                </Button>
                <Button type="button" variant="outline" onClick={() => { setShowForm(false); setEditingDriver(null); }}>
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Drivers Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {isLoading ? (
          <div className="col-span-full text-center py-8">Loading drivers...</div>
        ) : drivers.length === 0 ? (
          <div className="col-span-full text-center py-8 text-gray-500">No drivers found</div>
        ) : (
          drivers.map((driver: any) => (
            <Card key={driver.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-2">
                    <UserCheck className="h-5 w-5 text-green-600" />
                    <CardTitle className="text-lg">{driver.driverName}</CardTitle>
                  </div>
                  <Badge variant={getStatusColor(driver.status)}>
                    {driver.status}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Vendor: {getVendorName(driver.vendorId)}</p>
                  <p className="text-sm text-gray-600 mb-1">License: {driver.licenseNumber}</p>
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Phone className="h-3 w-3" />
                    {driver.phone}
                  </div>
                </div>
                
                <div className="flex justify-between items-center">
                  <div className="text-sm text-gray-600">
                    <div>Experience: {driver.experienceYears} years</div>
                    <div>Trips: {driver.totalTrips}</div>
                  </div>
                  {driver.rating && (
                    <div className="flex items-center gap-1">
                      <Star className="h-4 w-4 text-yellow-500" />
                      <span className="text-sm">{driver.rating}</span>
                    </div>
                  )}
                </div>

                {driver.licenseExpiry && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Calendar className="h-3 w-3" />
                    Expires: {new Date(driver.licenseExpiry).toLocaleDateString()}
                  </div>
                )}
                
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => startEdit(driver)}
                  className="w-full"
                >
                  <Edit className="h-4 w-4 mr-2" />
                  Edit
                </Button>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
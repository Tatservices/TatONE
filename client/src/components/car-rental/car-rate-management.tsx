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
import { DollarSign, Plus, Edit, Car, Building2, User } from "lucide-react";
import { insertCarRentalRateSchema } from "@shared/schema";
import { z } from "zod";
import { VEHICLE_TYPES } from "@/types";

type RateFormData = z.infer<typeof insertCarRentalRateSchema>;

export default function CarRateManagement() {
  const [showForm, setShowForm] = useState(false);
  const [editingRate, setEditingRate] = useState<any>(null);
  const [formData, setFormData] = useState<RateFormData>({
    vehicleType: "",
    clientType: "",
    baseRatePerKm: "0",
    minimumCharge: "0",
    extraHourRate: "0",
    nightChargePercentage: "0",
    outStationRatePerKm: "0",
    driverAllowancePerDay: "0",
    tollCharges: "actual",
    parkingCharges: "actual",
    fuelCharges: "included",
    effectiveFrom: "",
    effectiveTo: "",
    status: "active",
    notes: "",
  });

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: rates = [], isLoading } = useQuery({
    queryKey: ["/api/car-rental-rates"],
    queryFn: () => fetch("/api/car-rental-rates").then(res => res.json()),
  });

  const createRateMutation = useMutation({
    mutationFn: (data: RateFormData) => 
      fetch("/api/car-rental-rates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }).then(res => res.json()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/car-rental-rates"] });
      setShowForm(false);
      resetForm();
      toast({ title: "Success", description: "Rate created successfully" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to create rate", variant: "destructive" });
    },
  });

  const updateRateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<RateFormData> }) =>
      fetch(`/api/car-rental-rates/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }).then(res => res.json()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/car-rental-rates"] });
      setEditingRate(null);
      setShowForm(false);
      toast({ title: "Success", description: "Rate updated successfully" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update rate", variant: "destructive" });
    },
  });

  const resetForm = () => {
    setFormData({
      vehicleType: "",
      clientType: "",
      baseRatePerKm: "0",
      minimumCharge: "0",
      extraHourRate: "0",
      nightChargePercentage: "0",
      outStationRatePerKm: "0",
      driverAllowancePerDay: "0",
      tollCharges: "actual",
      parkingCharges: "actual",
      fuelCharges: "included",
      effectiveFrom: "",
      effectiveTo: "",
      status: "active",
      notes: "",
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingRate) {
      updateRateMutation.mutate({ id: editingRate.id, data: formData });
    } else {
      createRateMutation.mutate(formData);
    }
  };

  const startEdit = (rate: any) => {
    setEditingRate(rate);
    setFormData({
      vehicleType: rate.vehicleType || "",
      clientType: rate.clientType || "",
      baseRatePerKm: rate.baseRatePerKm || "0",
      minimumCharge: rate.minimumCharge || "0",
      extraHourRate: rate.extraHourRate || "0",
      nightChargePercentage: rate.nightChargePercentage || "0",
      outStationRatePerKm: rate.outStationRatePerKm || "0",
      driverAllowancePerDay: rate.driverAllowancePerDay || "0",
      tollCharges: rate.tollCharges || "actual",
      parkingCharges: rate.parkingCharges || "actual",
      fuelCharges: rate.fuelCharges || "included",
      effectiveFrom: rate.effectiveFrom ? rate.effectiveFrom.split('T')[0] : "",
      effectiveTo: rate.effectiveTo ? rate.effectiveTo.split('T')[0] : "",
      status: rate.status || "active",
      notes: rate.notes || "",
    });
    setShowForm(true);
  };

  const getClientTypeIcon = (clientType: string) => {
    return clientType === "corporate" ? Building2 : User;
  };

  const getClientTypeColor = (clientType: string) => {
    return clientType === "corporate" ? "blue" : "green";
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Car Rental Rates</h2>
          <p className="text-gray-600">Configure pricing for different vehicle types and client categories</p>
        </div>
        <Button onClick={() => setShowForm(true)} className="flex items-center gap-2">
          <Plus className="h-4 w-4" />
          Add Rate
        </Button>
      </div>

      {/* Rate Form */}
      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>{editingRate ? "Edit Rate" : "Add New Rate"}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="vehicleType">Vehicle Type *</Label>
                <Select value={formData.vehicleType} onValueChange={(value) => setFormData(prev => ({ ...prev, vehicleType: value }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select vehicle type" />
                  </SelectTrigger>
                  <SelectContent>
                    {VEHICLE_TYPES.map((type) => (
                      <SelectItem key={type} value={type}>
                        {type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="clientType">Client Type *</Label>
                <Select value={formData.clientType} onValueChange={(value) => setFormData(prev => ({ ...prev, clientType: value }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select client type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="corporate">Corporate (B2B)</SelectItem>
                    <SelectItem value="individual">Individual (B2C)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="baseRatePerKm">Base Rate per KM (₹) *</Label>
                <Input
                  id="baseRatePerKm"
                  type="number"
                  step="0.01"
                  required
                  value={formData.baseRatePerKm}
                  onChange={(e) => setFormData(prev => ({ ...prev, baseRatePerKm: e.target.value }))}
                />
              </div>
              <div>
                <Label htmlFor="minimumCharge">Minimum Charge (₹) *</Label>
                <Input
                  id="minimumCharge"
                  type="number"
                  step="0.01"
                  required
                  value={formData.minimumCharge}
                  onChange={(e) => setFormData(prev => ({ ...prev, minimumCharge: e.target.value }))}
                />
              </div>
              <div>
                <Label htmlFor="extraHourRate">Extra Hour Rate (₹)</Label>
                <Input
                  id="extraHourRate"
                  type="number"
                  step="0.01"
                  value={formData.extraHourRate}
                  onChange={(e) => setFormData(prev => ({ ...prev, extraHourRate: e.target.value }))}
                />
              </div>
              <div>
                <Label htmlFor="nightChargePercentage">Night Charge (%)</Label>
                <Input
                  id="nightChargePercentage"
                  type="number"
                  step="0.01"
                  value={formData.nightChargePercentage}
                  onChange={(e) => setFormData(prev => ({ ...prev, nightChargePercentage: e.target.value }))}
                />
              </div>
              <div>
                <Label htmlFor="outStationRatePerKm">Outstation Rate per KM (₹)</Label>
                <Input
                  id="outStationRatePerKm"
                  type="number"
                  step="0.01"
                  value={formData.outStationRatePerKm}
                  onChange={(e) => setFormData(prev => ({ ...prev, outStationRatePerKm: e.target.value }))}
                />
              </div>
              <div>
                <Label htmlFor="driverAllowancePerDay">Driver Allowance per Day (₹)</Label>
                <Input
                  id="driverAllowancePerDay"
                  type="number"
                  step="0.01"
                  value={formData.driverAllowancePerDay}
                  onChange={(e) => setFormData(prev => ({ ...prev, driverAllowancePerDay: e.target.value }))}
                />
              </div>
              <div>
                <Label htmlFor="tollCharges">Toll Charges</Label>
                <Select value={formData.tollCharges} onValueChange={(value) => setFormData(prev => ({ ...prev, tollCharges: value }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="actual">Actual</SelectItem>
                    <SelectItem value="included">Included</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="parkingCharges">Parking Charges</Label>
                <Select value={formData.parkingCharges} onValueChange={(value) => setFormData(prev => ({ ...prev, parkingCharges: value }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="actual">Actual</SelectItem>
                    <SelectItem value="included">Included</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="fuelCharges">Fuel Charges</Label>
                <Select value={formData.fuelCharges} onValueChange={(value) => setFormData(prev => ({ ...prev, fuelCharges: value }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="actual">Actual</SelectItem>
                    <SelectItem value="included">Included</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="effectiveFrom">Effective From *</Label>
                <Input
                  id="effectiveFrom"
                  type="date"
                  required
                  value={formData.effectiveFrom}
                  onChange={(e) => setFormData(prev => ({ ...prev, effectiveFrom: e.target.value }))}
                />
              </div>
              <div>
                <Label htmlFor="effectiveTo">Effective To</Label>
                <Input
                  id="effectiveTo"
                  type="date"
                  value={formData.effectiveTo}
                  onChange={(e) => setFormData(prev => ({ ...prev, effectiveTo: e.target.value }))}
                />
              </div>
              <div>
                <Label htmlFor="status">Status</Label>
                <Select value={formData.status} onValueChange={(value) => setFormData(prev => ({ ...prev, status: value }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="lg:col-span-3">
                <Label htmlFor="notes">Notes</Label>
                <Textarea
                  id="notes"
                  value={formData.notes}
                  onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                />
              </div>
              <div className="lg:col-span-3 flex gap-2">
                <Button type="submit" disabled={createRateMutation.isPending || updateRateMutation.isPending}>
                  {editingRate ? "Update" : "Create"} Rate
                </Button>
                <Button type="button" variant="outline" onClick={() => { setShowForm(false); setEditingRate(null); }}>
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Rates Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {isLoading ? (
          <div className="col-span-full text-center py-8">Loading rates...</div>
        ) : rates.length === 0 ? (
          <div className="col-span-full text-center py-8 text-gray-500">No rates configured</div>
        ) : (
          rates.map((rate: any) => {
            const ClientIcon = getClientTypeIcon(rate.clientType);
            return (
              <Card key={rate.id} className="hover:shadow-md transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-2">
                      <Car className="h-5 w-5 text-blue-600" />
                      <CardTitle className="text-lg">{rate.vehicleType}</CardTitle>
                    </div>
                    <Badge variant={rate.status === "active" ? "default" : "secondary"}>
                      {rate.status}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <ClientIcon className={`h-4 w-4 text-${getClientTypeColor(rate.clientType)}-600`} />
                    <span className="capitalize">{rate.clientType}</span>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <span className="text-gray-600">Base Rate:</span>
                      <div className="font-medium">₹{rate.baseRatePerKm}/km</div>
                    </div>
                    <div>
                      <span className="text-gray-600">Min Charge:</span>
                      <div className="font-medium">₹{rate.minimumCharge}</div>
                    </div>
                    {rate.extraHourRate && (
                      <>
                        <div>
                          <span className="text-gray-600">Extra Hour:</span>
                          <div className="font-medium">₹{rate.extraHourRate}</div>
                        </div>
                      </>
                    )}
                    {rate.nightChargePercentage > 0 && (
                      <div>
                        <span className="text-gray-600">Night Charge:</span>
                        <div className="font-medium">{rate.nightChargePercentage}%</div>
                      </div>
                    )}
                  </div>
                  
                  <div className="text-xs text-gray-500">
                    <div>Effective: {new Date(rate.effectiveFrom).toLocaleDateString()}</div>
                    {rate.effectiveTo && (
                      <div>Until: {new Date(rate.effectiveTo).toLocaleDateString()}</div>
                    )}
                  </div>
                  
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => startEdit(rate)}
                    className="w-full"
                  >
                    <Edit className="h-4 w-4 mr-2" />
                    Edit
                  </Button>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
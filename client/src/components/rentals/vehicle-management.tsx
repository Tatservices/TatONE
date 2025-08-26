import { useState } from "react";
import { useIsAdmin } from "@/lib/admin-utils";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { CacheManager } from "@/lib/cache-manager";
import { apiRequest } from "@/lib/queryClient";
import { apiFetch } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { Car, Plus, Edit, Trash2, Search, Fuel, Calendar, AlertTriangle, Download, Upload, Flag, FileDown, FileUp } from "lucide-react";
import { VEHICLE_TYPES } from "@/types";
import { Vehicle as VehicleType, InsertVehicle } from "@shared/schema";
import { ExpiryBadge, getVehicleExpiredFlags, getExpiryStatus } from "./expiry-badge";
import { CSVImportExport } from "./csv-import-export";

const vehicleSchema = z.object({
  registrationNumber: z.string().min(1, "Registration number is required"),
  ownerName: z.string().min(1, "Owner name is required"),
  ownerContactNumber: z.string().min(1, "Owner contact number is required"),
  vehicleClass: z.string().min(1, "Select vehicle class"),
  fuelType: z.string().min(1, "Select fuel type"),
  make: z.string().min(1, "Make is required"),
  model: z.string().min(1, "Model is required"),
  dateOfInduction: z.string().min(1, "Date of induction is required"),
  rcExpiryDate: z.string().min(1, "RC expiry date is required"),
  fitnessExpiryDate: z.string().min(1, "Fitness expiry date is required"),
  permitExpiryDate: z.string().min(1, "Permit expiry date is required"),
  insuranceExpiryDate: z.string().min(1, "Insurance expiry date is required"),
  pucExpiryDate: z.string().min(1, "PUC expiry date is required"),
  roadTaxExpiryDate: z.string().min(1, "Road tax expiry date is required"),
  vendorId: z.string().min(1, "Select a vendor"),
  status: z.enum(["available", "in_use", "maintenance", "suspended"]),
});

type VehicleFormData = z.infer<typeof vehicleSchema>;

// Use Vehicle type from schema

// Helper function to check if date is expired
const isExpired = (dateStr: string): boolean => {
  const today = new Date();
  const expiryDate = new Date(dateStr);
  return expiryDate < today;
};

// Helper function to check if date is expiring soon (within 30 days)
const isExpiringSoon = (dateStr: string): boolean => {
  const today = new Date();
  const expiryDate = new Date(dateStr);
  const thirtyDaysFromNow = new Date(today.getTime() + (30 * 24 * 60 * 60 * 1000));
  return expiryDate <= thirtyDaysFromNow && expiryDate >= today;
};

export default function VehicleManagement() {
  const [searchQuery, setSearchQuery] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<VehicleType | null>(null);
  const [complianceFilter, setComplianceFilter] = useState<"all" | "expiring" | "expired" | "compliant">("all");
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const isAdmin = useIsAdmin();

  const form = useForm<VehicleFormData>({
    resolver: zodResolver(vehicleSchema),
    defaultValues: {
      registrationNumber: "",
      ownerName: "",
      ownerContactNumber: "",
      vehicleClass: "",
      fuelType: "",
      make: "",
      model: "",
      dateOfInduction: "",
      rcExpiryDate: "",
      fitnessExpiryDate: "",
      permitExpiryDate: "",
      insuranceExpiryDate: "",
      pucExpiryDate: "",
      roadTaxExpiryDate: "",
      vendorId: "",
      status: "available",
    },
  });

  // Fetch vehicles from API
  const { data: vehicles = [], isLoading } = useQuery<VehicleType[]>({
    queryKey: ["/api/vehicles"],
  });

  // Create vehicle mutation
  const createVehicleMutation = useMutation({
    mutationFn: async (data: VehicleFormData) => {
      return await apiRequest("POST", "/api/vehicles", data);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Vehicle added successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/vehicles"] });
      setIsDialogOpen(false);
      setEditingVehicle(null);
      form.reset({
        registrationNumber: "",
        ownerName: "",
        ownerContactNumber: "",
        vehicleClass: "",
        fuelType: "",
        make: "",
        model: "",
        dateOfInduction: "",
        rcExpiryDate: "",
        fitnessExpiryDate: "",
        permitExpiryDate: "",
        insuranceExpiryDate: "",
        pucExpiryDate: "",
        roadTaxExpiryDate: "",
        vendorId: "",
        status: "available",
      });
    },
    onError: (error) => {
      toast({
        title: "Error", 
        description: "Failed to add vehicle",
        variant: "destructive",
      });
      console.error("Error creating vehicle:", error);
    },
  });

  // Update vehicle mutation
  const updateVehicleMutation = useMutation({
    mutationFn: async ({ id, vehicle }: { id: string; vehicle: VehicleFormData }) => {
      return await apiRequest("PUT", `/api/vehicles/${id}`, vehicle);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Vehicle updated successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/vehicles"] });
      setIsDialogOpen(false);
      setEditingVehicle(null);
      form.reset({
        registrationNumber: "",
        ownerName: "",
        ownerContactNumber: "",
        vehicleClass: "",
        fuelType: "",
        make: "",
        model: "",
        dateOfInduction: "",
        rcExpiryDate: "",
        fitnessExpiryDate: "",
        permitExpiryDate: "",
        insuranceExpiryDate: "",
        pucExpiryDate: "",
        roadTaxExpiryDate: "",
        vendorId: "",
        status: "available",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to update vehicle",
        variant: "destructive",
      });
      console.error("Error updating vehicle:", error);
    },
  });

  // Delete vehicle mutation
  const deleteVehicleMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/vehicles/${id}`);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Vehicle deleted successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/vehicles"] });
    },
    onError: (error) => {
      console.error("❌ Vehicle delete error:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to delete vehicle",
        variant: "destructive",
      });
    },
  });

  // Mock vendor data
  const vendors = [
    { id: "1", name: "Ramesh Transport Services" },
    { id: "2", name: "Suresh Cab Services" },
    { id: "3", name: "City Taxi Partners" },
  ];

  const filteredVehicles = vehicles.filter(vehicle => {
    const matchesSearch = vehicle.registrationNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         vehicle.make.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         vehicle.model.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         vehicle.ownerName.toLowerCase().includes(searchQuery.toLowerCase());
    
    if (!matchesSearch) return false;
    
    if (complianceFilter === "all") return true;
    
    const expiredFlags = getVehicleExpiredFlags(vehicle);
    const hasExpired = expiredFlags.length > 0;
    
    // Check for expiring soon (within 30 days)
    const hasExpiring = [
      vehicle.rcExpiryDate,
      vehicle.fitnessExpiryDate,
      vehicle.permitExpiryDate,
      vehicle.insuranceExpiryDate,
      vehicle.pucExpiryDate,
      vehicle.roadTaxExpiryDate
    ].some(date => getExpiryStatus(date) === "expiring");
    
    switch (complianceFilter) {
      case "expired":
        return hasExpired;
      case "expiring":
        return hasExpiring && !hasExpired;
      case "compliant":
        return !hasExpired && !hasExpiring;
      default:
        return true;
    }
  });

  const handleEdit = (vehicle: VehicleType) => {
    setEditingVehicle(vehicle);
    
    console.log('Editing vehicle:', vehicle); // Debug log
    
    // Format dates properly for form input (YYYY-MM-DD)
    const formatDateForInput = (dateStr: string) => {
      if (!dateStr) return '';
      try {
        const date = new Date(dateStr);
        return date.toISOString().split('T')[0];
      } catch {
        return '';
      }
    };
    
    const formData = {
      registrationNumber: vehicle.registrationNumber || '',
      ownerName: vehicle.ownerName || '',
      ownerContactNumber: vehicle.ownerContactNumber || '',
      vehicleClass: vehicle.vehicleClass || '',
      fuelType: vehicle.fuelType || '',
      make: vehicle.make || '',
      model: vehicle.model || '',
      dateOfInduction: formatDateForInput(vehicle.dateOfInduction),
      rcExpiryDate: formatDateForInput(vehicle.rcExpiryDate),
      fitnessExpiryDate: formatDateForInput(vehicle.fitnessExpiryDate),
      permitExpiryDate: formatDateForInput(vehicle.permitExpiryDate),
      insuranceExpiryDate: formatDateForInput(vehicle.insuranceExpiryDate),
      pucExpiryDate: formatDateForInput(vehicle.pucExpiryDate),
      roadTaxExpiryDate: formatDateForInput(vehicle.roadTaxExpiryDate),
      vendorId: vehicle.vendorId || '',
      status: vehicle.status,
    };
    
    console.log('Form data to set:', formData); // Debug log
    
    form.reset(formData);
    setIsDialogOpen(true);
  };

  const handleAddNew = () => {
    setEditingVehicle(null);
    form.reset({
      registrationNumber: "",
      ownerName: "",
      ownerContactNumber: "",
      vehicleClass: "",
      fuelType: "",
      make: "",
      model: "",
      dateOfInduction: "",
      rcExpiryDate: "",
      fitnessExpiryDate: "",
      permitExpiryDate: "",
      insuranceExpiryDate: "",
      pucExpiryDate: "",
      roadTaxExpiryDate: "",
      vendorId: "",
      status: "available",
    });
    setIsDialogOpen(true);
  };

  const onSubmit = (data: VehicleFormData) => {
    if (editingVehicle) {
      updateVehicleMutation.mutate({ id: editingVehicle.id, vehicle: data });
    } else {
      createVehicleMutation.mutate(data);
    }
  };

  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case "available": return "bg-green-100 text-green-800 border-green-200";
      case "in_use": return "bg-blue-100 text-blue-800 border-blue-200";
      case "maintenance": return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case "suspended": return "bg-red-100 text-red-800 border-red-200";
      default: return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  // Get compliance statistics
  const getComplianceStats = () => {
    const expired = vehicles.filter(v => getVehicleExpiredFlags(v).length > 0).length;
    const expiring = vehicles.filter(v => {
      const hasExpired = getVehicleExpiredFlags(v).length > 0;
      const hasExpiring = [
        v.rcExpiryDate, v.fitnessExpiryDate, v.permitExpiryDate,
        v.insuranceExpiryDate, v.pucExpiryDate, v.roadTaxExpiryDate
      ].some(date => getExpiryStatus(date) === "expiring");
      return hasExpiring && !hasExpired;
    }).length;
    const compliant = vehicles.length - expired - expiring;
    
    return { expired, expiring, compliant, total: vehicles.length };
  };

  const stats = getComplianceStats();



  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Car className="h-6 w-6 text-blue-600" />
            Vehicle Management
          </h2>
          <p className="text-gray-600 mt-1">Manage fleet vehicles, documents, and compliance</p>
        </div>
        <div className="flex gap-3">
          <CSVImportExport 
            data={vehicles}
            onImport={(importedData) => {
              // Import vehicles via mutations and refresh query data
              importedData.forEach(vehicleData => {
                const vehicleToCreate = {
                  ...vehicleData,
                  status: (vehicleData.status === "available" || vehicleData.status === "in_use" || 
                          vehicleData.status === "maintenance" || vehicleData.status === "suspended") 
                          ? vehicleData.status as "available" | "in_use" | "maintenance" | "suspended"
                          : "available" as const
                };
                
                // Use the existing create mutation pattern
                createVehicleMutation.mutate(vehicleToCreate);
              });
              
              // Refresh the vehicles query after import
              queryClient.invalidateQueries({ queryKey: ["/api/vehicles"] });
              
              toast({
                title: "Vehicles Imported",
                description: `Successfully imported ${importedData.length} vehicles`,
              });
            }}
            entityType="vehicles"
          />
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button data-testid="vehicles-add-btn" onClick={handleAddNew} className="bg-blue-600 hover:bg-blue-700">
                <Plus className="h-4 w-4 mr-2" />
                Add Vehicle
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{editingVehicle ? 'Edit Vehicle' : 'Add New Vehicle'}</DialogTitle>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="registrationNumber"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Registration Number *</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g., KA-01-AB-1234" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="ownerName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Owner Name *</FormLabel>
                          <FormControl>
                            <Input placeholder="Enter owner name" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="ownerContactNumber"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Owner Contact Number *</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g., 9876543210" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="dateOfInduction"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Date of Induction (DOI) *</FormLabel>
                          <FormControl>
                            <Input type="date" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="vehicleClass"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Vehicle Class *</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select vehicle class" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {VEHICLE_TYPES.map((type) => (
                                <SelectItem key={type} value={type}>
                                  {type}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="fuelType"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Fuel Type *</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select fuel type" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="Diesel">Diesel</SelectItem>
                              <SelectItem value="Petrol">Petrol</SelectItem>
                              <SelectItem value="CNG">CNG</SelectItem>
                              <SelectItem value="Electric">Electric</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="make"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Make *</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g., Toyota, Maruti" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="model"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Model *</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g., Innova, Swift" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="rcExpiryDate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>RC Expiry Date *</FormLabel>
                          <FormControl>
                            <Input type="date" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="fitnessExpiryDate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Fitness Expiry Date *</FormLabel>
                          <FormControl>
                            <Input type="date" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="permitExpiryDate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Permit Expiry Date *</FormLabel>
                          <FormControl>
                            <Input type="date" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="insuranceExpiryDate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Insurance Expiry Date *</FormLabel>
                          <FormControl>
                            <Input type="date" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="pucExpiryDate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>PUC Expiry Date *</FormLabel>
                          <FormControl>
                            <Input type="date" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="roadTaxExpiryDate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Road Tax Expiry Date *</FormLabel>
                          <FormControl>
                            <Input type="date" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="vendorId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Vendor *</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select vendor" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {vendors.map((vendor) => (
                                <SelectItem key={vendor.id} value={vendor.id}>
                                  {vendor.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="status"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Status *</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select status" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="available">Available</SelectItem>
                              <SelectItem value="in_use">In Use</SelectItem>
                              <SelectItem value="maintenance">Maintenance</SelectItem>
                              <SelectItem value="suspended">Suspended</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="flex justify-end space-x-2 pt-4">
                    <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
                      {editingVehicle ? 'Update Vehicle' : 'Add Vehicle'}
                    </Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Search and Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col md:flex-row gap-4 items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
              <Input
                data-testid="vehicles-search"
                placeholder="Search by registration number, make, model, or owner..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="flex gap-2">
              <Button
                variant={complianceFilter === "all" ? "default" : "outline"}
                onClick={() => setComplianceFilter("all")}
                size="sm"
              >
                All ({stats.total})
              </Button>
              <Button
                variant={complianceFilter === "expiring" ? "default" : "outline"}
                onClick={() => setComplianceFilter("expiring")}
                size="sm"
                className="text-amber-700"
              >
                Expiring &lt;30d ({stats.expiring})
              </Button>
              <Button
                variant={complianceFilter === "expired" ? "destructive" : "outline"}
                onClick={() => setComplianceFilter("expired")}
                size="sm"
                className={complianceFilter !== "expired" ? "border-red-200 text-red-600 hover:bg-red-50" : ""}
              >
                <Flag className="h-4 w-4 mr-1" />
                Expired ({stats.expired})
              </Button>
              <Button
                variant={complianceFilter === "compliant" ? "default" : "outline"}
                onClick={() => setComplianceFilter("compliant")}
                size="sm"
                className="text-green-700"
              >
                Compliant ({stats.compliant})
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Vehicles Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Registration</TableHead>
                <TableHead>Make & Model</TableHead>
                <TableHead>Owner & Contact</TableHead>
                <TableHead>DOI</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Document Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredVehicles.map((vehicle) => {
                const expiredFlags = getVehicleExpiredFlags(vehicle);
                const hasExpiredDocs = expiredFlags.length > 0;
                
                return (
                  <TableRow data-testid={`vehicles-row-${vehicle.id}`} key={vehicle.id}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        {hasExpiredDocs && <div className="w-2 h-2 bg-red-500 rounded-full" />}
                        <Car className="h-4 w-4 text-gray-400" />
                        {vehicle.registrationNumber}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium">{vehicle.make} {vehicle.model}</p>
                        <p className="text-sm text-gray-500">{vehicle.fuelType} • {vehicle.vehicleClass}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium">{vehicle.ownerName}</p>
                        <p className="text-sm text-gray-500">{vehicle.ownerContactNumber}</p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">
                        {new Date(vehicle.dateOfInduction).toLocaleDateString()}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge className={`${getStatusBadgeColor(vehicle.status)} border`}>
                        {vehicle.status.charAt(0).toUpperCase() + vehicle.status.slice(1)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        <div className="flex flex-wrap gap-1">
                          <ExpiryBadge date={vehicle.roadTaxExpiryDate} label="Road Tax" />
                          <ExpiryBadge date={vehicle.insuranceExpiryDate} label="Insurance" />
                        </div>
                        <div className="flex flex-wrap gap-1">
                          <ExpiryBadge date={vehicle.fitnessExpiryDate} label="Fitness" />
                          <ExpiryBadge date={vehicle.permitExpiryDate} label="Permit" />
                        </div>
                        {expiredFlags.length > 0 && (
                          <Badge variant="destructive" className="text-xs">
                            <AlertTriangle className="h-3 w-3 mr-1" />
                            {expiredFlags.length} Expired
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Button
                          data-testid={`vehicles-edit-${vehicle.id}`}
                          size="sm"
                          variant="outline"
                          onClick={() => handleEdit(vehicle)}
                          className="p-2"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        {isAdmin && (
                          <Button
                            data-testid={`vehicles-delete-${vehicle.id}`}
                            size="sm"
                            variant="destructive"
                            className="p-2"
                            onClick={() => {
                              if (window.confirm('Are you sure you want to delete this vehicle? This action cannot be undone.')) {
                                deleteVehicleMutation.mutate(vehicle.id);
                              }
                            }}
                            disabled={deleteVehicleMutation.isPending}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
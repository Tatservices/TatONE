import { useState } from "react";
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
import { Car, Plus, Edit, Trash2, Search, Fuel, Calendar, AlertTriangle, Download, Upload, Flag } from "lucide-react";
import { VEHICLE_TYPES } from "@/types";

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

interface Vehicle extends VehicleFormData {
  id: string;
  totalKms: number;
}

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
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [showExpiredFilter, setShowExpiredFilter] = useState(false);
  const { toast } = useToast();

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

  // Dynamic vehicle state
  const [vehicles, setVehicles] = useState<Vehicle[]>([
    {
      id: "1",
      registrationNumber: "KA-01-AB-1234",
      ownerName: "Ramesh Transport Services",
      ownerContactNumber: "9876543210",
      vehicleClass: "Sedan",
      fuelType: "Diesel",
      make: "Maruti",
      model: "Swift",
      dateOfInduction: "2023-03-15",
      rcExpiryDate: "2025-06-15",
      fitnessExpiryDate: "2024-12-20", // Expired
      permitExpiryDate: "2025-08-10",
      insuranceExpiryDate: "2025-03-15",
      pucExpiryDate: "2024-09-10", // Expired
      roadTaxExpiryDate: "2025-01-15",
      vendorId: "1",
      status: "available",
      totalKms: 45000
    },
    {
      id: "2",
      registrationNumber: "KA-02-CD-5678",
      ownerName: "Suresh Cab Services",
      ownerContactNumber: "9123456780",
      vehicleClass: "SUV",
      fuelType: "Diesel",
      make: "Toyota",
      model: "Innova",
      dateOfInduction: "2023-01-10",
      rcExpiryDate: "2026-12-20",
      fitnessExpiryDate: "2025-11-15",
      permitExpiryDate: "2025-09-20",
      insuranceExpiryDate: "2025-01-10",
      pucExpiryDate: "2025-03-05",
      roadTaxExpiryDate: "2025-02-28",
      vendorId: "2",
      status: "in_use",
      totalKms: 32000
    },
  ]);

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
    
    if (showExpiredFilter) {
      // Show only vehicles with expired documents
      const hasExpiredDocs = isExpired(vehicle.rcExpiryDate) ||
                           isExpired(vehicle.fitnessExpiryDate) ||
                           isExpired(vehicle.permitExpiryDate) ||
                           isExpired(vehicle.insuranceExpiryDate) ||
                           isExpired(vehicle.pucExpiryDate) ||
                           isExpired(vehicle.roadTaxExpiryDate);
      return matchesSearch && hasExpiredDocs;
    }
    
    return matchesSearch;
  });

  const handleEdit = (vehicle: Vehicle) => {
    setEditingVehicle(vehicle);
    form.reset({
      registrationNumber: vehicle.registrationNumber,
      ownerName: vehicle.ownerName,
      ownerContactNumber: vehicle.ownerContactNumber,
      vehicleClass: vehicle.vehicleClass,
      fuelType: vehicle.fuelType,
      make: vehicle.make,
      model: vehicle.model,
      dateOfInduction: vehicle.dateOfInduction,
      rcExpiryDate: vehicle.rcExpiryDate,
      fitnessExpiryDate: vehicle.fitnessExpiryDate,
      permitExpiryDate: vehicle.permitExpiryDate,
      insuranceExpiryDate: vehicle.insuranceExpiryDate,
      pucExpiryDate: vehicle.pucExpiryDate,
      roadTaxExpiryDate: vehicle.roadTaxExpiryDate,
      vendorId: vehicle.vendorId,
      status: vehicle.status,
    });
    setIsDialogOpen(true);
  };

  const handleAddNew = () => {
    setEditingVehicle(null);
    form.reset();
    setIsDialogOpen(true);
  };

  const onSubmit = (data: VehicleFormData) => {
    if (editingVehicle) {
      // Update existing vehicle
      setVehicles(vehicles.map(vehicle => 
        vehicle.id === editingVehicle.id 
          ? { ...vehicle, ...data }
          : vehicle
      ));
      toast({
        title: "Success",
        description: "Vehicle updated successfully",
      });
    } else {
      // Add new vehicle
      const newVehicle: Vehicle = {
        ...data,
        id: Date.now().toString(),
        totalKms: 0
      };
      setVehicles([...vehicles, newVehicle]);
      toast({
        title: "Success",
        description: "Vehicle added successfully",
      });
    }
    
    form.reset();
    setIsDialogOpen(false);
    setEditingVehicle(null);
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

  const getExpiredDocuments = (vehicle: Vehicle) => {
    const expiredDocs = [];
    if (isExpired(vehicle.rcExpiryDate)) expiredDocs.push("RC");
    if (isExpired(vehicle.fitnessExpiryDate)) expiredDocs.push("Fitness");
    if (isExpired(vehicle.permitExpiryDate)) expiredDocs.push("Permit");
    if (isExpired(vehicle.insuranceExpiryDate)) expiredDocs.push("Insurance");
    if (isExpired(vehicle.pucExpiryDate)) expiredDocs.push("PUC");
    if (isExpired(vehicle.roadTaxExpiryDate)) expiredDocs.push("Road Tax");
    return expiredDocs;
  };

  const getExpiringSoonDocuments = (vehicle: Vehicle) => {
    const expiringSoonDocs = [];
    if (isExpiringSoon(vehicle.rcExpiryDate)) expiringSoonDocs.push("RC");
    if (isExpiringSoon(vehicle.fitnessExpiryDate)) expiringSoonDocs.push("Fitness");
    if (isExpiringSoon(vehicle.permitExpiryDate)) expiringSoonDocs.push("Permit");
    if (isExpiringSoon(vehicle.insuranceExpiryDate)) expiringSoonDocs.push("Insurance");
    if (isExpiringSoon(vehicle.pucExpiryDate)) expiringSoonDocs.push("PUC");
    if (isExpiringSoon(vehicle.roadTaxExpiryDate)) expiringSoonDocs.push("Road Tax");
    return expiringSoonDocs;
  };

  const handleImport = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.xlsx,.xls,.csv';
    input.onchange = (e: any) => {
      const file = e.target.files[0];
      if (file) {
        toast({
          title: "Import Started",
          description: `Processing ${file.name}...`,
        });
      }
    };
    input.click();
  };

  const handleExport = () => {
    const csvData = vehicles.map(vehicle => ({
      'Registration Number': vehicle.registrationNumber,
      'Owner Name': vehicle.ownerName,
      'Owner Contact Number': vehicle.ownerContactNumber,
      'Vehicle Class': vehicle.vehicleClass,
      'Fuel Type': vehicle.fuelType,
      'Make': vehicle.make,
      'Model': vehicle.model,
      'Date of Induction (DOI)': vehicle.dateOfInduction,
      'RC Expiry': vehicle.rcExpiryDate,
      'Fitness Expiry': vehicle.fitnessExpiryDate,
      'Permit Expiry': vehicle.permitExpiryDate,
      'Insurance Expiry': vehicle.insuranceExpiryDate,
      'PUC Expiry': vehicle.pucExpiryDate,
      'Road Tax Expiry': vehicle.roadTaxExpiryDate,
      'Status': vehicle.status,
      'Total KMs': vehicle.totalKms
    }));
    
    toast({
      title: "Export Completed",
      description: `Exported ${csvData.length} vehicle records`,
    });
  };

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
          <Button onClick={handleImport} variant="outline" size="sm">
            <Upload className="h-4 w-4 mr-2" />
            Import
          </Button>
          <Button onClick={handleExport} variant="outline" size="sm">
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={handleAddNew} className="bg-blue-600 hover:bg-blue-700">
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
                placeholder="Search by registration number, make, model, or owner..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="flex gap-2">
              <Button
                variant={showExpiredFilter ? "default" : "outline"}
                onClick={() => setShowExpiredFilter(!showExpiredFilter)}
                className="flex items-center gap-2"
              >
                <Flag className="h-4 w-4" />
                Expired Documents ({vehicles.filter(v => getExpiredDocuments(v).length > 0).length})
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
                const expiredDocs = getExpiredDocuments(vehicle);
                const expiringSoonDocs = getExpiringSoonDocuments(vehicle);
                
                return (
                  <TableRow key={vehicle.id}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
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
                        {expiredDocs.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {expiredDocs.map((doc) => (
                              <Badge key={doc} variant="destructive" className="text-xs">
                                <AlertTriangle className="h-3 w-3 mr-1" />
                                {doc} Expired
                              </Badge>
                            ))}
                          </div>
                        )}
                        {expiringSoonDocs.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {expiringSoonDocs.map((doc) => (
                              <Badge key={doc} variant="outline" className="text-xs border-yellow-300 text-yellow-700 bg-yellow-50">
                                <Calendar className="h-3 w-3 mr-1" />
                                {doc} Expiring
                              </Badge>
                            ))}
                          </div>
                        )}
                        {expiredDocs.length === 0 && expiringSoonDocs.length === 0 && (
                          <Badge variant="outline" className="text-xs border-green-300 text-green-700 bg-green-50">
                            All Valid
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleEdit(vehicle)}
                          className="p-2"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          className="p-2"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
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
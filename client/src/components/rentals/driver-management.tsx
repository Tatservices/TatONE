import { useState } from "react";
import { useIsAdmin } from "@/lib/admin-utils";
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
import { Users, Plus, Edit, Trash2, Search, Phone, MapPin, Car, Star, Calendar, AlertTriangle, Flag, Download, Upload } from "lucide-react";
import { ExpiryBadge, getDriverExpiredFlags, getExpiryStatus } from "./expiry-badge";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { apiFetch } from "@/lib/api";
import { Driver as DriverType, InsertDriver } from "@shared/schema";

const driverSchema = z.object({
  name: z.string().min(1, "Driver name is required"),
  phone: z.string().min(1, "Phone number is required"),
  licenseNumber: z.string().min(1, "License number is required"),
  licenseExpiry: z.string().min(1, "License expiry is required"),
  experience: z.number().min(0, "Experience must be positive"),
  vehicleAssigned: z.string().optional(),
  vendorId: z.string().optional(),
  status: z.enum(["available", "busy", "offline"]).default("available"),
  rating: z.number().min(1, "Rating must be at least 1").max(5, "Rating cannot exceed 5").default(5),
  address: z.string().min(1, "Address is required"),
  totalTrips: z.number().min(0, "Total trips cannot be negative").default(0),
  monthlyEarnings: z.number().min(0, "Monthly earnings cannot be negative").default(0),
  joinDate: z.string().default(() => new Date().toISOString().split('T')[0]),
});

type DriverFormData = z.infer<typeof driverSchema>;

export default function DriverManagement() {
  const [searchQuery, setSearchQuery] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingDriver, setEditingDriver] = useState<DriverType | null>(null);
  const [complianceFilter, setComplianceFilter] = useState<"all" | "expiring" | "expired" | "compliant">("all");
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const isAdmin = useIsAdmin();

  // Fetch drivers from API using new unified client
  const { data: drivers = [], isLoading, error } = useQuery({
    queryKey: ["/api/drivers"],
    queryFn: async () => {
      const response = await apiFetch("/api/drivers");
      if (!response.ok) {
        throw new Error(`Failed to fetch drivers: ${response.statusText}`);
      }
      return response.json();
    },
  });

  // Create driver mutation using new unified client
  const createDriverMutation = useMutation({
    mutationFn: async (driver: DriverFormData) => {
      const response = await apiFetch("/api/drivers", {
        method: "POST",
        body: JSON.stringify(driver),
        headers: { "Content-Type": "application/json" },
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/drivers"] });
      toast({
        title: "Success",
        description: "Driver created successfully",
      });
      setIsDialogOpen(false);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to create driver",
        variant: "destructive",
      });
    },
  });

  // Update driver mutation using new unified client
  const updateDriverMutation = useMutation({
    mutationFn: async ({ id, driver }: { id: string; driver: Partial<DriverFormData> }) => {
      const response = await apiFetch(`/api/drivers/${id}`, {
        method: "PUT",
        body: JSON.stringify(driver),
        headers: { "Content-Type": "application/json" },
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/drivers"] });
      toast({
        title: "Success",
        description: "Driver updated successfully",
      });
      setIsDialogOpen(false);
      setEditingDriver(null);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to update driver",
        variant: "destructive",
      });
    },
  });

  // Delete driver mutation using new unified client
  const deleteDriverMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiFetch(`/api/drivers/${id}`, {
        method: "DELETE",
      });
      // DELETE returns 204 with no body - don't call .json()
      if (response.status === 204 || response.ok) {
        return { success: true };
      }
      throw new Error(`Delete failed: ${response.status}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/drivers"] });
      toast({
        title: "Success", 
        description: "Driver deleted successfully",
      });
    },
    onError: (error) => {
      console.error("❌ Driver delete error:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to delete driver",
        variant: "destructive",
      });
    },
  });

  // Fetch vendors for dropdown
  const { data: vendors = [] } = useQuery({
    queryKey: ["/api/service-partners"],
    queryFn: async () => {
      const response = await apiFetch("/api/service-partners");
      if (!response.ok) throw new Error("Failed to fetch vendors");
      return response.json();
    },
  });

  // Filter drivers based on search and compliance
  
  const filteredDrivers = drivers.filter((driver: any) => {
    const matchesSearch = driver.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         driver.phone.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         driver.licenseNumber.toLowerCase().includes(searchQuery.toLowerCase());
    
    if (!matchesSearch) return false;
    
    if (complianceFilter === "all") return true;
    
    const expiredFlags = getDriverExpiredFlags({ licenseExpiryDate: driver.licenseExpiry });
    const hasExpired = expiredFlags.length > 0;
    const hasExpiring = getExpiryStatus(driver.licenseExpiry) === "expiring";
    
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


  // Get compliance statistics
  const getComplianceStats = () => {
    const expired = drivers.filter((d: any) => getDriverExpiredFlags({ licenseExpiryDate: d.licenseExpiry }).length > 0).length;
    const expiring = drivers.filter((d: any) => {
      const hasExpired = getDriverExpiredFlags({ licenseExpiryDate: d.licenseExpiry }).length > 0;
      const hasExpiring = getExpiryStatus(d.licenseExpiry) === "expiring";
      return hasExpiring && !hasExpired;
    }).length;
    const compliant = drivers.length - expired - expiring;
    
    return { expired, expiring, compliant, total: drivers.length };
  };

  const stats = getComplianceStats();

  const form = useForm<DriverFormData>({
    resolver: zodResolver(driverSchema),
    defaultValues: {
      name: "",
      phone: "",
      licenseNumber: "",
      licenseExpiry: "",
      experience: 0,
      vehicleAssigned: "",
      vendorId: "",
      status: "available",
      rating: 5,
      address: "",
      totalTrips: 0,
      monthlyEarnings: 0,
      joinDate: new Date().toISOString().split('T')[0],
    },
  });

  const handleEdit = (driver: DriverType) => {
    setEditingDriver(driver);
    form.reset({
      name: driver.name,
      phone: driver.phone,
      licenseNumber: driver.licenseNumber,
      licenseExpiry: driver.licenseExpiry,
      experience: driver.experience,
      vehicleAssigned: driver.vehicleAssigned,
      vendorId: driver.vendorId,
      status: driver.status,
      rating: Number(driver.rating) || 5,
      address: driver.address || "",
      totalTrips: driver.totalTrips || 0,
      monthlyEarnings: driver.monthlyEarnings || 0,
      joinDate: driver.joinDate || new Date().toISOString().split('T')[0],
    });
    setIsDialogOpen(true);
  };

  const handleAddNew = () => {
    setEditingDriver(null);
    form.reset({
      name: "",
      phone: "",
      licenseNumber: "",
      licenseExpiry: "",
      experience: 0,
      vehicleAssigned: "",
      vendorId: "",
      status: "available",
      rating: 5,
      address: "",
      totalTrips: 0,
      monthlyEarnings: 0,
      joinDate: new Date().toISOString().split('T')[0],
    });
    setIsDialogOpen(true);
  };

  const onSubmit = (data: DriverFormData) => {
    // Ensure joinDate is set
    const joinDate = data.joinDate || new Date().toISOString().split('T')[0];
    const submitData = { ...data, joinDate };
    
    if (editingDriver) {
      updateDriverMutation.mutate({ id: editingDriver.id, driver: submitData });
    } else {
      createDriverMutation.mutate(submitData);
    }
    form.reset();
  };

  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case "available": return "bg-green-100 text-green-800 border-green-200";
      case "busy": return "bg-orange-100 text-orange-800 border-orange-200";
      case "offline": return "bg-gray-100 text-gray-800 border-gray-200";
      case "suspended": return "bg-red-100 text-red-800 border-red-200";
      default: return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const renderStars = (rating: number) => {
    return (
      <div className="flex items-center gap-1">
        {[...Array(5)].map((_, i) => (
          <Star 
            key={i} 
            className={`h-4 w-4 ${i < rating ? 'text-yellow-500 fill-yellow-500' : 'text-gray-300'}`} 
          />
        ))}
        <span className="text-sm text-gray-600 ml-1">({rating})</span>
      </div>
    );
  };

  // CSV import/export functions
  const handleExportDrivers = () => {
    const csvData = drivers.map((driver: any) => ({
      'Name': driver.name,
      'Phone': driver.phone,
      'License Number': driver.licenseNumber,
      'License Expiry': driver.licenseExpiry,
      'Experience (Years)': driver.experience,
      'Vehicle Assigned': driver.vehicleAssigned || '',
      'Vendor ID': driver.vendorId,
      'Status': driver.status,
      'Rating': driver.rating,
      'Address': driver.address,
      'Total Trips': driver.totalTrips,
      'Monthly Earnings': driver.monthlyEarnings,
      'Join Date': driver.joinDate
    }));
    
    const headers = Object.keys(csvData[0]);
    const csvRows = [headers.join(",")];
    
    csvData.forEach((item: any) => {
      const row = headers.map(header => `"${item[header as keyof typeof item]}"`);
      csvRows.push(row.join(","));
    });

    const csvContent = csvRows.join("\n");
    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    
    const link = document.createElement("a");
    link.href = url;
    link.download = `drivers-export-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);

    toast({
      title: "Export Completed",
      description: `Exported ${drivers.length} driver records to CSV`,
    });
  };

  const handleImportDrivers = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const csv = e.target?.result as string;
        const lines = csv.split("\n");
        const headers = lines[0]?.split(",").map(h => h.replace(/"/g, "").trim()) || [];
        
        const importedData: any[] = [];
        
        for (let i = 1; i < lines.length; i++) {
          const line = lines[i].trim();
          if (!line) continue;
          
          const values = line.split(",").map(v => v.replace(/"/g, "").trim());
          
          if (values.length >= headers.length) {
            const driverData = {
              name: values[0] || "",
              phone: values[1] || "",
              licenseNumber: values[2] || "",
              licenseExpiry: values[3] || "",
              experience: parseInt(values[4]) || 0,
              vehicleAssigned: values[5] || "",
              vendorId: values[6] || "",
              status: (values[7] as any) || "available",
              rating: parseFloat(values[8]) || 5,
              address: values[9] || "",
              totalTrips: parseInt(values[10]) || 0,
              monthlyEarnings: parseInt(values[11]) || 0,
              joinDate: values[12] || new Date().toISOString().split('T')[0]
            };
            importedData.push(driverData);
          }
        }

        // Validate imported data
        const validationErrors: Array<{row: number, field: string, message: string}> = [];
        const validData: any[] = [];
        const duplicateLicenses = new Set<string>();
        const licenseNumbers = new Set<string>();

        importedData.forEach((driver, index) => {
          const rowNum = index + 2;
          
          // Validate name
          if (!driver.name?.trim()) {
            validationErrors.push({row: rowNum, field: "name", message: "Name is required"});
          }
          
          // Validate phone
          const cleanPhone = driver.phone?.toString().replace(/\D/g, '') || '';
          if (!cleanPhone || cleanPhone.length !== 10 || !/^[6-9]/.test(cleanPhone)) {
            validationErrors.push({row: rowNum, field: "phone", message: "Phone must be 10 digits starting with 6-9"});
          }
          
          // Validate license
          if (!driver.licenseNumber?.trim()) {
            validationErrors.push({row: rowNum, field: "licenseNumber", message: "License number is required"});
          } else {
            const licenseNum = driver.licenseNumber.toUpperCase().trim();
            if (licenseNumbers.has(licenseNum)) {
              validationErrors.push({row: rowNum, field: "licenseNumber", message: `Duplicate license number ${driver.licenseNumber}`});
            } else {
              licenseNumbers.add(licenseNum);
            }
          }
          
          // If no errors for this row, add to valid data
          const rowErrors = validationErrors.filter(e => e.row === rowNum);
          if (rowErrors.length === 0) {
            validData.push(driver);
          }
        });

        // Show smart partial import results
        if (validationErrors.length > 0) {
          const errorMessages = validationErrors.map(e => `Row ${e.row}: ${e.field} - ${e.message}`);
          
          // Use dynamic import for the smart dialog
          const { showSmartImportDialog } = await import('@/components/common/smart-import-dialog');
          showSmartImportDialog('drivers', validData.length, validationErrors.length, importedData.length, validData, errorMessages, (data: any[]) => {
            data.forEach(driver => {
              createDriverMutation.mutate(driver);
            });
          });
          return;
        }

        // If all validation passed, import directly
        validData.forEach(driver => {
          createDriverMutation.mutate(driver);
        });
        toast({
          title: "Import Successful",
          description: `Imported ${validData.length} driver records`,
        });
      } catch (error) {
        toast({
          title: "Import Failed",
          description: "Failed to parse CSV file. Please check the format.",
          variant: "destructive",
        });
      }
    };
    
    reader.readAsText(file);
    event.target.value = ""; // Reset input
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Users className="h-6 w-6" />
            Driver Management
          </h2>
          <p className="text-gray-600 mt-1">Manage drivers, licenses, and compliance</p>
        </div>
        <div className="flex gap-3">
          <Button onClick={handleExportDrivers} variant="outline" size="sm">
            <Download className="h-4 w-4 mr-2" />
            Export CSV
          </Button>
          <label className="inline-flex items-center gap-2">
            <Button variant="outline" size="sm" asChild>
              <span className="cursor-pointer">
                <Upload className="h-4 w-4 mr-2" />
                Import CSV
              </span>
            </Button>
            <input 
              type="file" 
              accept=".csv" 
              className="hidden"
              onChange={handleImportDrivers}
            />
          </label>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={handleAddNew} className="bg-blue-600 hover:bg-blue-700">
                <Plus className="h-4 w-4 mr-2" />
                Add Driver
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>
                  {editingDriver ? 'Edit Driver' : 'Add New Driver'}
                </DialogTitle>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Driver Name</FormLabel>
                          <FormControl>
                            <Input placeholder="Enter driver name" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="phone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Phone Number</FormLabel>
                          <FormControl>
                            <Input placeholder="Enter phone number" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="licenseNumber"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>License Number</FormLabel>
                          <FormControl>
                            <Input placeholder="Enter license number" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="licenseExpiry"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>License Expiry</FormLabel>
                          <FormControl>
                            <Input type="date" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="address"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Address</FormLabel>
                        <FormControl>
                          <Input placeholder="Enter complete address" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <FormField
                      control={form.control}
                      name="experience"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Experience (Years)</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              placeholder="0" 
                              {...field} 
                              onChange={e => field.onChange(parseFloat(e.target.value) || 0)} 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="vendorId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Vendor</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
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
                          <FormLabel>Status</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select status" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="available">Available</SelectItem>
                              <SelectItem value="busy">Busy</SelectItem>
                              <SelectItem value="offline">Offline</SelectItem>
                              <SelectItem value="suspended">Suspended</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="vehicleAssigned"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Vehicle Assigned (Optional)</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g., KA-01-AB-1234 (Swift)" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="rating"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Rating</FormLabel>
                          <Select onValueChange={(value) => field.onChange(parseFloat(value))} value={field.value?.toString()}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select rating" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="5">5 Stars</SelectItem>
                              <SelectItem value="4.5">4.5 Stars</SelectItem>
                              <SelectItem value="4">4 Stars</SelectItem>
                              <SelectItem value="3.5">3.5 Stars</SelectItem>
                              <SelectItem value="3">3 Stars</SelectItem>
                              <SelectItem value="2.5">2.5 Stars</SelectItem>
                              <SelectItem value="2">2 Stars</SelectItem>
                              <SelectItem value="1.5">1.5 Stars</SelectItem>
                              <SelectItem value="1">1 Star</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="totalTrips"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Total Trips</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              placeholder="0" 
                              {...field} 
                              onChange={e => field.onChange(parseInt(e.target.value) || 0)} 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="monthlyEarnings"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Monthly Earnings (₹)</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              placeholder="0" 
                              {...field} 
                              onChange={e => field.onChange(parseInt(e.target.value) || 0)} 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="flex justify-end space-x-2 pt-4">
                    <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button 
                      type="submit" 
                      className="bg-blue-600 hover:bg-blue-700"
                      onClick={() => {
                        console.log("Submit button clicked");
                        console.log("Form valid:", form.formState.isValid);
                        console.log("Form errors:", form.formState.errors);
                      }}
                    >
                      {editingDriver ? 'Update Driver' : 'Add Driver'}
                    </Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Filters and Search */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between gap-4">
            <div className="relative">
              <Search className="h-4 w-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <Input
                type="text"
                placeholder="Search drivers..."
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

      {/* Drivers Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Driver Details</TableHead>
                <TableHead>Contact & License</TableHead>
                <TableHead>Vehicle Assigned</TableHead>
                <TableHead>License Status</TableHead>
                <TableHead>Performance</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8">
                    <div className="flex items-center justify-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                      <span className="ml-2 text-gray-500">Loading drivers...</span>
                    </div>
                  </TableCell>
                </TableRow>
              ) : filteredDrivers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-12">
                    <div className="text-gray-400 mb-4">
                      <Users className="h-12 w-12 mx-auto mb-2" />
                    </div>
                    <p className="text-gray-500 text-sm">No drivers found</p>
                    <p className="text-gray-400 text-xs mt-1">
                      {searchQuery || complianceFilter !== "all" 
                        ? "Try adjusting your search or filter criteria" 
                        : "Add your first driver to get started"
                      }
                    </p>
                  </TableCell>
                </TableRow>
              ) : (
                filteredDrivers.map((driver) => {
                  const expiredFlags = getDriverExpiredFlags({ licenseExpiryDate: driver.licenseExpiry });
                  const hasExpiredLicense = expiredFlags.length > 0;
                  
                  return (
                    <TableRow key={driver.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                        {hasExpiredLicense && <div className="w-2 h-2 bg-red-500 rounded-full" />}
                        <div>
                          <div className="font-medium text-gray-900">{driver.name}</div>
                          <div className="text-sm text-gray-500">{driver.experience} years experience</div>
                          <div className="flex items-center text-xs text-gray-400 mt-1">
                            <Calendar className="h-3 w-3 mr-1" />
                            Since {new Date(driver.joinDate).toLocaleDateString()}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        <div className="flex items-center text-sm">
                          <Phone className="h-3 w-3 mr-1" />
                          {driver.phone}
                        </div>
                        <div className="text-xs text-gray-500">
                          License: {driver.licenseNumber}
                        </div>
                        <div className="text-xs text-gray-400">
                          Expires: {new Date(driver.licenseExpiry).toLocaleDateString()}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center">
                        <Car className="h-4 w-4 mr-2 text-gray-400" />
                        <div>
                          {driver.vehicleAssigned ? (
                            <div className="text-sm font-medium">{driver.vehicleAssigned}</div>
                          ) : (
                            <div className="text-sm text-gray-400">No vehicle assigned</div>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        <ExpiryBadge date={driver.licenseExpiry} label="License" />
                        {hasExpiredLicense && (
                          <Badge variant="destructive" className="text-xs">
                            <AlertTriangle className="h-3 w-3 mr-1" />
                            Expired
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        {renderStars(driver.rating)}
                        <div className="text-xs text-gray-500 mt-1">
                          {driver.totalTrips} completed trips
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge className={getStatusBadgeColor(driver.status)}>
                        {driver.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <Button 
                          size="sm" 
                          variant="outline" 
                          onClick={() => handleEdit(driver)}
                        >
                          <Edit className="h-3 w-3" />
                        </Button>
                        {isAdmin && (
                          <Button 
                            size="sm" 
                            variant="destructive"
                            onClick={() => {
                              if (window.confirm('Are you sure you want to delete this driver? This action cannot be undone.')) {
                                deleteDriverMutation.mutate(driver.id);
                              }
                            }}
                            disabled={deleteDriverMutation.isPending}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
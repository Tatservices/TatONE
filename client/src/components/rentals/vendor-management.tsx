import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { apiFetch } from "@/lib/api";
import { Building2, Plus, Edit, Trash2, Search, Phone, MapPin, Star } from "lucide-react";
import { useIsAdmin } from "@/lib/admin-utils";

// Vendor schema
const vendorSchema = z.object({
  name: z.string().min(1, "Vendor name is required"),
  contactPerson: z.string().min(1, "Contact person is required"),
  phone: z.string().min(1, "Phone number is required"),
  email: z.string().email("Invalid email address"),
  address: z.string().min(1, "Address is required"),
  vehicleTypes: z.array(z.string()).min(1, "Select at least one vehicle type"),
  rating: z.number().min(1).max(5),
  status: z.enum(["active", "inactive", "suspended"]),
  pricePerKm: z.number().min(0, "Price must be positive"),
  commission: z.number().min(0).max(100, "Commission must be between 0-100%"),
});

type VendorFormData = z.infer<typeof vendorSchema>;

interface Vendor {
  id: string;
  name: string;
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
  vehicleTypes: string[];
  rating: number;
  status: string;
  pricePerKm: number;
  commission: number;
  totalBookings: number;
  monthlyRevenue: number;
  joinDate: string;
  createdAt: string;
  updatedAt: string;
}

const VEHICLE_TYPES = [
  "sedan", "suv", "hatchback", "luxury", "mini", "pickup", "van", "motorcycle"
];

export default function VendorManagement() {
  const [searchQuery, setSearchQuery] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingVendor, setEditingVendor] = useState<Vendor | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const isAdmin = useIsAdmin();

  // Form setup
  const form = useForm<VendorFormData>({
    resolver: zodResolver(vendorSchema),
    defaultValues: {
      name: "",
      contactPerson: "",
      phone: "",
      email: "",
      address: "",
      vehicleTypes: [],
      rating: 5,
      status: "active",
      pricePerKm: 0,
      commission: 15,
    },
  });

  // Fetch vendors - Force fresh data
  const { data: vendors = [], isLoading, error, refetch } = useQuery<Vendor[]>({
    queryKey: ["/api/vendors"],
    staleTime: 0, // Always fetch fresh data
    gcTime: 0, // Don't cache at all for debugging
  });

  // Create vendor mutation
  const createVendorMutation = useMutation({
    mutationFn: async (data: VendorFormData) => {
      const response = await apiFetch("/api/vendors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Vendor added successfully",
      });
      // Force immediate refresh
      queryClient.invalidateQueries({ queryKey: ["/api/vendors"] });
      queryClient.refetchQueries({ queryKey: ["/api/vendors"] });
      refetch(); // Also manually refetch
      setIsDialogOpen(false);
      setEditingVendor(null);
      form.reset({
        name: "",
        contactPerson: "",
        phone: "",
        email: "",
        address: "",
        vehicleTypes: [],
        rating: 5,
        status: "active",
        pricePerKm: 0,
        commission: 15,
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to add vendor",
        variant: "destructive",
      });
      console.error("Error creating vendor:", error);
    },
  });

  // Update vendor mutation
  const updateVendorMutation = useMutation({
    mutationFn: async ({ id, vendor }: { id: string; vendor: VendorFormData }) => {
      const response = await apiFetch(`/api/vendors/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(vendor),
      });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Vendor updated successfully",
      });
      // Force immediate refresh
      queryClient.invalidateQueries({ queryKey: ["/api/vendors"] });
      queryClient.refetchQueries({ queryKey: ["/api/vendors"] });
      refetch(); // Also manually refetch
      setIsDialogOpen(false);
      setEditingVendor(null);
      form.reset();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to update vendor",
        variant: "destructive",
      });
      console.error("Error updating vendor:", error);
    },
  });

  // Delete vendor mutation
  const deleteVendorMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiFetch(`/api/vendors/${id}`, {
        method: "DELETE",
      });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Vendor deleted successfully",
      });
      // Force immediate refresh
      queryClient.invalidateQueries({ queryKey: ["/api/vendors"] });
      queryClient.refetchQueries({ queryKey: ["/api/vendors"] });
      refetch(); // Also manually refetch
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to delete vendor",
        variant: "destructive",
      });
      console.error("Error deleting vendor:", error);
    },
  });

  const handleEdit = (vendor: Vendor) => {
    setEditingVendor(vendor);
    form.reset({
      name: vendor.name,
      contactPerson: vendor.contactPerson,
      phone: vendor.phone,
      email: vendor.email,
      address: vendor.address,
      vehicleTypes: vendor.vehicleTypes,
      rating: Number(vendor.rating),
      status: vendor.status as "active" | "inactive" | "suspended",
      pricePerKm: Number(vendor.pricePerKm),
      commission: Number(vendor.commission),
    });
    setIsDialogOpen(true);
  };

  const handleAddNew = () => {
    setEditingVendor(null);
    form.reset({
      name: "",
      contactPerson: "",
      phone: "",
      email: "",
      address: "",
      vehicleTypes: [],
      rating: 5,
      status: "active",
      pricePerKm: 0,
      commission: 15,
    });
    setIsDialogOpen(true);
  };

  const onSubmit = (data: VendorFormData) => {
    if (editingVendor) {
      updateVendorMutation.mutate({ id: editingVendor.id, vendor: data });
    } else {
      createVendorMutation.mutate(data);
    }
  };

  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case "active": return "bg-green-100 text-green-800 border-green-200";
      case "inactive": return "bg-gray-100 text-gray-800 border-gray-200";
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

  const filteredVendors = vendors.filter(vendor =>
    vendor.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    vendor.contactPerson.toLowerCase().includes(searchQuery.toLowerCase()) ||
    vendor.phone.includes(searchQuery)
  );

  if (error) {
    return (
      <div className="text-center py-8">
        <div className="text-red-600">Error loading vendors. Please refresh the page.</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <div className="relative">
            <Search className="h-4 w-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <Input
              type="text"
              placeholder="Search vendors..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 w-64"
            />
          </div>
        </div>

        <div className="flex gap-2">
          <Button 
            onClick={handleAddNew} 
            className="bg-blue-600 hover:bg-blue-700"
            data-testid="button-add-vendor"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Vendor
          </Button>
          <Button 
            onClick={() => {
              console.log('Manual refresh clicked');
              queryClient.clear();
              refetch();
            }} 
            variant="outline"
            data-testid="button-refresh-vendors"
          >
            🔄 Refresh
          </Button>
        </div>
      </div>

      {/* Vendors Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Building2 className="h-5 w-5 mr-2" />
            Vendor Management
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Vendor Details</TableHead>
                <TableHead>Contact Information</TableHead>
                <TableHead>Business Details</TableHead>
                <TableHead>Fleet & Performance</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8">
                    <div className="flex items-center justify-center">
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                      <span className="ml-2">Loading vendors...</span>
                    </div>
                  </TableCell>
                </TableRow>
              ) : filteredVendors.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                    {vendors.length === 0 ? 
                      "No vendors found. Click 'Add Vendor' to get started." :
                      "No vendors match your search criteria."
                    }
                  </TableCell>
                </TableRow>
              ) : (
                filteredVendors.map((vendor) => (
                  <TableRow key={vendor.id}>
                    <TableCell>
                      <div>
                        <div className="font-medium text-gray-900">{vendor.name}</div>
                        <div className="text-sm text-gray-500">{vendor.contactPerson}</div>
                        <div className="text-xs text-gray-400">Since {new Date(vendor.joinDate).toLocaleDateString()}</div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        <div className="flex items-center text-sm">
                          <Phone className="h-3 w-3 mr-1" />
                          {vendor.phone}
                        </div>
                        <div className="text-sm text-gray-600">{vendor.email}</div>
                        <div className="flex items-center text-sm">
                          <MapPin className="h-3 w-3 mr-1" />
                          {vendor.address}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <div className="text-sm">GST: <span className="text-gray-600">-</span></div>
                        <div className="text-sm">PAN: <span className="text-gray-600">-</span></div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <div className="flex flex-wrap gap-1 mb-2">
                          {vendor.vehicleTypes.map((type) => (
                            <Badge key={type} variant="outline" className="text-xs">
                              {type}
                            </Badge>
                          ))}
                        </div>
                        {renderStars(Number(vendor.rating))}
                        <div className="text-xs text-gray-500 mt-1">
                          {vendor.totalBookings} bookings
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge className={getStatusBadgeColor(vendor.status)}>
                        {vendor.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <Button 
                          size="sm" 
                          variant="outline" 
                          onClick={() => {
                            console.log('Edit clicked for:', vendor.name);
                            handleEdit(vendor);
                          }}
                          data-testid={`button-edit-${vendor.id}`}
                        >
                          <Edit className="h-3 w-3" />
                        </Button>
                        {isAdmin && (
                          <Button 
                            size="sm" 
                            variant="destructive"
                            onClick={() => {
                              console.log('Delete clicked for:', vendor.name);
                              if (window.confirm('Are you sure you want to delete this vendor? This action cannot be undone.')) {
                                deleteVendorMutation.mutate(vendor.id);
                              }
                            }}
                            disabled={deleteVendorMutation.isPending}
                            data-testid={`button-delete-${vendor.id}`}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Add/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingVendor ? 'Edit Vendor' : 'Add New Vendor'}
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
                      <FormLabel>Vendor Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter vendor name" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="contactPerson"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Contact Person</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter contact person" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter email address" {...field} />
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
                      <Input placeholder="Enter full address" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="vehicleTypes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Vehicle Types</FormLabel>
                    <div className="flex flex-wrap gap-2">
                      {VEHICLE_TYPES.map((type) => (
                        <label key={type} className="flex items-center space-x-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={field.value.includes(type)}
                            onChange={(e) => {
                              const updatedTypes = e.target.checked
                                ? [...field.value, type]
                                : field.value.filter((t) => t !== type);
                              field.onChange(updatedTypes);
                            }}
                            className="rounded border-gray-300"
                          />
                          <span className="text-sm capitalize">{type}</span>
                        </label>
                      ))}
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="rating"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Rating (1-5)</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          min="1" 
                          max="5" 
                          {...field} 
                          onChange={(e) => field.onChange(Number(e.target.value))}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="pricePerKm"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Price per KM (₹)</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          min="0" 
                          step="0.01"
                          {...field} 
                          onChange={(e) => field.onChange(Number(e.target.value))}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="commission"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Commission (%)</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          min="0" 
                          max="100"
                          {...field} 
                          onChange={(e) => field.onChange(Number(e.target.value))}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Status</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="inactive">Inactive</SelectItem>
                        <SelectItem value="suspended">Suspended</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex justify-end space-x-2 pt-4">
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  className="bg-blue-600 hover:bg-blue-700"
                  disabled={createVendorMutation.isPending || updateVendorMutation.isPending}
                >
                  {createVendorMutation.isPending || updateVendorMutation.isPending ? 
                    'Saving...' : 
                    (editingVendor ? 'Update Vendor' : 'Add Vendor')
                  }
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
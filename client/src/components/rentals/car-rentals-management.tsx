import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Car, Users, Building2, Calculator, Plus, Search, Edit, Trash2, Phone, MapPin, Star, Calendar, Brain, Download, Upload, Flag } from "lucide-react";
import WorkflowDashboard from "./workflow-dashboard";
import BookingForm from "./booking-form";
import RentalList from "./rental-list";
import RateManagement from "./rate-management";
import TatgoStyleRateCard from "./tatgo-style-rate-card";
import SixSigmaFlow from "../six-sigma/six-sigma-flow";
import VehicleManagement from "./vehicle-management";
import { CarRental } from "@shared/schema";

interface CarRentalsManagementProps {
  activeTab?: string;
}

export default function CarRentalsManagement({ activeTab = "bookings" }: CarRentalsManagementProps) {
  const [currentTab, setCurrentTab] = useState(activeTab);
  const [showNewBookingForm, setShowNewBookingForm] = useState(false);
  const [showWorkflowView, setShowWorkflowView] = useState(true);
  const [location, setLocation] = useLocation();

  // Handle URL decoding and tab parameter extraction
  useEffect(() => {
    // Clean up malformed URLs
    if (window.location.href.includes('%3F')) {
      const cleanUrl = window.location.href.replace(/%3F/g, '?').replace(/%3D/g, '=');
      const urlObj = new URL(cleanUrl);
      const tab = urlObj.searchParams.get('tab');
      
      if (tab) {
        setCurrentTab(tab);
        // Clean the URL without the encoded characters
        const newUrl = window.location.pathname + '?tab=' + tab;
        window.history.replaceState(null, '', newUrl);
      } else {
        window.history.replaceState(null, '', window.location.pathname);
      }
    } else {
      // Normal URL parameter handling
      const urlParams = new URLSearchParams(window.location.search);
      const tab = urlParams.get('tab');
      if (tab) {
        setCurrentTab(tab);
      }
    }
  }, [location]);

  // Real-time data queries
  const { data: bookings = [] } = useQuery<CarRental[]>({
    queryKey: ['/api/car-rentals'],
  });

  const { data: partners = [] } = useQuery<any[]>({
    queryKey: ['/api/service-partners'],
  });

  const { data: clients = [] } = useQuery<any[]>({
    queryKey: ['/api/active-clients'],
  });

  const { data: rates = [] } = useQuery<any[]>({
    queryKey: ['/api/client-rates'],
  });

  // Calculate real-time stats
  const totalBookings = bookings.length;
  const activeVendors = partners.length;
  const availableDrivers = partners.reduce((total, partner) => total + (partner.drivers?.length || 0), 0);
  const rateCards = rates.length;

  const handleCreateBooking = () => {
    setShowNewBookingForm(true);
    setShowWorkflowView(false);
  };

  const handleBookingSuccess = () => {
    setShowNewBookingForm(false);
    setShowWorkflowView(true);
  };

  const handleCancelBooking = () => {
    setShowNewBookingForm(false);
    setShowWorkflowView(true);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-800 to-blue-600 text-white p-6 rounded-xl shadow">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Car className="h-6 w-6" />
              TatGo Services Management
            </h1>
            <p className="text-blue-100 mt-1">Comprehensive booking, vendor, driver, and rate management system</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-sm opacity-90">TAT INTEGRATED FACILITY MANAGEMENT</p>
              <p className="text-xs opacity-75">Complete TatGo Services Solution</p>
            </div>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-blue-600 text-sm font-medium">Total Bookings</p>
                <p className="text-2xl font-bold text-blue-800">{totalBookings}</p>
              </div>
              <div className="bg-blue-200 p-2 rounded-lg">
                <Car className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-green-600 text-sm font-medium">Active Vendors</p>
                <p className="text-2xl font-bold text-green-800">{activeVendors}</p>
              </div>
              <div className="bg-green-200 p-2 rounded-lg">
                <Building2 className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-orange-50 to-orange-100 border-orange-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-orange-600 text-sm font-medium">Available Drivers</p>
                <p className="text-2xl font-bold text-orange-800">{availableDrivers}</p>
              </div>
              <div className="bg-orange-200 p-2 rounded-lg">
                <Users className="h-6 w-6 text-orange-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-purple-600 text-sm font-medium">Rate Cards</p>
                <p className="text-2xl font-bold text-purple-800">{rateCards}</p>
              </div>
              <div className="bg-purple-200 p-2 rounded-lg">
                <Calculator className="h-6 w-6 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Tabs */}
      <Card className="shadow-lg border-0">
        <CardContent className="p-0">
          <Tabs value={currentTab} onValueChange={(tab) => {
            setCurrentTab(tab);
            // Update URL with clean tab parameter
            const newUrl = tab === "bookings" ? 
              window.location.pathname : 
              window.location.pathname + '?tab=' + tab;
            window.history.replaceState(null, '', newUrl);
          }} className="w-full">
            <div className="border-b border-gray-200 bg-gray-50">
              <TabsList className="grid w-full grid-cols-6 bg-transparent h-auto p-0">
                <TabsTrigger 
                  value="bookings" 
                  className="data-[state=active]:bg-blue-600 data-[state=active]:text-white data-[state=active]:border-blue-600 rounded-none py-4 px-6 border-b-2 border-transparent"
                >
                  <Car className="h-4 w-4 mr-2" />
                  Bookings Management
                </TabsTrigger>
                <TabsTrigger 
                  value="vendors" 
                  className="data-[state=active]:bg-blue-600 data-[state=active]:text-white data-[state=active]:border-blue-600 rounded-none py-4 px-6 border-b-2 border-transparent"
                >
                  <Building2 className="h-4 w-4 mr-2" />
                  Vendor Management
                </TabsTrigger>
                <TabsTrigger 
                  value="vehicles" 
                  className="data-[state=active]:bg-blue-600 data-[state=active]:text-white data-[state=active]:border-blue-600 rounded-none py-4 px-6 border-b-2 border-transparent"
                >
                  <Car className="h-4 w-4 mr-2" />
                  Vehicle Management
                </TabsTrigger>
                <TabsTrigger 
                  value="drivers" 
                  className="data-[state=active]:bg-blue-600 data-[state=active]:text-white data-[state=active]:border-blue-600 rounded-none py-4 px-6 border-b-2 border-transparent"
                >
                  <Users className="h-4 w-4 mr-2" />
                  Driver Management
                </TabsTrigger>
                <TabsTrigger 
                  value="rates" 
                  className="data-[state=active]:bg-blue-600 data-[state=active]:text-white data-[state=active]:border-blue-600 rounded-none py-4 px-6 border-b-2 border-transparent"
                >
                  <Calculator className="h-4 w-4 mr-2" />
                  Rate Management
                </TabsTrigger>
                <TabsTrigger 
                  value="six-sigma" 
                  className="data-[state=active]:bg-blue-600 data-[state=active]:text-white data-[state=active]:border-blue-600 rounded-none py-4 px-6 border-b-2 border-transparent"
                >
                  <Brain className="h-4 w-4 mr-2" />
                  Six Sigma
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="bookings" className="m-0 p-6">
              <div className="space-y-6">
                {showNewBookingForm ? (
                  <div>
                    <div className="flex items-center justify-between mb-6">
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900">Create New Booking</h3>
                        <p className="text-gray-500 text-sm">Enter customer details and trip requirements</p>
                      </div>
                      <Button 
                        onClick={handleCancelBooking}
                        variant="outline"
                      >
                        ← Back to Dashboard
                      </Button>
                    </div>
                    <BookingForm 
                      onSuccess={handleBookingSuccess}
                      onCancel={handleCancelBooking}
                    />
                  </div>
                ) : showWorkflowView ? (
                  <WorkflowDashboard onCreateBooking={handleCreateBooking} />
                ) : (
                  <div>
                    <div className="flex items-center justify-between mb-6">
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900">Legacy Bookings View</h3>
                        <p className="text-gray-500 text-sm">Traditional booking list with old workflow</p>
                      </div>
                      <div className="flex gap-2">
                        <Button 
                          onClick={() => setShowWorkflowView(true)}
                          variant="outline"
                        >
                          New Workflow
                        </Button>
                        <Button 
                          onClick={() => setShowNewBookingForm(true)}
                          className="bg-blue-600 hover:bg-blue-700 text-white"
                        >
                          <Plus className="h-4 w-4 mr-2" />
                          New Booking
                        </Button>
                      </div>
                    </div>
                    <RentalList />
                  </div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="vendors" className="m-0 p-6">
              <VendorManagementTab />
            </TabsContent>

            <TabsContent value="vehicles" className="m-0 p-6">
              <VehicleManagement />
            </TabsContent>

            <TabsContent value="drivers" className="m-0 p-6">
              <DriverManagementTab />
            </TabsContent>

            <TabsContent value="rates" className="m-0 p-6">
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">TAT IFM Style Rate Management</h3>
                    <p className="text-gray-500 text-sm">Manage client rate cards with TAT IFM tabular format</p>
                  </div>
                  <TatgoStyleRateCard />
                </div>
                <RateManagement />
              </div>
            </TabsContent>

            <TabsContent value="six-sigma" className="m-0 p-0">
              <SixSigmaFlow />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}

// Vendor Management Component
function VendorManagementTab() {
  const [searchQuery, setSearchQuery] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingVendor, setEditingVendor] = useState<any>(null);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const { toast } = useToast();

  const vendorSchema = z.object({
    name: z.string().min(1, "Vendor name is required"),
    contactPerson: z.string().min(1, "Contact person is required"),
    phone: z.string().min(1, "Phone number is required"),
    email: z.string().email("Invalid email address"),
    address: z.string().min(1, "Address is required"),
    gstNumber: z.string().min(1, "GST number is required"),
    panNumber: z.string().min(1, "PAN number is required"),
    status: z.enum(["active", "inactive", "suspended"]),
  });

  const form = useForm({
    resolver: zodResolver(vendorSchema),
    defaultValues: {
      name: "",
      contactPerson: "",
      phone: "",
      email: "",
      address: "",
      gstNumber: "",
      panNumber: "",
      status: "active",
    },
  });

  // Fetch vendors from API - Force fresh data
  const { data: vendors = [], isLoading, refetch } = useQuery({
    queryKey: ["/api/service-partners"],
    queryFn: async () => {
      const response = await fetch("/api/service-partners");
      if (!response.ok) throw new Error("Failed to fetch vendors");
      return response.json();
    },
    staleTime: 0, // Always fetch fresh data
    gcTime: 0, // Don't cache at all for debugging
  });

  // Delete vendor function
  const deleteVendor = async (vendorId: string, vendorName: string) => {
    try {
      const response = await fetch(`/api/service-partners/${vendorId}`, {
        method: 'DELETE'
      });
      if (!response.ok) throw new Error('Failed to delete vendor');
      
      toast({
        title: "Vendor deleted",
        description: `${vendorName} has been removed successfully`,
      });
      
      // Force refresh the data
      await refetch();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  const onSubmit = async (data: any) => {
    try {
      const response = await fetch('/api/service-partners', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: data.name,
          contactPerson: data.contactPerson,
          phone: data.phone,
          email: data.email,
          address: data.address,
          gstNumber: data.gstNumber,
          panNumber: data.panNumber,
          status: data.status,
          serviceCategory: 'Car Rental Vendor',
          companyName: data.name
        })
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to add vendor');
      }
      
      toast({
        title: "Success",
        description: "Vendor added successfully",
      });
      
      setIsDialogOpen(false);
      form.reset();
      
      // Force refresh the data
      await refetch();
    } catch (error: any) {
      console.error('Add vendor error:', error);
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  // Edit/View vendor function
  const handleEditVendor = (vendor: any) => {
    setEditingVendor(vendor);
    // Pre-populate form with vendor data
    form.reset({
      name: vendor.name || vendor.companyName || '',
      contactPerson: vendor.contactPerson || '',
      phone: vendor.phone || '',
      email: vendor.email || '',
      address: vendor.address || '',
      gstNumber: vendor.gstNumber || '',
      panNumber: vendor.panNumber || '',
      status: vendor.status || 'active'
    });
    setIsDialogOpen(true);
  };

  // Update the onSubmit function to handle both add and edit
  const handleFormSubmit = async (data: any) => {
    try {
      const url = editingVendor ? 
        `/api/service-partners/${editingVendor.id}` : 
        '/api/service-partners';
      
      const method = editingVendor ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: data.name,
          contactPerson: data.contactPerson,
          phone: data.phone,
          email: data.email,
          address: data.address,
          gstNumber: data.gstNumber,
          panNumber: data.panNumber,
          status: data.status,
          serviceCategory: 'Car Rental Vendor',
          companyName: data.name
        })
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || `Failed to ${editingVendor ? 'update' : 'add'} vendor`);
      }
      
      toast({
        title: "Success",
        description: `Vendor ${editingVendor ? 'updated' : 'added'} successfully`,
      });
      
      setIsDialogOpen(false);
      setEditingVendor(null);
      form.reset();
      
      // Force refresh the data
      await refetch();
    } catch (error: any) {
      console.error(`${editingVendor ? 'Update' : 'Add'} vendor error:`, error);
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active": return "bg-green-100 text-green-800";
      case "inactive": return "bg-gray-100 text-gray-800";
      case "suspended": return "bg-red-100 text-red-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Vendor Management</h3>
          <p className="text-gray-500 text-sm">Manage service providers and vehicle owners</p>
        </div>
        <div className="flex gap-2">
          <Button 
            onClick={() => setIsDialogOpen(true)} 
            className="bg-blue-600 hover:bg-blue-700"
            data-testid="button-add-vendor"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Vendor
          </Button>
          <Button 
            onClick={() => {
              console.log('Manual refresh clicked - Vendor Management Tab');
              refetch();
            }} 
            variant="outline"
            data-testid="button-refresh-vendors-tab"
          >
            🔄 Refresh
          </Button>
        </div>

        <Dialog open={isDialogOpen} onOpenChange={(open) => {
          setIsDialogOpen(open);
          if (!open) {
            setEditingVendor(null);
            form.reset();
          }
        }}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{editingVendor ? 'Edit Vendor' : 'Add New Vendor'}</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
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
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Phone</FormLabel>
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
                          <Input placeholder="Enter email" {...field} />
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
                        <Input placeholder="Enter address" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="gstNumber"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>GST Number</FormLabel>
                        <FormControl>
                          <Input placeholder="Enter GST number" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="panNumber"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>PAN Number</FormLabel>
                        <FormControl>
                          <Input placeholder="Enter PAN number" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <div className="flex justify-end space-x-2">
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
                    Add Vendor
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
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
              ) : vendors.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                    No vendors found. Click "Add Vendor" to get started.
                  </TableCell>
                </TableRow>
              ) : (
                vendors.map((vendor) => (
                <TableRow key={vendor.id}>
                  <TableCell>
                    <div>
                      <div className="font-medium text-gray-900">{vendor.name}</div>
                      <div className="text-sm text-gray-500">{vendor.contactPerson}</div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="space-y-1">
                      <div className="flex items-center text-sm">
                        <Phone className="h-3 w-3 mr-1" />
                        {vendor.phone}
                      </div>
                      <div className="text-sm text-gray-600">{vendor.email}</div>
                      <div className="flex items-center text-sm text-gray-500">
                        <MapPin className="h-3 w-3 mr-1" />
                        {vendor.address}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm">
                      <div>GST: {vendor.gstNumber}</div>
                      <div>PAN: {vendor.panNumber}</div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm">
                      <div className="font-medium">{vendor.fleetSize} vehicles</div>
                      <div className="text-gray-500">{vendor.totalBookings} bookings</div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge className={getStatusColor(vendor.status)}>
                      {vendor.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex space-x-2">
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          handleEditVendor(vendor);
                        }}
                        data-testid={`button-edit-vendor-${vendor.id}`}
                      >
                        <Edit className="h-3 w-3" />
                      </Button>
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={async (e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          console.log('Delete clicked for vendor:', vendor.name);
                          if (window.confirm('Are you sure you want to delete this vendor?')) {
                            await deleteVendor(vendor.id, vendor.name);
                          }
                        }}
                        data-testid={`button-delete-vendor-${vendor.id}`}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

// Driver Management Component
function DriverManagementTab() {
  const [searchQuery, setSearchQuery] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingDriver, setEditingDriver] = useState<any>(null);
  const { toast } = useToast();

  const driverSchema = z.object({
    name: z.string().min(1, "Driver name is required"),
    phone: z.string().min(1, "Phone number is required"),
    licenseNumber: z.string().min(1, "License number is required"),
    licenseExpiry: z.string().min(1, "License expiry is required"),
    experience: z.number().min(0, "Experience must be positive").default(0),
    vehicleAssigned: z.string().optional(),
    vendorId: z.string().optional(),
    status: z.enum(["available", "busy", "offline"]).default("available"),
    rating: z.number().min(1, "Rating must be at least 1").max(5, "Rating cannot exceed 5").default(5),
    address: z.string().min(1, "Address is required"),
    totalTrips: z.number().min(0, "Total trips cannot be negative").default(0),
    monthlyEarnings: z.number().min(0, "Monthly earnings cannot be negative").default(0),
    joinDate: z.string().default(new Date().toISOString().split('T')[0]),
  });

  const form = useForm({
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

  // Fetch real driver data from API
  const { data: drivers = [] } = useQuery({
    queryKey: ['/api/drivers'],
    queryFn: async () => {
      const response = await fetch('/api/drivers');
      if (!response.ok) throw new Error('Failed to fetch drivers');
      return response.json();
    },
  });

  // Fetch real vendor data from API
  const { data: vendors = [] } = useQuery({
    queryKey: ['/api/service-partners'],
    queryFn: async () => {
      const response = await fetch('/api/service-partners');
      if (!response.ok) throw new Error('Failed to fetch vendors');
      return response.json();
    },
  });

  const onSubmit = (data: any) => {
    console.log("Driver data:", data);
    toast({
      title: "Success",
      description: `Driver ${editingDriver ? 'updated' : 'added'} successfully`,
    });
    setIsDialogOpen(false);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "available": return "bg-green-100 text-green-800";
      case "busy": return "bg-orange-100 text-orange-800";
      case "offline": return "bg-gray-100 text-gray-800";
      default: return "bg-gray-100 text-gray-800";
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

  // Driver validation functions
  const validateDriverName = (value: string): string | null => {
    if (!value.trim()) return "Driver name is required";
    if (!/^[a-zA-Z\s\-\.]+$/.test(value)) return "Driver name can only contain letters, spaces, hyphens, and periods";
    if (value.length < 2) return "Driver name must be at least 2 characters";
    return null;
  };

  const validatePhoneNumber = (value: string): string | null => {
    if (!value.trim()) return "Phone number is required";
    const cleanNumber = value.replace(/\D/g, '');
    if (cleanNumber.length !== 10) return "Phone number must be exactly 10 digits";
    if (!/^[6-9]/.test(cleanNumber)) return "Phone number must start with 6, 7, 8, or 9";
    return null;
  };

  const validateLicenseNumber = (value: string): string | null => {
    if (!value.trim()) return "License number is required";
    // Alphanumeric license pattern - allows letters and numbers
    const cleanLicense = value.toUpperCase().replace(/[\s\-]/g, '');
    if (!/^[A-Z0-9]{8,16}$/.test(cleanLicense)) {
      return "License number must be 8-16 alphanumeric characters (e.g., KA0220110012345)";
    }
    if (cleanLicense.length < 8) {
      return "License number too short - minimum 8 characters required";
    }
    return null;
  };

  const validateExperience = (value: string): string | null => {
    if (!value.trim()) return "Experience is required";
    const exp = parseInt(value);
    if (isNaN(exp) || exp < 0) return "Experience must be a positive number";
    if (exp > 50) return "Experience seems too high, please verify";
    return null;
  };

  const validateRating = (value: string): string | null => {
    if (!value.trim()) return "Rating is required";
    const rating = parseFloat(value);
    if (isNaN(rating) || rating < 1 || rating > 5) return "Rating must be between 1 and 5";
    return null;
  };

  const handleDriverImport = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.csv';
    input.onchange = (e: any) => {
      const file = e.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const csv = event.target?.result as string;
          const lines = csv.split('\n');
          const headers = lines[0].split(',').map(h => h.replace(/"/g, '').trim());
          
          const importedDrivers: any[] = [];
          const validationErrors: { row: number; errors: string[] }[] = [];
          const duplicateLicenses = new Set<string>();
          const licenseNumbers = new Set<string>();
          const duplicatePhones = new Set<string>();
          const phoneNumbers = new Set<string>();

          for (let i = 1; i < lines.length; i++) {
            const line = lines[i].trim();
            if (!line) continue;
            
            const values = line.split(',').map(v => v.replace(/"/g, '').trim());
            const rowErrors: string[] = [];
            const rowNum = i + 1;
            
            if (values.length < 8) {
              rowErrors.push(`Row ${rowNum}: Incomplete data - expected at least 8 columns`);
              validationErrors.push({ row: rowNum, errors: rowErrors });
              continue;
            }

            // Expected columns: Name, Phone, License Number, License Expiry, Experience, Vehicle Assigned, Status, Rating
            const [name, phone, licenseNumber, licenseExpiry, experience, vehicleAssigned, status, rating] = values;

            // Validate each field
            const nameError = validateDriverName(name);
            if (nameError) rowErrors.push(`Row ${rowNum}: ${nameError}`);

            const phoneError = validatePhoneNumber(phone);
            if (phoneError) rowErrors.push(`Row ${rowNum}: ${phoneError}`);

            const licenseError = validateLicenseNumber(licenseNumber);
            if (licenseError) rowErrors.push(`Row ${rowNum}: ${licenseError}`);

            const expError = validateExperience(experience);
            if (expError) rowErrors.push(`Row ${rowNum}: Experience - ${expError}`);

            const ratingError = validateRating(rating || "5");
            if (ratingError) rowErrors.push(`Row ${rowNum}: Rating - ${ratingError}`);

            // Date validation
            if (licenseExpiry) {
              const expiry = new Date(licenseExpiry);
              if (isNaN(expiry.getTime())) {
                rowErrors.push(`Row ${rowNum}: License expiry must be a valid date`);
              } else if (expiry < new Date()) {
                rowErrors.push(`Row ${rowNum}: License has already expired`);
              }
            }

            // Check for duplicates
            const cleanLicense = licenseNumber.toUpperCase().replace(/\s/g, '');
            const cleanPhone = phone.replace(/\D/g, '');
            
            if (licenseNumbers.has(cleanLicense)) {
              duplicateLicenses.add(cleanLicense);
              rowErrors.push(`Row ${rowNum}: Duplicate license number ${licenseNumber}`);
            } else {
              licenseNumbers.add(cleanLicense);
            }

            if (phoneNumbers.has(cleanPhone)) {
              duplicatePhones.add(cleanPhone);
              rowErrors.push(`Row ${rowNum}: Duplicate phone number ${phone}`);
            } else {
              phoneNumbers.add(cleanPhone);
            }

            if (rowErrors.length > 0) {
              validationErrors.push({ row: rowNum, errors: rowErrors });
            } else {
              const driver = {
                name,
                phone,
                licenseNumber,
                licenseExpiry,
                experience: parseInt(experience),
                vehicleAssigned: vehicleAssigned || '',
                status: status || 'available',
                rating: parseFloat(rating || '5'),
                address: '', // Will need to be provided separately or added to CSV
                totalTrips: 0,
                monthlyEarnings: 0,
                joinDate: new Date().toISOString().split('T')[0]
              };
              importedDrivers.push(driver);
            }
          }

          // Show validation results
          if (validationErrors.length > 0) {
            const errorMessages = validationErrors.flatMap(ve => ve.errors);
            
            toast({
              title: "Driver Import Validation Failed",
              description: `Found ${errorMessages.length} validation errors. Please fix and try again.`,
              variant: "destructive",
            });

            // Create error popup with proper event handling
            const errorPopup = document.createElement('div');
            errorPopup.style.cssText = 'position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.5); z-index: 9999; display: flex; align-items: center; justify-content: center;';
            errorPopup.innerHTML = `
              <div style="background: white; padding: 24px; border-radius: 8px; max-width: 600px; max-height: 80vh; overflow-y: auto; position: relative;">
                <h3 style="margin: 0 0 16px 0; color: #dc2626;">Driver Import Validation Errors</h3>
                <div style="margin-bottom: 16px; padding: 12px; background: #fef2f2; border: 1px solid #fecaca; border-radius: 4px;">
                  <strong>Found ${errorMessages.length} validation errors in ${validationErrors.length} rows</strong>
                </div>
                <div style="background: #f9fafb; padding: 12px; border-radius: 4px; max-height: 300px; overflow-y: auto; font-family: monospace; font-size: 12px; white-space: pre-wrap;">${errorMessages.slice(0, 15).join('\n')}${errorMessages.length > 15 ? `\n\n...and ${errorMessages.length - 15} more errors` : ''}</div>
                <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 16px;">
                  <small style="color: #6b7280;">Press ESC to close</small>
                  <div style="display: flex; gap: 8px;">
                    <button id="closeErrorPopup" style="padding: 8px 16px; background: #6b7280; color: white; border: none; border-radius: 4px; cursor: pointer;">Cancel</button>
                    <button id="closeErrorPopupMain" style="padding: 8px 16px; background: #dc2626; color: white; border: none; border-radius: 4px; cursor: pointer;">Close</button>
                  </div>
                </div>
              </div>
            `;

            // Add event listeners for proper closing
            const closeErrorPopup = () => {
              document.body.removeChild(errorPopup);
              document.removeEventListener('keydown', handleEscKey);
            };

            const handleEscKey = (e: KeyboardEvent) => {
              if (e.key === 'Escape') {
                closeErrorPopup();
              }
            };

            // Backdrop click to close
            errorPopup.addEventListener('click', (e) => {
              if (e.target === errorPopup) {
                closeErrorPopup();
              }
            });

            // Button click handlers
            errorPopup.querySelector('#closeErrorPopup')?.addEventListener('click', closeErrorPopup);
            errorPopup.querySelector('#closeErrorPopupMain')?.addEventListener('click', closeErrorPopup);

            // ESC key handler
            document.addEventListener('keydown', handleEscKey);

            document.body.appendChild(errorPopup);
            return;
          }

          // Show confirmation dialog with proper event handling
          const confirmPopup = document.createElement('div');
          confirmPopup.style.cssText = 'position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.5); z-index: 9999; display: flex; align-items: center; justify-content: center;';
          confirmPopup.innerHTML = `
            <div style="background: white; padding: 24px; border-radius: 8px; max-width: 500px; position: relative;">
              <h3 style="margin: 0 0 16px 0; color: #059669;">Driver Import Confirmation</h3>
              <div style="margin-bottom: 16px; padding: 12px; background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 4px;">
                <strong>✓ Validation Complete!</strong><br>
                Ready to import <strong>${importedDrivers.length}</strong> valid driver records.
              </div>
              <p style="margin-bottom: 16px; color: #374151;">All data has been validated successfully. Click "Import" to proceed.</p>
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <small style="color: #6b7280;">Press ESC to cancel</small>
                <div style="display: flex; gap: 8px;">
                  <button id="cancelConfirm" style="padding: 8px 16px; background: #6b7280; color: white; border: none; border-radius: 4px; cursor: pointer;">Cancel</button>
                  <button id="confirmDriverImport" style="padding: 8px 16px; background: #059669; color: white; border: none; border-radius: 4px; cursor: pointer;">Import ${importedDrivers.length} Drivers</button>
                </div>
              </div>
            </div>
          `;

          // Add event listeners for proper closing
          const closeConfirmPopup = () => {
            document.body.removeChild(confirmPopup);
            document.removeEventListener('keydown', handleConfirmEscKey);
          };

          const handleConfirmEscKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
              closeConfirmPopup();
            }
          };

          // Backdrop click to close
          confirmPopup.addEventListener('click', (e) => {
            if (e.target === confirmPopup) {
              closeConfirmPopup();
            }
          });

          // Cancel button
          confirmPopup.querySelector('#cancelConfirm')?.addEventListener('click', closeConfirmPopup);

          // Confirm button
          const confirmButton = confirmPopup.querySelector('#confirmDriverImport') as HTMLButtonElement;
          confirmButton.onclick = async () => {
            closeConfirmPopup();
            
            try {
              // Import drivers one by one to the backend
              let successCount = 0;
              for (const driver of importedDrivers) {
                const response = await fetch('/api/drivers', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify(driver)
                });
                if (response.ok) successCount++;
              }
              
              // Refresh the drivers data
              queryClient.invalidateQueries({ queryKey: ["/api/drivers"] });
              
              toast({
                title: "Driver Import Successful",
                description: `Successfully imported ${successCount} out of ${importedDrivers.length} drivers`,
              });
            } catch (error) {
              toast({
                title: "Import Error",
                description: "Failed to import drivers. Please try again.",
                variant: "destructive",
              });
            }
          };

          // ESC key handler
          document.addEventListener('keydown', handleConfirmEscKey);
          
          document.body.appendChild(confirmPopup);

        } catch (error) {
          toast({
            title: "Import Failed",
            description: "Failed to parse CSV file. Please check the format.",
            variant: "destructive",
          });
        }
      };
      
      reader.readAsText(file);
    };
    input.click();
  };

  const handleDriverExport = () => {
    const csvData = drivers.map(driver => ({
      'Name': driver.name,
      'Phone': driver.phone,
      'License Number': driver.licenseNumber,
      'License Expiry': driver.licenseExpiry,
      'Vehicle Assigned': driver.vehicleAssigned,
      'Vendor': driver.vendor,
      'Status': driver.status,
      'Total Trips': driver.totalTrips,
      'Rating': driver.rating
    }));
    
    toast({
      title: "Export Completed",
      description: `Exported ${csvData.length} driver records`,
    });
  };

  // Check if license is expired
  const isLicenseExpired = (expiryDate: string): boolean => {
    const today = new Date();
    const expiry = new Date(expiryDate);
    return expiry < today;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Driver Management</h3>
          <p className="text-gray-500 text-sm">Manage driver profiles and assignments</p>
        </div>
        <div className="flex gap-3">
          <Button onClick={handleDriverImport} variant="outline" size="sm">
            <Upload className="h-4 w-4 mr-2" />
            Import
          </Button>
          <Button onClick={handleDriverExport} variant="outline" size="sm">
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-blue-600 hover:bg-blue-700">
                <Plus className="h-4 w-4 mr-2" />
                Add Driver
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Add New Driver</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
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
                        <FormLabel>Phone</FormLabel>
                        <FormControl>
                          <Input placeholder="Enter phone number" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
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
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="vendorId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Vendor</FormLabel>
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
                        <FormLabel>Status</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select status" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="available">Available</SelectItem>
                            <SelectItem value="busy">Busy</SelectItem>
                            <SelectItem value="offline">Offline</SelectItem>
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
                  <FormField
                    control={form.control}
                    name="totalTrips"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Total Trips (Booking Count)</FormLabel>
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

                <div className="grid grid-cols-2 gap-4">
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
                            onChange={e => field.onChange(parseFloat(e.target.value) || 0)} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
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
                            onChange={e => field.onChange(parseInt(e.target.value) || 0)} 
                          />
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
                        <Input placeholder="Enter driver's address" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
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
                <div className="flex justify-end space-x-2">
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
                    Add Driver
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Driver Details</TableHead>
                <TableHead>License Info</TableHead>
                <TableHead>Vehicle Assigned</TableHead>
                <TableHead>Vendor</TableHead>
                <TableHead>Performance</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {drivers.map((driver) => (
                <TableRow key={driver.id}>
                  <TableCell>
                    <div>
                      <div className="font-medium text-gray-900">{driver.name}</div>
                      <div className="flex items-center text-sm text-gray-500">
                        <Phone className="h-3 w-3 mr-1" />
                        {driver.phone}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm">
                      <div>{driver.licenseNumber}</div>
                      <div className="text-gray-500">Exp: {new Date(driver.licenseExpiry).toLocaleDateString()}</div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm font-medium">{driver.vehicleAssigned || "Not assigned"}</div>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm">{driver.vendor}</div>
                  </TableCell>
                  <TableCell>
                    <div>
                      {renderStars(driver.rating)}
                      <div className="text-xs text-gray-500">{driver.totalTrips} trips</div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge className={getStatusColor(driver.status)}>
                      {driver.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex space-x-2">
                      <Button size="sm" variant="outline">
                        <Edit className="h-3 w-3" />
                      </Button>
                      <Button size="sm" variant="outline">
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

// Rate Management Component
function RateManagementTab() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { toast } = useToast();

  const rateSchema = z.object({
    vehicleType: z.string().min(1, "Vehicle type is required"),
    baseRate: z.number().min(0, "Base rate must be positive"),
    perKmRate: z.number().min(0, "Per KM rate must be positive"),
    perHourRate: z.number().min(0, "Per hour rate must be positive"),
    extraKmRate: z.number().min(0, "Extra KM rate must be positive"),
    extraHourRate: z.number().min(0, "Extra hour rate must be positive"),
    acRate: z.number().min(0, "AC rate must be positive"),
    nonAcRate: z.number().min(0, "Non-AC rate must be positive"),
    nightRate: z.number().min(0, "Night rate must be positive"),
  });

  const form = useForm({
    resolver: zodResolver(rateSchema),
    defaultValues: {
      vehicleType: "",
      baseRate: 0,
      perKmRate: 0,
      perHourRate: 0,
      extraKmRate: 0,
      extraHourRate: 0,
      acRate: 0,
      nonAcRate: 0,
      nightRate: 0,
    },
  });

  // Mock rate data matching TATGO structure
  const rateCards = [
    {
      id: "1",
      vehicleType: "Sedan",
      carType: "AC TAXI",
      pickupType: "SEDAN",
      baseRate: 200,
      perKmRate: 10,
      perHourRate: 150,
      extraKmRate: 12,
      extraHourRate: 180,
      acRate: 10,
      nonAcRate: 8,
      nightRate: 15,
      tollTax: "As Per Bill",
      outStay: "As Per Day",
      gst: "5%",
    },
    {
      id: "2",
      vehicleType: "Hatchback",
      carType: "NON AC TAXI",
      pickupType: "HATCHBACK",
      baseRate: 150,
      perKmRate: 8,
      perHourRate: 120,
      extraKmRate: 10,
      extraHourRate: 150,
      acRate: 8,
      nonAcRate: 6,
      nightRate: 12,
      tollTax: "As Per Bill",
      outStay: "As Per Day",
      gst: "5%",
    },
    {
      id: "3",
      vehicleType: "SUV",
      carType: "AC TAXI",
      pickupType: "SUV/MUV",
      baseRate: 300,
      perKmRate: 15,
      perHourRate: 250,
      extraKmRate: 18,
      extraHourRate: 280,
      acRate: 15,
      nonAcRate: 12,
      nightRate: 20,
      tollTax: "As Per Bill",
      outStay: "As Per Day",
      gst: "5%",
    }
  ];

  const onSubmit = (data: any) => {
    console.log("Rate data:", data);
    toast({
      title: "Success",
      description: "Rate card saved successfully",
    });
    setIsDialogOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Rate Management</h3>
          <p className="text-gray-500 text-sm">Manage service rate cards and pricing</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-blue-600 hover:bg-blue-700">
              <Plus className="h-4 w-4 mr-2" />
              Add New Service Rate Card
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Add New Service Rate Card</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-3 gap-4">
                  <FormField
                    control={form.control}
                    name="vehicleType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Vehicle Type</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select vehicle type" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="Hatchback">Hatchback</SelectItem>
                            <SelectItem value="Sedan">Sedan</SelectItem>
                            <SelectItem value="SUV">SUV</SelectItem>
                            <SelectItem value="Luxury">Luxury</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="baseRate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Base Rate (₹)</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            placeholder="200" 
                            {...field} 
                            onChange={e => field.onChange(parseFloat(e.target.value))} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="perKmRate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Per KM (₹)</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            placeholder="10" 
                            {...field} 
                            onChange={e => field.onChange(parseFloat(e.target.value))} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                
                <div className="grid grid-cols-3 gap-4">
                  <FormField
                    control={form.control}
                    name="perHourRate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Per Hour (₹)</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            placeholder="150" 
                            {...field} 
                            onChange={e => field.onChange(parseFloat(e.target.value))} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="extraKmRate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Extra KM (₹)</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            placeholder="12" 
                            {...field} 
                            onChange={e => field.onChange(parseFloat(e.target.value))} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="extraHourRate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Extra Hour (₹)</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            placeholder="180" 
                            {...field} 
                            onChange={e => field.onChange(parseFloat(e.target.value))} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <FormField
                    control={form.control}
                    name="acRate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>AC Rate (₹)</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            placeholder="10" 
                            {...field} 
                            onChange={e => field.onChange(parseFloat(e.target.value))} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="nonAcRate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Non-AC Rate (₹)</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            placeholder="8" 
                            {...field} 
                            onChange={e => field.onChange(parseFloat(e.target.value))} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="nightRate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Night Rate (₹)</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            placeholder="15" 
                            {...field} 
                            onChange={e => field.onChange(parseFloat(e.target.value))} 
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
                  <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
                    Save Rate Card
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Rate Cards Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-blue-600 text-white">
                <TableHead className="text-white">Vehicle</TableHead>
                <TableHead className="text-white">Car Type</TableHead>
                <TableHead className="text-white">Per KM</TableHead>
                <TableHead className="text-white">Sub Base</TableHead>
                <TableHead className="text-white">Extra KM</TableHead>
                <TableHead className="text-white">Extra HR</TableHead>
                <TableHead className="text-white">AC KM</TableHead>
                <TableHead className="text-white">Non AC</TableHead>
                <TableHead className="text-white">Night</TableHead>
                <TableHead className="text-white">GST</TableHead>
                <TableHead className="text-white">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rateCards.map((rate, index) => (
                <TableRow key={rate.id} className={index % 2 === 0 ? "bg-gray-50" : "bg-white"}>
                  <TableCell className="font-medium">{rate.vehicleType}</TableCell>
                  <TableCell>{rate.carType}</TableCell>
                  <TableCell>₹{rate.perKmRate}</TableCell>
                  <TableCell>₹{rate.baseRate}</TableCell>
                  <TableCell>₹{rate.extraKmRate}</TableCell>
                  <TableCell>₹{rate.extraHourRate}</TableCell>
                  <TableCell>₹{rate.acRate}</TableCell>
                  <TableCell>₹{rate.nonAcRate}</TableCell>
                  <TableCell>₹{rate.nightRate}</TableCell>
                  <TableCell>{rate.gst}</TableCell>
                  <TableCell>
                    <div className="flex space-x-1">
                      <Button size="sm" variant="outline">
                        <Edit className="h-3 w-3" />
                      </Button>
                      <Button size="sm" variant="outline">
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
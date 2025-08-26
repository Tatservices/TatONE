import { useState } from "react";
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
          <Tabs value={currentTab} onValueChange={setCurrentTab} className="w-full">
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
                    <h3 className="text-lg font-semibold text-gray-900">TatGO Style Rate Management</h3>
                    <p className="text-gray-500 text-sm">Manage client rate cards with TatGO tabular format</p>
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

  // Mock vendor data
  const vendors = [
    {
      id: "1",
      name: "Elite Car Rentals",
      contactPerson: "Rajesh Kumar",
      phone: "+91 98765 43210",
      email: "rajesh@elitecarrentals.com",
      address: "HSR Layout, Bangalore",
      gstNumber: "29AALCT8092M1ZB",
      panNumber: "AALCT8092M",
      status: "active",
      fleetSize: 15,
      totalBookings: 234
    },
    {
      id: "2",
      name: "Prime Transport Services",
      contactPerson: "Suresh Reddy",
      phone: "+91 91234 56789",
      email: "suresh@primetransport.com",
      address: "Koramangala, Bangalore",
      gstNumber: "29BBXYZ1234N1ZB",
      panNumber: "BBXYZ1234N",
      status: "active",
      fleetSize: 28,
      totalBookings: 156
    }
  ];

  const onSubmit = (data: any) => {
    console.log("Vendor data:", data);
    toast({
      title: "Success",
      description: `Vendor ${editingVendor ? 'updated' : 'added'} successfully`,
    });
    setIsDialogOpen(false);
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
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-blue-600 hover:bg-blue-700">
              <Plus className="h-4 w-4 mr-2" />
              Add Vendor
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Add New Vendor</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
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
              {vendors.map((vendor) => (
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

  const handleDriverImport = () => {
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
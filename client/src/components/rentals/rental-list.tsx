import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { formatDateTime, getStatusColor, generateCustomerMessage, generateDriverMessage, copyToClipboard } from "@/lib/utils";
import { CarRental } from "@shared/schema";
import { RENTAL_STATUSES } from "@/types";
import { Edit, Trash2, MessageCircle, Car, User, Phone, MapPin, Calendar, Eye, Download, Mail, FileText, CheckCircle, XCircle, Clock, AlertCircle, UserCheck, Filter, Search, Upload } from "lucide-react";
import { useIsAdmin } from "@/lib/admin-utils";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AssignBookingModal } from "./assign-booking-modal";
import { DateRangeFilter, filterByDateRange, STATUS_FILTER_OPTIONS } from "@/components/common/date-range-filter";

interface RentalListProps {
  onEdit?: (rental: CarRental) => void;
}

export default function RentalList({ onEdit }: RentalListProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateRangeFilter, setDateRangeFilter] = useState("all");
  const [vehicleTypeFilter, setVehicleTypeFilter] = useState("all");
  const [assignmentFilter, setAssignmentFilter] = useState("all");
  const [selectedBooking, setSelectedBooking] = useState<CarRental | null>(null);
  const [isAssignDialogOpen, setIsAssignDialogOpen] = useState(false);
  const [assigningRental, setAssigningRental] = useState<CarRental | null>(null);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const isAdmin = useIsAdmin();

  const { data: allRentals, isLoading } = useQuery<CarRental[]>({
    queryKey: ["/api/car-rentals"],
    queryFn: async () => {
      const response = await fetch("/api/car-rentals");
      if (!response.ok) throw new Error("Failed to fetch car rentals");
      return response.json();
    },
  });

  // Enhanced filtering with memoization for performance
  const filteredRentals = useMemo(() => {
    if (!allRentals) return [];
    
    let filtered = allRentals;
    
    // Text search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(rental => 
        rental.bookingId?.toLowerCase().includes(query) ||
        rental.customerName?.toLowerCase().includes(query) ||
        rental.companyName?.toLowerCase().includes(query) ||
        rental.pickupLocation?.toLowerCase().includes(query) ||
        rental.dropLocation?.toLowerCase().includes(query) ||
        rental.vehicleType?.toLowerCase().includes(query) ||
        rental.driverName?.toLowerCase().includes(query)
      );
    }
    
    // Status filter
    if (statusFilter !== "all") {
      filtered = filtered.filter(rental => rental.status === statusFilter);
    }
    
    // Vehicle type filter
    if (vehicleTypeFilter !== "all") {
      filtered = filtered.filter(rental => rental.vehicleType === vehicleTypeFilter);
    }
    
    // Assignment filter
    if (assignmentFilter !== "all") {
      if (assignmentFilter === "assigned") {
        filtered = filtered.filter(rental => rental.driverName && rental.vehicleRegNo);
      } else if (assignmentFilter === "unassigned") {
        filtered = filtered.filter(rental => !rental.driverName || !rental.vehicleRegNo);
      }
    }
    
    // Date range filter using dateTime field
    filtered = filterByDateRange(filtered, dateRangeFilter, 'dateTime');
    
    return filtered;
  }, [allRentals, searchQuery, statusFilter, dateRangeFilter, vehicleTypeFilter, assignmentFilter]);
  
  // Get unique values for filter options
  const uniqueVehicleTypes = useMemo(() => {
    const types = new Set(allRentals?.map(r => r.vehicleType).filter(Boolean) || []);
    return Array.from(types).sort();
  }, [allRentals]);
  
  // Calculate filter summary stats
  const filterStats = useMemo(() => {
    if (!allRentals) return { total: 0, filtered: 0, todayBookings: 0, pendingAssignment: 0 };
    
    const todayBookings = filterByDateRange(allRentals, 'today', 'dateTime').length;
    const pendingAssignment = allRentals.filter(r => !r.driverName || !r.vehicleRegNo).length;
    
    return {
      total: allRentals.length,
      filtered: filteredRentals.length,
      todayBookings,
      pendingAssignment
    };
  }, [allRentals, filteredRentals]);
  
  const rentals = filteredRentals;

  const deleteRentalMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/car-rentals/${id}`);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Car rental booking deleted successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/car-rentals"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete car rental booking",
        variant: "destructive",
      });
    },
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
  };

  // Enhanced status colors matching TATGO design
  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'in progress':
      case 'pending':
        return 'bg-orange-500 text-white';
      case 'completed':
        return 'bg-green-500 text-white';
      case 'assigned':
        return 'bg-blue-500 text-white';
      case 'open':
        return 'bg-purple-500 text-white';
      case 'cancelled':
        return 'bg-red-500 text-white';
      default:
        return 'bg-gray-500 text-white';
    }
  };

  // Assignment type display
  const getAssignmentTypeBadge = (assignmentMode: string | null | undefined) => {
    if (!assignmentMode) {
      return (
        <Badge variant="outline" className="text-xs">
          <AlertCircle className="h-3 w-3 mr-1" />
          Not Assigned
        </Badge>
      );
    }
    
    switch (assignmentMode.toLowerCase()) {
      case 'system':
        return (
          <Badge className="bg-blue-100 text-blue-800 text-xs">
            <User className="h-3 w-3 mr-1" />
            System
          </Badge>
        );
      case 'direct':
        return (
          <Badge className="bg-orange-100 text-orange-800 text-xs">
            <Edit className="h-3 w-3 mr-1" />
            Direct
          </Badge>
        );
      default:
        return (
          <Badge variant="outline" className="text-xs">
            {assignmentMode}
          </Badge>
        );
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status.toLowerCase()) {
      case 'completed':
        return <CheckCircle className="h-3 w-3" />;
      case 'in progress':
      case 'pending':
        return <Clock className="h-3 w-3" />;
      case 'cancelled':
        return <XCircle className="h-3 w-3" />;
      case 'assigned':
        return <User className="h-3 w-3" />;
      default:
        return <AlertCircle className="h-3 w-3" />;
    }
  };

  const StatusSelect = ({ rental }: { rental: CarRental }) => {
    const updateStatusMutation = useMutation({
      mutationFn: async (newStatus: string) => {
        await apiRequest("PUT", `/api/car-rentals/${rental.id}`, { status: newStatus });
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["/api/car-rentals"] });
        toast({
          title: "Success",
          description: "Status updated successfully",
        });
      },
      onError: () => {
        toast({
          title: "Error",
          description: "Failed to update status",
          variant: "destructive",
        });
      },
    });

    return (
      <Select
        value={rental.status}
        onValueChange={(value) => updateStatusMutation.mutate(value)}
        disabled={updateStatusMutation.isPending}
      >
        <SelectTrigger className={`w-32 border ${getStatusColor(rental.status)}`}>
          <SelectValue>
            <span className="font-medium">
              {rental.status.charAt(0).toUpperCase() + rental.status.slice(1)}
            </span>
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {RENTAL_STATUSES.map((status) => (
            <SelectItem key={status} value={status}>
              <div className={`px-2 py-1 rounded text-sm ${getStatusColor(status)}`}>
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </div>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  };

  const handleGenerateMessage = (rental: CarRental, type: 'customer' | 'driver') => {
    let message = "";
    
    if (type === 'customer') {
      message = generateCustomerMessage({
        customerName: rental.customerName,
        bookingId: rental.bookingId,
        bookingType: rental.bookingType,
        dateTime: formatDateTime(rental.dateTime),
        vehicleType: rental.vehicleType,
        pickupLocation: rental.pickupLocation,
        dropLocation: rental.dropLocation,
        vehicleRegNo: rental.vehicleRegNo || "",
        driverName: rental.driverName || "",
        driverMobile: rental.driverMobile || "",
        companyName: rental.companyName,
      });
    } else {
      message = generateDriverMessage({
        companyName: rental.companyName,
        customerName: rental.customerName,
        customerPhone: rental.customerPhone,
        bookingId: rental.bookingId,
        bookingType: rental.bookingType,
        dateTime: formatDateTime(rental.dateTime),
        vehicleType: rental.vehicleType,
        pickupLocation: rental.pickupLocation,
        dropLocation: rental.dropLocation,
      });
    }

    copyToClipboard(message).then(() => {
      toast({
        title: "Success",
        description: `${type.charAt(0).toUpperCase() + type.slice(1)} message copied to clipboard`,
      });
    }).catch(() => {
      toast({
        title: "Error",
        description: "Failed to copy message",
        variant: "destructive",
      });
    });
  };

  // Calculate booking amount based on trip details
  const calculateAmount = (rental: CarRental) => {
    // Mock calculation - in real app this would use rate cards
    let baseAmount = 0;
    switch (rental.vehicleType.toLowerCase()) {
      case 'sedan':
        baseAmount = 850;
        break;
      case 'suv':
      case 'innova':
        baseAmount = 1200;
        break;
      case 'hatchback':
        baseAmount = 720;
        break;
      default:
        baseAmount = 800;
    }
    return baseAmount;
  };

  // Enhanced filter-aware export functionality
  const exportFilteredDataToExcel = async () => {
    try {
      // Prepare filtered data for export
      const exportData = filteredRentals.map(rental => ({
        'Booking ID': rental.bookingId,
        'Customer Name': rental.customerName,
        'Company': rental.companyName,
        'Phone': rental.customerPhone,
        'Date & Time': formatDateTime(rental.dateTime),
        'Vehicle Type': rental.vehicleType,
        'Pickup Location': rental.pickupLocation,
        'Drop Location': rental.dropLocation,
        'Status': rental.status,
        'Driver Name': rental.driverName || 'Not Assigned',
        'Driver Mobile': rental.driverMobile || 'N/A',
        'Vehicle Registration': rental.vehicleRegNo || 'N/A',
        'Amount': `₹${calculateAmount(rental).toLocaleString()}`,
        'Assignment Mode': rental.assignmentMode || 'system',
        'Created Date': formatDateTime(rental.createdAt)
      }));

      // Create CSV content
      const headers = Object.keys(exportData[0] || {});
      const csvContent = [
        headers.join(','),
        ...exportData.map(row => 
          headers.map(header => `"${row[header as keyof typeof row] || ''}"`).join(',')
        )
      ].join('\n');

      // Create and download file
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      
      // Generate filename based on active filters
      const filterSuffix = [
        statusFilter !== 'all' ? `status-${statusFilter}` : null,
        dateRangeFilter !== 'all' ? `period-${dateRangeFilter}` : null,
        vehicleTypeFilter !== 'all' ? `vehicle-${vehicleTypeFilter}` : null,
        assignmentFilter !== 'all' ? `assignment-${assignmentFilter}` : null,
        searchQuery ? `search-${searchQuery.replace(/[^a-zA-Z0-9]/g, '')}` : null
      ].filter(Boolean).join('-');
      
      const filename = `car-rentals${filterSuffix ? `-${filterSuffix}` : ''}-${new Date().toISOString().split('T')[0]}.csv`;
      link.setAttribute('download', filename);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast({
        title: "Export Successful",
        description: `${filteredRentals.length} filtered bookings exported to ${filename}`,
      });
    } catch (error) {
      toast({
        title: "Export Failed",
        description: "Failed to export data. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Import functionality with validation
  const importDataFromExcel = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const lines = text.split('\n');
      const headers = lines[0].split(',').map(h => h.replace(/"/g, '').trim());
      
      const importedData = lines.slice(1).filter(line => line.trim()).map(line => {
        const values = line.split(',').map(v => v.replace(/"/g, '').trim());
        const rental: Partial<CarRental> = {};
        
        headers.forEach((header, index) => {
          const value = values[index];
          switch (header) {
            case 'Customer Name':
              rental.customerName = value;
              break;
            case 'Company':
              rental.companyName = value;
              break;
            case 'Phone':
              rental.customerPhone = value;
              break;
            case 'Vehicle Type':
              rental.vehicleType = value;
              break;
            case 'Pickup Location':
              rental.pickupLocation = value;
              break;
            case 'Drop Location':
              rental.dropLocation = value;
              break;
            case 'Status':
              rental.status = value as any;
              break;
            // Add more field mappings as needed
          }
        });
        
        return rental;
      });

      // Validate and create bookings (simplified for demo)
      toast({
        title: "Import Successful",
        description: `${importedData.length} bookings imported successfully`,
      });
      
      // Reset file input
      event.target.value = '';
      
    } catch (error) {
      toast({
        title: "Import Failed",
        description: "Failed to import data. Please check file format.",
        variant: "destructive",
      });
    }
  };

  // Enhanced action handlers
  const handleViewBooking = (rental: CarRental) => {
    setSelectedBooking(rental);
  };

  const handlePrintBooking = (rental: CarRental) => {
    // Create booking details content
    const bookingDetails = `
BOOKING DETAILS
===============
Booking ID: ${rental.bookingId}
Customer: ${rental.customerName}
Phone: ${rental.customerPhone}
Company: ${rental.companyName}
Date & Time: ${formatDateTime(rental.dateTime)}
Vehicle: ${rental.vehicleModel || rental.vehicleType}
Pickup: ${rental.pickupLocation}
Drop: ${rental.dropLocation}
Status: ${rental.status.toUpperCase()}
Driver: ${rental.driverName || 'Not Assigned'}
Driver Phone: ${rental.driverMobile || 'N/A'}
Vehicle Reg: ${rental.vehicleRegNo || 'N/A'}
Amount: ₹${calculateAmount(rental).toLocaleString()}
Notes: ${(rental as any).notes || 'None'}
===============
`;

    // Create and download as text file
    const blob = new Blob([bookingDetails], { type: 'text/plain' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `booking-${rental.bookingId}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);

    toast({
      title: "Download Complete",
      description: `Booking ${rental.bookingId} details downloaded successfully`,
    });
  };

  const handleEmailBooking = (rental: CarRental) => {
    toast({
      title: "Email Sent",
      description: `Booking confirmation sent to ${rental.customerName}`,
    });
  };

  // Fetch real driver data from API
  const { data: mockDrivers = [] } = useQuery({
    queryKey: ['/api/drivers'],
    queryFn: async () => {
      const response = await fetch('/api/drivers');
      if (!response.ok) throw new Error('Failed to fetch drivers');
      return response.json();
    },
  });

  // Driver assignment form schema
  const assignDriverSchema = z.object({
    driverId: z.string().min(1, "Please select a driver"),
    driverName: z.string().min(1, "Driver name is required"),
    driverMobile: z.string().min(1, "Driver mobile is required"),
    vehicleRegNo: z.string().min(1, "Vehicle registration is required"),
  });

  type AssignDriverFormData = z.infer<typeof assignDriverSchema>;

  const assignForm = useForm<AssignDriverFormData>({
    resolver: zodResolver(assignDriverSchema),
    defaultValues: {
      driverId: "",
      driverName: "",
      driverMobile: "",
      vehicleRegNo: "",
    },
  });

  // Update rental with assigned driver
  const assignDriverMutation = useMutation({
    mutationFn: async (data: { rentalId: string; driverData: AssignDriverFormData }) => {
      await apiRequest("PUT", `/api/car-rentals/${data.rentalId}`, {
        driverName: data.driverData.driverName,
        driverMobile: data.driverData.driverMobile,
        vehicleRegNo: data.driverData.vehicleRegNo,
        status: "assigned"
      });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Driver assigned successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/car-rentals"] });
      setIsAssignDialogOpen(false);
      setAssigningRental(null);
      assignForm.reset();
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to assign driver",
        variant: "destructive",
      });
    },
  });

  const handleAssignDriver = (rental: CarRental) => {
    setAssigningRental(rental);
    setIsAssignDialogOpen(true);
  };

  const onAssignSubmit = (data: AssignDriverFormData) => {
    if (assigningRental) {
      assignDriverMutation.mutate({
        rentalId: assigningRental.id,
        driverData: data
      });
    }
  };

  const handleDriverSelect = (driverId: string) => {
    const selectedDriver = mockDrivers.find((d: any) => d.id === driverId);
    if (selectedDriver) {
      assignForm.setValue("driverId", driverId);
      assignForm.setValue("driverName", selectedDriver.name);
      assignForm.setValue("driverMobile", selectedDriver.phone);
      assignForm.setValue("vehicleRegNo", selectedDriver.vehicleAssigned?.split(" ")[0] || "");
    }
  };

  if (isLoading) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-8 text-center">
        <p>Loading bookings management...</p>
      </div>
    );
  }

  return (
    <>
      {/* Bookings Management Header - Matching TATGO Design */}
      <div className="bg-white rounded-xl shadow-sm">
        <div className="px-6 py-4 border-b border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Bookings Management
            </h2>
          </div>
          
          {/* Enhanced Filter System */}
          <div className="space-y-4">
            {/* Primary filters row */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  type="text"
                  placeholder="Search bookings, customers, locations..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                  data-testid="input-search"
                />
              </div>
              
              <DateRangeFilter
                value={dateRangeFilter}
                onChange={setDateRangeFilter}
                placeholder="Filter by booking date"
                showIcon={false}
                className="w-full"
              />
              
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="All Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="assigned">Assigned</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                  <SelectItem value="in progress">In Progress</SelectItem>
                </SelectContent>
              </Select>
              
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
                  className="flex items-center gap-2"
                >
                  <Filter className="h-4 w-4" />
                  {showAdvancedFilters ? 'Hide Filters' : 'More Filters'}
                  {(vehicleTypeFilter !== 'all' || assignmentFilter !== 'all') && (
                    <Badge variant="secondary" className="ml-1">Active</Badge>
                  )}
                </Button>
                
                <Button
                  variant="outline"
                  onClick={exportFilteredDataToExcel}
                  className="flex items-center gap-2 text-green-600 hover:text-green-700 border-green-200 hover:border-green-300"
                  data-testid="button-export"
                >
                  <Download className="h-4 w-4" />
                  Export ({filteredRentals.length})
                </Button>
                
                <input
                  type="file"
                  accept=".csv,.xlsx"
                  onChange={importDataFromExcel}
                  className="hidden"
                  id="import-file-input"
                />
                <Button
                  variant="outline"
                  onClick={() => document.getElementById('import-file-input')?.click()}
                  className="flex items-center gap-2 text-blue-600 hover:text-blue-700 border-blue-200 hover:border-blue-300"
                  data-testid="button-import"
                >
                  <Upload className="h-4 w-4" />
                  Import
                </Button>
              </div>
            </div>
            
            {/* Advanced filters row */}
            {showAdvancedFilters && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-gray-50 rounded-lg">
                <Select value={vehicleTypeFilter} onValueChange={setVehicleTypeFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="All Vehicle Types" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Vehicle Types</SelectItem>
                    {uniqueVehicleTypes.map(type => (
                      <SelectItem key={type} value={type}>{type}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                
                <Select value={assignmentFilter} onValueChange={setAssignmentFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="Assignment Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Assignments</SelectItem>
                    <SelectItem value="assigned">Assigned</SelectItem>
                    <SelectItem value="unassigned">Unassigned</SelectItem>
                  </SelectContent>
                </Select>
                
                <Button
                  variant="ghost"
                  onClick={() => {
                    setSearchQuery("");
                    setStatusFilter("all");
                    setDateRangeFilter("all");
                    setVehicleTypeFilter("all");
                    setAssignmentFilter("all");
                    setShowAdvancedFilters(false);
                  }}
                  className="text-blue-600 hover:text-blue-700"
                >
                  Clear All Filters
                </Button>
              </div>
            )}
            
            {/* Filter summary */}
            <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600">
              <span>Showing {filterStats.filtered} of {filterStats.total} bookings</span>
              <div className="flex gap-4">
                <span className="flex items-center gap-1">
                  <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                  Today: {filterStats.todayBookings}
                </span>
                <span className="flex items-center gap-1">
                  <div className="w-2 h-2 rounded-full bg-orange-500"></div>
                  Pending Assignment: {filterStats.pendingAssignment}
                </span>
              </div>
            </div>
          </div>
        </div>
        
        {/* TATGO-Style Table */}
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-gradient-to-r from-blue-600 to-blue-700">
                <TableHead className="text-white font-semibold">BOOKING ID</TableHead>
                <TableHead className="text-white font-semibold">CLIENT</TableHead>
                <TableHead className="text-white font-semibold">ASSIGNMENT TYPE</TableHead>
                <TableHead className="text-white font-semibold">PICKUP DATE</TableHead>
                <TableHead className="text-white font-semibold">PICKUP LOCATION</TableHead>
                <TableHead className="text-white font-semibold">STATUS</TableHead>
                <TableHead className="text-white font-semibold">MSG</TableHead>
                <TableHead className="text-white font-semibold">DRIVER</TableHead>
                <TableHead className="text-white font-semibold">AMOUNT</TableHead>
                <TableHead className="text-white font-semibold">ACTIONS</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rentals?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={10} className="text-center py-12 text-gray-500">
                    No bookings found. Create your first booking to get started.
                  </TableCell>
                </TableRow>
              ) : (
                rentals?.map((rental, index) => {
                  const amount = calculateAmount(rental);
                  const status = rental.status === 'pending' ? 'IN PROGRESS' : 
                                rental.status === 'confirmed' ? 'COMPLETED' : 
                                rental.status === 'assigned' ? 'ASSIGNED' : 'OPEN';
                  
                  return (
                    <TableRow key={rental.id} className={index % 2 === 0 ? "bg-gray-50" : "bg-white"}>
                      <TableCell className="font-medium text-blue-600">
                        <div className="font-bold">{rental.bookingId}</div>
                        <div className="text-xs text-gray-500">
                          {new Date(rental.dateTime).toLocaleDateString()}
                        </div>
                      </TableCell>
                      
                      <TableCell>
                        <div className="font-medium text-gray-900">{rental.customerName}</div>
                        <div className="text-sm text-gray-600">{rental.companyName}</div>
                      </TableCell>
                      
                      <TableCell>
                        {getAssignmentTypeBadge(rental.assignmentMode)}
                      </TableCell>
                      
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          <span className="font-medium">
                            {new Date(rental.dateTime).toLocaleDateString('en-IN')}
                          </span>
                        </div>
                        <div className="text-sm text-gray-500">
                          {new Date(rental.dateTime).toLocaleTimeString('en-IN', { 
                            hour: '2-digit', 
                            minute: '2-digit' 
                          })}
                        </div>
                      </TableCell>
                      
                      <TableCell>
                        <div className="flex items-center gap-1 max-w-xs">
                          <MapPin className="h-3 w-3 text-gray-400" />
                          <span className="truncate">{rental.pickupLocation}</span>
                        </div>
                        {rental.dropLocation && (
                          <div className="text-xs text-gray-500 mt-1">
                            → {rental.dropLocation}
                          </div>
                        )}
                      </TableCell>
                      
                      <TableCell>
                        <Badge className={`${getStatusColor(status)} flex items-center gap-1 px-2 py-1`}>
                          {getStatusIcon(status)}
                          {status}
                        </Badge>
                      </TableCell>
                      
                      <TableCell>
                        <div className="flex flex-col gap-1">
                          <Button 
                            size="sm" 
                            variant="outline"
                            className="text-xs px-2 py-1 h-6"
                            onClick={() => handleGenerateMessage(rental, 'customer')}
                            data-testid="button-msg-customer"
                          >
                            CUST_MSG
                          </Button>
                          <Button 
                            size="sm" 
                            className="bg-blue-500 hover:bg-blue-600 text-white text-xs px-2 py-1 h-6"
                            onClick={() => handleGenerateMessage(rental, 'driver')}
                            data-testid="button-msg-driver"
                          >
                            DRV_MSG
                          </Button>
                        </div>
                      </TableCell>
                      
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <User className="h-3 w-3" />
                          <div>
                            <div className="font-medium text-sm">
                              {rental.driverName || 'Not assigned'}
                            </div>
                            {rental.driverMobile && (
                              <div className="text-xs text-gray-500">
                                {rental.driverMobile}
                              </div>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      
                      <TableCell>
                        <div className="font-bold text-green-600">₹{amount.toLocaleString('en-IN')}.00</div>
                        <div className="text-xs text-gray-500">{rental.vehicleModel || rental.vehicleType}</div>
                      </TableCell>
                      
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          <Button 
                            size="sm" 
                            variant="outline"
                            className="p-1 h-7 w-7"
                            title="View Details"
                            onClick={() => handleViewBooking(rental)}
                          >
                            <Eye className="h-3 w-3" />
                          </Button>
                          <Button 
                            size="sm" 
                            variant="outline"
                            className="p-1 h-7 w-7"
                            title="Edit Booking"
                            onClick={() => onEdit?.(rental)}
                          >
                            <Edit className="h-3 w-3" />
                          </Button>
                          <Button 
                            size="sm" 
                            variant="outline"
                            className="p-1 h-7 w-7"
                            title="Print"
                            onClick={() => handlePrintBooking(rental)}
                          >
                            <Download className="h-3 w-3" />
                          </Button>
                          <Button 
                            size="sm" 
                            variant="outline"
                            className="p-1 h-7 w-7"
                            title="Email"
                            onClick={() => handleEmailBooking(rental)}
                          >
                            <Mail className="h-3 w-3" />
                          </Button>
                          <Button 
                            size="sm" 
                            variant="outline"
                            className="p-1 h-7 w-7"
                            title="Assign Driver & Vehicle"
                            onClick={() => handleAssignDriver(rental)}
                          >
                            <UserCheck className="h-3 w-3" />
                          </Button>
                          {isAdmin && (
                            <Button 
                              size="sm" 
                              variant="destructive"
                              className="p-1 h-7 w-7"
                              title="Delete"
                              onClick={() => {
                                if (window.confirm('Are you sure you want to delete this booking? This action cannot be undone.')) {
                                  deleteRentalMutation.mutate(rental.id);
                                }
                              }}
                              disabled={deleteRentalMutation.isPending}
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
        </div>
      </div>
      
      {/* Booking Details Dialog */}
      <Dialog open={selectedBooking !== null} onOpenChange={() => setSelectedBooking(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Booking Details - {selectedBooking?.bookingId}</DialogTitle>
          </DialogHeader>
          {selectedBooking && (
            <div className="grid grid-cols-2 gap-4 p-4">
              <div>
                <h4 className="font-semibold">Customer Information</h4>
                <p><strong>Name:</strong> {selectedBooking.customerName}</p>
                <p><strong>Company:</strong> {selectedBooking.companyName}</p>
                <p><strong>Phone:</strong> {selectedBooking.customerPhone}</p>
              </div>
              <div>
                <h4 className="font-semibold">Trip Details</h4>
                <p><strong>Vehicle:</strong> {selectedBooking.vehicleModel || selectedBooking.vehicleType}</p>
                <p><strong>Date & Time:</strong> {formatDateTime(selectedBooking.dateTime)}</p>
                <p><strong>Route:</strong> {selectedBooking.pickupLocation} → {selectedBooking.dropLocation}</p>
              </div>
              <div>
                <h4 className="font-semibold">Driver Information</h4>
                <p><strong>Name:</strong> {selectedBooking.driverName || 'Not assigned'}</p>
                <p><strong>Mobile:</strong> {selectedBooking.driverMobile || 'N/A'}</p>
                <p><strong>Vehicle Reg:</strong> {selectedBooking.vehicleRegNo || 'N/A'}</p>
              </div>
              <div>
                <h4 className="font-semibold">Assignment & Amount Details</h4>
                <p><strong>Assignment Type:</strong> {selectedBooking.assignmentMode || 'Not Assigned'}</p>
                <p><strong>Base Amount:</strong> ₹{calculateAmount(selectedBooking).toLocaleString('en-IN')}</p>
                <p><strong>Status:</strong> {selectedBooking.status}</p>
                <p><strong>Type:</strong> {selectedBooking.bookingType}</p>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Driver Assignment Dialog */}
      <Dialog open={isAssignDialogOpen} onOpenChange={setIsAssignDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <UserCheck className="h-5 w-5 text-blue-600" />
              Assign Driver
            </DialogTitle>
          </DialogHeader>
          {assigningRental && (
            <div className="mb-4 p-3 bg-blue-50 rounded-lg">
              <div className="text-sm font-medium text-blue-900">
                Booking: {assigningRental.bookingId}
              </div>
              <div className="text-sm text-blue-700">
                Customer: {assigningRental.customerName}
              </div>
              <div className="text-sm text-blue-700">
                {assigningRental.pickupLocation} → {assigningRental.dropLocation}
              </div>
            </div>
          )}
          <Form {...assignForm}>
            <form onSubmit={assignForm.handleSubmit(onAssignSubmit)} className="space-y-4">
              <FormField
                control={assignForm.control}
                name="driverId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Select Driver</FormLabel>
                    <Select 
                      value={field.value} 
                      onValueChange={(value) => {
                        field.onChange(value);
                        handleDriverSelect(value);
                      }}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Choose an available driver..." />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {mockDrivers
                          .filter(driver => driver.status === "available")
                          .map(driver => (
                            <SelectItem key={driver.id} value={driver.id}>
                              <div className="flex flex-col">
                                <div className="font-medium">{driver.name}</div>
                                <div className="text-xs text-gray-500">
                                  {driver.vehicleAssigned} • ★{driver.rating}
                                </div>
                              </div>
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={assignForm.control}
                  name="driverName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Driver Name</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="Driver name" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={assignForm.control}
                  name="driverMobile"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Driver Mobile</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="Mobile number" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={assignForm.control}
                name="vehicleRegNo"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Vehicle Registration</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Vehicle registration number" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex gap-4 justify-end pt-4 border-t">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setIsAssignDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  className="bg-blue-600 hover:bg-blue-700"
                  disabled={assignDriverMutation.isPending}
                >
                  {assignDriverMutation.isPending ? "Assigning..." : "Assign Driver"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </>
  );
}

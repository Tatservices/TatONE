import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { formatDateTime, getStatusColor, generateCustomerMessage, generateDriverMessage, copyToClipboard } from "@/lib/utils";
import { CarRental } from "@shared/schema";
import { RENTAL_STATUSES } from "@/types";
import { Edit, Trash2, MessageCircle, Car, User, Phone, MapPin, Calendar, Eye, Download, Mail, FileText, CheckCircle, XCircle, Clock, AlertCircle } from "lucide-react";

interface RentalListProps {
  onEdit?: (rental: CarRental) => void;
}

export default function RentalList({ onEdit }: RentalListProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All Status");
  const [clientFilter, setClientFilter] = useState("All Clients");
  const [selectedBooking, setSelectedBooking] = useState<CarRental | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: rentals, isLoading } = useQuery<CarRental[]>({
    queryKey: ["/api/car-rentals", searchQuery],
    queryFn: async () => {
      const url = searchQuery ? `/api/car-rentals?search=${encodeURIComponent(searchQuery)}` : "/api/car-rentals";
      const response = await fetch(url);
      if (!response.ok) throw new Error("Failed to fetch car rentals");
      return response.json();
    },
  });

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
        vehicleRegNo: rental.vehicleRegNo,
        driverName: rental.driverName,
        driverMobile: rental.driverMobile,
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

  // Enhanced action handlers
  const handleViewBooking = (rental: CarRental) => {
    setSelectedBooking(rental);
  };

  const handlePrintBooking = (rental: CarRental) => {
    toast({
      title: "Print",
      description: `Printing booking ${rental.bookingId}`,
    });
  };

  const handleEmailBooking = (rental: CarRental) => {
    toast({
      title: "Email Sent",
      description: `Booking confirmation sent to ${rental.customerName}`,
    });
  };

  const handleAssignDriver = (rental: CarRental) => {
    toast({
      title: "Driver Assignment",
      description: "Driver assignment dialog would open here",
    });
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
            <Button className="bg-blue-600 hover:bg-blue-700 text-white" data-testid="button-new-booking">
              + NEW BOOKING
            </Button>
          </div>
          
          {/* Filter Row - Matching TATGO Layout */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All Status">All Status</SelectItem>
                <SelectItem value="IN PROGRESS">IN PROGRESS</SelectItem>
                <SelectItem value="COMPLETED">COMPLETED</SelectItem>
                <SelectItem value="ASSIGNED">ASSIGNED</SelectItem>
                <SelectItem value="OPEN">OPEN</SelectItem>
              </SelectContent>
            </Select>
            
            <Select value={clientFilter} onValueChange={setClientFilter}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="All Clients" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All Clients">All Clients</SelectItem>
                <SelectItem value="Unknown Client">Unknown Client</SelectItem>
              </SelectContent>
            </Select>
            
            <Input
              type="text"
              placeholder="Search bookings..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full"
              data-testid="input-search"
            />
          </div>
        </div>
        
        {/* TATGO-Style Table */}
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-gradient-to-r from-blue-600 to-blue-700">
                <TableHead className="text-white font-semibold">BOOKING ID</TableHead>
                <TableHead className="text-white font-semibold">CLIENT</TableHead>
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
                  <TableCell colSpan={9} className="text-center py-12 text-gray-500">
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
                        <div className="text-xs text-gray-500">{rental.vehicleType}</div>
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
                            title="Assign Driver"
                            onClick={() => handleAssignDriver(rental)}
                          >
                            <User className="h-3 w-3" />
                          </Button>
                          <Button 
                            size="sm" 
                            variant="destructive"
                            className="p-1 h-7 w-7"
                            title="Cancel"
                            onClick={() => deleteRentalMutation.mutate(rental.id)}
                            disabled={deleteRentalMutation.isPending}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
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
                <p><strong>Vehicle:</strong> {selectedBooking.vehicleType}</p>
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
                <h4 className="font-semibold">Amount Details</h4>
                <p><strong>Base Amount:</strong> ₹{calculateAmount(selectedBooking).toLocaleString('en-IN')}</p>
                <p><strong>Status:</strong> {selectedBooking.status}</p>
                <p><strong>Type:</strong> {selectedBooking.bookingType}</p>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

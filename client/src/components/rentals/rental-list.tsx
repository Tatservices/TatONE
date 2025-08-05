import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { formatDateTime, getStatusColor, generateCustomerMessage, generateDriverMessage, copyToClipboard } from "@/lib/utils";
import { CarRental } from "@shared/schema";
import { RENTAL_STATUSES } from "@/types";

interface RentalListProps {
  onEdit?: (rental: CarRental) => void;
}

export default function RentalList({ onEdit }: RentalListProps) {
  const [searchQuery, setSearchQuery] = useState("");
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

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'assigned':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'confirmed':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'cancelled':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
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

  if (isLoading) {
    return (
      <div className="tat-card p-8 text-center">
        <p>Loading car rental bookings...</p>
      </div>
    );
  }

  return (
    <div className="tat-card">
      <div className="px-6 py-4 border-b border-gray-200">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
          <h3 className="text-lg font-medium text-gray-900">Bookings Directory</h3>
          <div className="mt-4 sm:mt-0">
            <form onSubmit={handleSearch} className="flex">
              <Input
                type="text"
                placeholder="Search bookings..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="tat-search-input rounded-r-none"
              />
              <Button type="submit" className="tat-btn-primary rounded-l-none">
                <span className="material-icons">search</span>
              </Button>
            </form>
          </div>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Booking ID</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Customer</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Trip Details</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Vehicle</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Driver</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {rentals?.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-6 py-8 text-center text-gray-500">
                  No car rental bookings found. Create your first booking to get started.
                </td>
              </tr>
            ) : (
              rentals?.map((rental) => (
                <tr key={rental.id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {rental.bookingId}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">{rental.customerName}</div>
                    <div className="text-sm text-gray-500">{rental.companyName}</div>
                    <div className="text-sm text-gray-500">{rental.customerPhone}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    <div>{formatDateTime(rental.dateTime)}</div>
                    <div className="text-gray-500">{rental.pickupLocation} → {rental.dropLocation}</div>
                    <div className="text-gray-500">{rental.bookingType.charAt(0).toUpperCase() + rental.bookingType.slice(1).replace('-', ' ')}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    <div>{rental.vehicleType} ({rental.acOption || 'AC'})</div>
                    <div className="text-gray-500">{rental.vehicleRegNo}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    <div>{rental.driverName}</div>
                    <div className="text-gray-500">{rental.driverMobile}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <StatusSelect rental={rental} />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                    <Button size="sm" variant="outline" title="Edit" onClick={() => onEdit?.(rental)} className="text-xs">
                      <span className="material-icons text-sm">edit</span>
                      <span className="ml-1">Edit</span>
                    </Button>
                    <Button
                      size="sm"
                      className="tat-btn-success text-xs"
                      onClick={() => handleGenerateMessage(rental, 'customer')}
                      title="Customer Message"
                    >
                      <span className="material-icons text-sm">message</span>
                      <span className="ml-1">Msg_Cust</span>
                    </Button>
                    <Button
                      size="sm"
                      className="bg-blue-500 hover:bg-blue-600 text-white text-xs"
                      onClick={() => handleGenerateMessage(rental, 'driver')}
                      title="Driver Message"
                    >
                      <span className="material-icons text-sm">local_shipping</span>
                      <span className="ml-1">Msg_Driver</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => deleteRentalMutation.mutate(rental.id)}
                      disabled={deleteRentalMutation.isPending}
                      title="Cancel Booking"
                    >
                      <span className="material-icons">cancel</span>
                    </Button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

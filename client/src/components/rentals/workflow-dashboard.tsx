import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Car, Clock, CheckCircle, AlertCircle, User, MapPin, Phone, Star, Edit, Eye, RotateCcw, Receipt, Copy, MessageSquare, Trash2, Search, Upload, Download, FileSpreadsheet, Zap } from "lucide-react";
import { CarRental } from "@shared/schema";
import VendorAssignmentForm from "./vendor-assignment-form";
import DriverAssignmentForm from "./driver-assignment-form";
import TripCompletionForm from "./trip-completion-form";
import FeedbackForm from "./feedback-form";
import ComprehensiveEditForm from "./comprehensive-edit-form";
import WorkflowProgressView from "./workflow-progress-view";
import BillPreview from "./bill-preview";
import SLAMonitoringDashboard from "./sla-monitoring-dashboard";
import WorkflowAutomation from "./workflow-automation";
import { generateCustomerMessage, generateDriverMessage, copyMessageToClipboard } from "./message-templates";

interface WorkflowDashboardProps {
  onCreateBooking?: () => void;
}

const getStatusConfig = (status: string) => {
  const configs = {
    pending: { 
      color: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300",
      icon: Clock,
      label: "Pending Vendor Assignment"
    },
    confirmed: { 
      color: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300",
      icon: CheckCircle,
      label: "Booking Confirmed"
    },
    vendor_assigned: { 
      color: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300",
      icon: User,
      label: "Vendor Assigned"
    },
    driver_assigned: { 
      color: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300",
      icon: Car,
      label: "Driver Assigned"
    },
    in_progress: { 
      color: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300",
      icon: MapPin,
      label: "Trip In Progress"
    },
    completed: { 
      color: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300",
      icon: CheckCircle,
      label: "Trip Completed"
    },
    feedback_pending: { 
      color: "bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-300",
      icon: Star,
      label: "Feedback Pending"
    },
    billing_pending: { 
      color: "bg-teal-100 text-teal-800 dark:bg-teal-900 dark:text-teal-300",
      icon: Receipt,
      label: "Billing Pending"
    },
    closed: { 
      color: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-300",
      icon: CheckCircle,
      label: "Completed & Closed"
    }
  };
  return configs[status as keyof typeof configs] || configs.pending;
};

const getPriorityBadge = (priority: string) => {
  const configs = {
    low: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300",
    medium: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300",
    high: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300",
    urgent: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300"
  };
  return configs[priority as keyof typeof configs] || configs.medium;
};

function BookingTableRow({ booking, onUpdate, onDelete, isSelected, onSelect }: { 
  booking: CarRental; 
  onUpdate: () => void; 
  onDelete: (id: string) => void;
  isSelected: boolean;
  onSelect: (id: string, checked: boolean) => void;
}) {
  const statusConfig = getStatusConfig(booking.status);
  const StatusIcon = statusConfig.icon;
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [showEditForm, setShowEditForm] = useState(false);

  const startTripMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", `/api/car-rentals/${booking.id}/start-trip`, {});
      return response.json();
    },
    onSuccess: () => {
      toast({ title: "Success", description: "Trip started successfully" });
      queryClient.invalidateQueries({ queryKey: ["/api/car-rentals"] });
      onUpdate();
    }
  });

  const generateBillMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", `/api/car-rentals/${booking.id}/generate-bill`, {});
      return response.json();
    },
    onSuccess: () => {
      toast({ title: "Success", description: "Bill generated successfully" });
      queryClient.invalidateQueries({ queryKey: ["/api/car-rentals"] });
      onUpdate();
    }
  });

  const [showBillPreview, setShowBillPreview] = useState(false);

  const closeBookingMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", `/api/car-rentals/${booking.id}/close`, {});
      return response.json();
    },
    onSuccess: () => {
      toast({ title: "Success", description: "Booking closed successfully" });
      queryClient.invalidateQueries({ queryKey: ["/api/car-rentals"] });
      onUpdate();
    }
  });

  const getSLAStatus = () => {
    if (!booking.createdAt || !booking.slaHours) return null;
    
    const createdTime = new Date(booking.createdAt).getTime();
    const slaTime = createdTime + (booking.slaHours * 60 * 60 * 1000);
    const currentTime = new Date().getTime();
    
    if (booking.status === "pending" && currentTime > slaTime) {
      return { status: "breached", color: "text-red-600" };
    } else if (booking.status === "pending") {
      const timeLeft = slaTime - currentTime;
      const hoursLeft = Math.floor(timeLeft / (60 * 60 * 1000));
      return { status: `${hoursLeft}h left`, color: hoursLeft < 1 ? "text-orange-600" : "text-blue-600" };
    }
    return null;
  };

  const slaStatus = getSLAStatus();

  const getActionButtons = () => {
    const buttons = [];
    
    // Always available view button with workflow progress
    buttons.push(
      <TooltipProvider key="view-tooltip">
        <Tooltip>
          <TooltipTrigger asChild>
            <Dialog>
              <DialogTrigger asChild>
                <Button size="sm" variant="outline">
                  <Eye className="w-4 h-4" />
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Workflow Progress - {booking.bookingId}</DialogTitle>
                  <DialogDescription>Complete booking workflow with status indicators</DialogDescription>
                </DialogHeader>
                <div className="space-y-6">
                  {/* Workflow Progress Steps */}
                  <WorkflowProgressView booking={booking} />
                </div>
              </DialogContent>
            </Dialog>
          </TooltipTrigger>
          <TooltipContent><p>View Workflow Progress</p></TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );

    // Get current user for admin check
    const { data: currentUser } = useQuery<{ role: string; user?: { role: string } }>({
      queryKey: ["/api/auth/me"],
    });
    
    const userRole = currentUser?.role || currentUser?.user?.role;
    const isAdmin = userRole === "admin" || userRole === "super_admin";
    const isWorkflowCompleted = ["completed", "closed", "billing_pending"].includes(booking.status);
    
    // Debug log
    console.log("Dashboard - User Role:", userRole, "Is Admin:", isAdmin, "Workflow Completed:", isWorkflowCompleted, "Booking Status:", booking.status);
    
    // Only show edit button if user is admin OR workflow is not completed
    if (isAdmin || !isWorkflowCompleted) {
      buttons.push(
        <TooltipProvider key="edit-tooltip">
          <Tooltip>
            <TooltipTrigger asChild>
              <Dialog open={showEditForm} onOpenChange={setShowEditForm}>
                <DialogTrigger asChild>
                  <Button size="sm" variant="outline">
                    <Edit className="w-4 h-4" />
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>
                      {isWorkflowCompleted && isAdmin ? "Admin Edit" : "Edit"} Booking - {booking.bookingId}
                    </DialogTitle>
                    <DialogDescription>
                      {isWorkflowCompleted && isAdmin 
                        ? "Administrator access - Full workflow editing enabled"
                        : "Comprehensive editing for all booking details, driver info, billing, and feedback"
                      }
                    </DialogDescription>
                  </DialogHeader>
                  <ComprehensiveEditForm 
                    booking={booking} 
                    onSuccess={() => {
                      setShowEditForm(false);
                      onUpdate();
                    }}
                    onCancel={() => setShowEditForm(false)}
                  />
                </DialogContent>
              </Dialog>
            </TooltipTrigger>
            <TooltipContent>
              <p>{isWorkflowCompleted && isAdmin ? "Admin Edit Booking" : "Edit Booking"}</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      );
    }

    // Message buttons - always available
    buttons.push(
      <TooltipProvider key="customer-msg-tooltip">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button 
              size="sm" 
              variant="outline"
              onClick={() => {
                const message = generateCustomerMessage(booking);
                copyMessageToClipboard(message, "Customer", toast);
              }}
            >
              <MessageSquare className="w-4 h-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent><p>Copy Customer Message</p></TooltipContent>
        </Tooltip>
      </TooltipProvider>,
      <TooltipProvider key="driver-msg-tooltip">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button 
              size="sm" 
              variant="outline"
              onClick={() => {
                const message = generateDriverMessage(booking);
                copyMessageToClipboard(message, "Driver", toast);
              }}
            >
              <Copy className="w-4 h-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent><p>Copy Driver Message</p></TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );

    // Admin-only delete button
    if (isAdmin) {
      buttons.push(
        <TooltipProvider key="delete-tooltip">
          <Tooltip>
            <TooltipTrigger asChild>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button size="sm" variant="outline" className="text-red-600 hover:text-red-700 hover:bg-red-50">
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete Booking</AlertDialogTitle>
                    <AlertDialogDescription>
                      Are you sure you want to delete booking {booking.bookingId}? This action cannot be undone and will permanently remove all booking data, including trip details, billing information, and feedback.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction 
                      onClick={() => onDelete(booking.id)}
                      className="bg-red-600 hover:bg-red-700 text-white"
                    >
                      Delete Booking
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </TooltipTrigger>
            <TooltipContent><p>Delete Booking (Admin Only)</p></TooltipContent>
          </Tooltip>
        </TooltipProvider>
      );
    }

    // Status-specific buttons
    if (booking.status === "pending") {
      buttons.push(
        <TooltipProvider key="vendor-tooltip">
          <Tooltip>
            <TooltipTrigger asChild>
              <Dialog>
                <DialogTrigger asChild>
                  <Button size="sm" className="bg-blue-600 hover:bg-blue-700">
                    <User className="w-4 h-4" />
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Assign Vendor</DialogTitle>
                    <DialogDescription>Select a vendor to handle booking {booking.bookingId}</DialogDescription>
                  </DialogHeader>
                  <VendorAssignmentForm bookingId={booking.id} onSuccess={onUpdate} />
                </DialogContent>
              </Dialog>
            </TooltipTrigger>
            <TooltipContent><p>Assign Vendor</p></TooltipContent>
          </Tooltip>
        </TooltipProvider>
      );
    } else if (booking.status === "confirmed") {
      buttons.push(
        <TooltipProvider key="vendor-tooltip">
          <Tooltip>
            <TooltipTrigger asChild>
              <Dialog>
                <DialogTrigger asChild>
                  <Button size="sm" className="bg-blue-600 hover:bg-blue-700">
                    <User className="w-4 h-4" />
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Assign Vendor</DialogTitle>
                    <DialogDescription>Select a vendor to handle booking {booking.bookingId}</DialogDescription>
                  </DialogHeader>
                  <VendorAssignmentForm bookingId={booking.id} onSuccess={onUpdate} />
                </DialogContent>
              </Dialog>
            </TooltipTrigger>
            <TooltipContent><p>Assign Vendor</p></TooltipContent>
          </Tooltip>
        </TooltipProvider>
      );
    } else if (booking.status === "vendor_assigned") {
      buttons.push(
        <TooltipProvider key="driver-tooltip">
          <Tooltip>
            <TooltipTrigger asChild>
              <Dialog>
                <DialogTrigger asChild>
                  <Button size="sm" className="bg-purple-600 hover:bg-purple-700">
                    <Car className="w-4 h-4" />
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Assign Driver & Vehicle</DialogTitle>
                    <DialogDescription>Assign driver and vehicle details for booking {booking.bookingId}</DialogDescription>
                  </DialogHeader>
                  <DriverAssignmentForm bookingId={booking.id} onSuccess={onUpdate} />
                </DialogContent>
              </Dialog>
            </TooltipTrigger>
            <TooltipContent><p>Assign Driver</p></TooltipContent>
          </Tooltip>
        </TooltipProvider>
      );
    } else if (booking.status === "driver_assigned") {
      buttons.push(
        <TooltipProvider key="start-tooltip">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button 
                size="sm" 
                className="bg-orange-600 hover:bg-orange-700"
                onClick={() => startTripMutation.mutate()}
                disabled={startTripMutation.isPending}
              >
                <MapPin className="w-4 h-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent><p>Start Trip</p></TooltipContent>
          </Tooltip>
        </TooltipProvider>
      );
    } else if (booking.status === "in_progress") {
      buttons.push(
        <TooltipProvider key="complete-tooltip">
          <Tooltip>
            <TooltipTrigger asChild>
              <Dialog>
                <DialogTrigger asChild>
                  <Button size="sm" className="bg-green-600 hover:bg-green-700">
                    <CheckCircle className="w-4 h-4" />
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Complete Trip</DialogTitle>
                    <DialogDescription>Mark trip as completed and enter final details</DialogDescription>
                  </DialogHeader>
                  <div className="max-h-[70vh] overflow-y-auto pr-2">
                    <TripCompletionForm bookingId={booking.id} onSuccess={onUpdate} />
                  </div>
                </DialogContent>
              </Dialog>
            </TooltipTrigger>
            <TooltipContent><p>Complete Trip</p></TooltipContent>
          </Tooltip>
        </TooltipProvider>
      );
    } else if (booking.status === "completed") {
      buttons.push(
        <TooltipProvider key="feedback-tooltip">
          <Tooltip>
            <TooltipTrigger asChild>
              <Dialog>
                <DialogTrigger asChild>
                  <Button size="sm" className="bg-indigo-600 hover:bg-indigo-700">
                    <Star className="w-4 h-4" />
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Customer Feedback</DialogTitle>
                    <DialogDescription>Collect feedback for booking {booking.bookingId}</DialogDescription>
                  </DialogHeader>
                  <FeedbackForm bookingId={booking.id} onSuccess={onUpdate} />
                </DialogContent>
              </Dialog>
            </TooltipTrigger>
            <TooltipContent><p>Collect Feedback</p></TooltipContent>
          </Tooltip>
        </TooltipProvider>
      );
    } else if (booking.status === "feedback_pending") {
      buttons.push(
        <TooltipProvider key="billing-tooltip">
          <Tooltip>
            <TooltipTrigger asChild>
              <Dialog open={showBillPreview} onOpenChange={setShowBillPreview}>
                <DialogTrigger asChild>
                  <Button 
                    size="sm" 
                    className="bg-teal-600 hover:bg-teal-700"
                    disabled={generateBillMutation.isPending}
                  >
                    <Receipt className="w-4 h-4" />
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Bill Preview - {booking.bookingId}</DialogTitle>
                    <DialogDescription>
                      Review billing details before generating invoice
                    </DialogDescription>
                  </DialogHeader>
                  <BillPreview booking={booking} />
                  <div className="flex justify-end gap-2 mt-4">
                    <Button variant="outline" onClick={() => setShowBillPreview(false)}>
                      Cancel
                    </Button>
                    <Button 
                      onClick={() => {
                        generateBillMutation.mutate();
                        setShowBillPreview(false);
                      }}
                      disabled={generateBillMutation.isPending}
                      className="bg-teal-600 hover:bg-teal-700"
                    >
                      {generateBillMutation.isPending ? "Generating..." : "Generate Bill"}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </TooltipTrigger>
            <TooltipContent><p>Preview & Generate Bill</p></TooltipContent>
          </Tooltip>
        </TooltipProvider>
      );
    } else if (booking.status === "billing_pending") {
      buttons.push(
        <TooltipProvider key="close-tooltip">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button 
                size="sm" 
                className="bg-emerald-600 hover:bg-emerald-700"
                onClick={() => closeBookingMutation.mutate()}
                disabled={closeBookingMutation.isPending}
              >
                <CheckCircle className="w-4 h-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent><p>Close Booking</p></TooltipContent>
          </Tooltip>
        </TooltipProvider>
      );
    } else if (booking.status === "closed") {
      buttons.push(
        <TooltipProvider key="reopen-tooltip">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button size="sm" variant="outline">
                <RotateCcw className="w-4 h-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent><p>Reopen Booking</p></TooltipContent>
          </Tooltip>
        </TooltipProvider>
      );
    }

    return buttons;
  };

  return (
    <TableRow className={`border-b hover:bg-gray-50 dark:hover:bg-gray-800/50 ${
      isSelected ? 'bg-blue-50 dark:bg-blue-900/20' : ''
    }`}>
      <TableCell className="w-12">
        <Checkbox
          checked={isSelected}
          onCheckedChange={(checked) => onSelect(booking.id, checked as boolean)}
        />
      </TableCell>
      <TableCell>
        <div className="font-medium">{booking.bookingId}</div>
        <div className="text-sm text-gray-500">{booking.companyName}</div>
      </TableCell>
      <TableCell>
        <div className="font-medium">{booking.customerName}</div>
        <div className="text-sm text-gray-500">{booking.customerPhone}</div>
      </TableCell>
      <TableCell>
        <div className="text-sm">{new Date(booking.dateTime).toLocaleDateString()}</div>
        <div className="text-xs text-gray-500">{new Date(booking.dateTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</div>
      </TableCell>
      <TableCell>
        <div className="text-sm font-medium">{booking.vehicleType}</div>
        <div className="text-xs text-gray-500">{booking.bookingType}</div>
      </TableCell>
      <TableCell>
        <div className="text-sm">{booking.pickupLocation}</div>
        <div className="text-xs text-gray-500 mt-1">↓ {booking.dropLocation}</div>
      </TableCell>
      <TableCell>
        {booking.driverName ? (
          <div>
            {booking.vehicleRegNo && <div className="text-xs text-blue-600 font-medium">{booking.vehicleRegNo}</div>}
            <div className="font-medium text-sm">{booking.driverName}</div>
            <div className="text-xs text-gray-500">{booking.driverMobile}</div>
          </div>
        ) : (
          <span className="text-gray-400 text-sm">Not assigned</span>
        )}
      </TableCell>
      <TableCell>
        <div className="flex flex-col gap-1">
          <Badge className={statusConfig.color}>
            <StatusIcon className="w-3 h-3 mr-1" />
            {statusConfig.label}
          </Badge>
          <Badge className={getPriorityBadge(booking.priority || "medium")}>
            {booking.priority?.toUpperCase() || "MEDIUM"}
          </Badge>
          {slaStatus && (
            <Badge variant="outline" className={slaStatus.color}>
              {slaStatus.status}
            </Badge>
          )}
        </div>
      </TableCell>
      <TableCell className="text-center">
        <div className="flex flex-wrap gap-1 justify-center">
          {getActionButtons()}
        </div>
      </TableCell>
    </TableRow>
  );
}

export default function WorkflowDashboard({ onCreateBooking }: WorkflowDashboardProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("all");
  const [showEditForm, setShowEditForm] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedBookings, setSelectedBookings] = useState<string[]>([]);
  const [showImportDialog, setShowImportDialog] = useState(false);

  const deleteMutation = useMutation({
    mutationFn: async (bookingId: string) => {
      const response = await apiRequest("DELETE", `/api/car-rentals/${bookingId}`);
      return response.json();
    },
    onSuccess: () => {
      toast({ title: "Success", description: "Booking deleted successfully" });
      queryClient.invalidateQueries({ queryKey: ["/api/car-rentals"] });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to delete booking", variant: "destructive" });
    },
  });

  const handleDeleteBooking = (bookingId: string) => {
    deleteMutation.mutate(bookingId);
  };

  // Export mutation
  const exportMutation = useMutation({
    mutationFn: async () => {
      const bookingsToExport = selectedBookings.length > 0 
        ? filteredBookings.filter(booking => selectedBookings.includes(booking.id))
        : filteredBookings;
      
      const response = await apiRequest("POST", "/api/car-rentals/export", {
        bookings: bookingsToExport
      });
      return response.blob();
    },
    onSuccess: (blob) => {
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `car-rentals-export-${new Date().toISOString().split('T')[0]}.xlsx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast({ title: "Success", description: "Bookings exported successfully" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to export bookings", variant: "destructive" });
    },
  });

  // Import mutation
  const importMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      const response = await fetch('/api/car-rentals/import', {
        method: 'POST',
        body: formData,
      });
      return response.json();
    },
    onSuccess: (result) => {
      toast({ 
        title: "Import Complete", 
        description: `${result.success} bookings imported, ${result.errors.length} errors` 
      });
      queryClient.invalidateQueries({ queryKey: ["/api/car-rentals"] });
      setShowImportDialog(false);
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to import bookings", variant: "destructive" });
    },
  });

  // Selection handlers
  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedBookings(filteredBookings.map(booking => booking.id));
    } else {
      setSelectedBookings([]);
    }
  };

  const handleSelectBooking = (bookingId: string, checked: boolean) => {
    if (checked) {
      setSelectedBookings(prev => [...prev, bookingId]);
    } else {
      setSelectedBookings(prev => prev.filter(id => id !== bookingId));
    }
  };

  const handleImportFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      importMutation.mutate(file);
    }
  };

  const handleDownloadTemplate = () => {
    // Create CSV template with car rental fields from database schema
    const templateHeaders = [
      "Booking ID",
      "Customer Type",
      "Company Name",
      "Customer Name", 
      "Customer Phone",
      "Customer Email",
      "Booking Type",
      "Date & Time",
      "Pickup Location",
      "Pickup Location Map",
      "Drop Location",
      "Vehicle Type",
      "AC Option",
      "Special Requirements",
      "Priority",
      "Status",
      "Driver Name",
      "Driver Mobile",
      "Driver License",
      "Vehicle Reg No",
      "Vehicle Model",
      "Vehicle Color",
      "Actual Pickup Location",
      "Actual Drop Location",
      "Odometer Start",
      "Odometer End",
      "Customer Rating",
      "Customer Feedback",
      "Customer Complaints",
      "Notes"
    ];

    // Sample data showing expected format
    const sampleData = [
      "280825T123",
      "B2B",
      "ABC Corporation", 
      "John Doe",
      "9876543210",
      "john@abc.com",
      "Hourly – 4hrs/40kms",
      "2025-08-28 10:00 AM",
      "Bangalore Airport",
      "https://maps.google.com/...",
      "Electronic City",
      "Sedan",
      "AC",
      "VIP customer - priority service",
      "high",
      "pending",
      "Raj Kumar",
      "9988776655",
      "KA123456789",
      "KA-01-AB-1234",
      "Swift Dzire",
      "White",
      "Terminal 1 Gate 5",
      "Phase 1 Main Gate",
      "45000",
      "45085",
      "5",
      "Excellent service",
      "None",
      "Handle with care"
    ];

    const csvContent = [
      templateHeaders.join(","),
      sampleData.map(field => `"${field}"`).join(",")
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = window.URL.createObjectURL(blob);
    
    const link = document.createElement("a");
    link.href = url;
    link.download = `car-rental-template-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);

    toast({
      title: "Template Downloaded",
      description: "Car rental template downloaded successfully with sample data",
    });
  };

  const { data: allBookings = [], isLoading } = useQuery<CarRental[]>({
    queryKey: ["/api/car-rentals"],
  });

  const { data: slaBreached = [] } = useQuery<CarRental[]>({
    queryKey: ["/api/car-rentals/sla-breached"],
  });

  const getFilteredBookings = () => {
    let filtered = allBookings;
    
    // Filter by tab
    if (activeTab === "sla-monitoring") {
      filtered = slaBreached;
    } else if (activeTab === "pending") {
      filtered = allBookings.filter(booking => ["pending", "confirmed", "vendor_assigned", "driver_assigned"].includes(booking.status));
    } else if (activeTab === "completed") {
      filtered = allBookings.filter(booking => ["completed", "feedback_pending"].includes(booking.status));
    } else if (activeTab !== "all") {
      filtered = allBookings.filter(booking => booking.status === activeTab);
    }
    
    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(booking => 
        booking.bookingId.toLowerCase().includes(query) ||
        booking.customerName.toLowerCase().includes(query) ||
        booking.companyName || "".toLowerCase().includes(query) ||
        booking.customerPhone.toLowerCase().includes(query) ||
        booking.pickupLocation.toLowerCase().includes(query) ||
        booking.dropLocation.toLowerCase().includes(query) ||
        booking.vehicleType.toLowerCase().includes(query) ||
        booking.driverName?.toLowerCase().includes(query) ||
        booking.vehicleRegNo?.toLowerCase().includes(query) ||
        booking.status.toLowerCase().includes(query)
      );
    }
    
    return filtered;
  };

  const getStatusCounts = () => {
    const counts = allBookings.reduce((acc, booking) => {
      acc[booking.status] = (acc[booking.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    return {
      pending: counts.pending || 0,
      confirmed: counts.confirmed || 0,
      vendor_assigned: counts.vendor_assigned || 0,
      driver_assigned: counts.driver_assigned || 0,
      in_progress: counts.in_progress || 0,
      completed: counts.completed || 0,
      feedback_pending: counts.feedback_pending || 0,
      billing_pending: counts.billing_pending || 0,
      closed: counts.closed || 0,
      sla_breached: slaBreached.length
    };
  };

  const counts = getStatusCounts();
  const filteredBookings = getFilteredBookings();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-2 text-gray-600 dark:text-gray-400">Loading bookings...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Search and Actions Bar */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
            <div className="flex-1 max-w-md">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  placeholder="Search bookings by ID, customer, phone, location, vehicle..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            
            <div className="flex gap-2">
              {/* Selection Info */}
              {selectedBookings.length > 0 && (
                <Badge variant="outline" className="mr-2">
                  {selectedBookings.length} selected
                </Badge>
              )}
              
              {/* Import Button */}
              <Dialog open={showImportDialog} onOpenChange={setShowImportDialog}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm">
                    <Upload className="w-4 h-4 mr-2" />
                    Import
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Import Bookings</DialogTitle>
                    <DialogDescription>
                      Upload an Excel file to import multiple bookings at once
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                      <FileSpreadsheet className="w-12 h-12 mx-auto text-gray-400 mb-4" />
                      <p className="text-sm text-gray-600 mb-4">
                        Select an Excel file (.xlsx) with booking data
                      </p>
                      <input
                        type="file"
                        accept=".xlsx,.xls"
                        onChange={handleImportFile}
                        className="hidden"
                        id="import-file"
                      />
                      <label htmlFor="import-file">
                        <Button variant="outline" size="sm" asChild>
                          <span className="cursor-pointer">
                            <Upload className="w-4 h-4 mr-2" />
                            Choose File
                          </span>
                        </Button>
                      </label>
                    </div>
                    
                    <div className="text-xs text-gray-500">
                      <p><strong>Required columns:</strong> customerName, companyName, customerPhone, dateTime, vehicleType, pickupLocation, dropLocation</p>
                      <p><strong>Optional columns:</strong> customerEmail, specialRequirements, estimatedAmount, priority</p>
                    </div>
                    
                    {importMutation.isPending && (
                      <div className="text-center">
                        <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                        <p className="text-sm text-gray-600 mt-2">Processing import...</p>
                      </div>
                    )}
                  </div>
                </DialogContent>
              </Dialog>
              
              {/* Export Button */}
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => exportMutation.mutate()}
                disabled={exportMutation.isPending}
              >
                <Download className="w-4 h-4 mr-2" />
                {selectedBookings.length > 0 ? `Export (${selectedBookings.length})` : 'Export All'}
              </Button>
              
              {/* Download Template Button */}
              <Button 
                variant="outline" 
                size="sm"
                onClick={handleDownloadTemplate}
              >
                <FileSpreadsheet className="w-4 h-4 mr-2" />
                Download Template
              </Button>
              
              {/* Clear Selection */}
              {selectedBookings.length > 0 && (
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={() => setSelectedBookings([])}
                >
                  Clear Selection
                </Button>
              )}
            </div>
          </div>
          
          {/* Search Results Info */}
          {searchQuery.trim() && (
            <div className="mt-3 text-sm text-gray-600">
              Found {filteredBookings.length} booking(s) matching "{searchQuery}"
              {filteredBookings.length !== allBookings.length && (
                <Button 
                  variant="link" 
                  size="sm" 
                  onClick={() => setSearchQuery('')}
                  className="p-0 h-auto ml-2 text-blue-600"
                >
                  Clear search
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
            TatGO Workflow Dashboard
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Manage the complete booking lifecycle from request to billing
          </p>
        </div>
        <Button onClick={onCreateBooking}>
          Create New Booking
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-8">
          <TabsTrigger value="all">All ({allBookings.length})</TabsTrigger>
          <TabsTrigger value="pending">Pending Action ({counts.pending + counts.confirmed + counts.vendor_assigned + counts.driver_assigned})</TabsTrigger>
          <TabsTrigger value="in_progress">Active Trip ({counts.in_progress})</TabsTrigger>
          <TabsTrigger value="completed">Completed ({counts.completed + counts.feedback_pending})</TabsTrigger>
          <TabsTrigger value="billing_pending">Ready to Bill ({counts.billing_pending})</TabsTrigger>
          <TabsTrigger value="closed">Billed & Closed ({counts.closed})</TabsTrigger>
          <TabsTrigger value="sla-monitoring" className="text-red-600">
            <AlertCircle className="w-4 h-4 mr-1" />
            SLA Monitor ({counts.sla_breached})
          </TabsTrigger>
          <TabsTrigger value="automation" className="text-blue-600">
            <Zap className="w-4 h-4 mr-1" />
            Automation
          </TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab} className="space-y-4">
          {/* SLA Monitoring Dashboard */}
          {activeTab === "sla-monitoring" && (
            <SLAMonitoringDashboard />
          )}
          
          {/* Workflow Automation */}
          {activeTab === "automation" && (
            <WorkflowAutomation />
          )}
          {/* Action Steps Guide */}
          {activeTab === "pending" && filteredBookings.length > 0 && (
            <Card className="bg-blue-50 border-blue-200">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <AlertCircle className="w-5 h-5 text-blue-600" />
                  <h3 className="font-semibold text-blue-900">Pending Actions Required</h3>
                </div>
                <div className="text-sm text-blue-800 space-y-1">
                  <p><strong>• Pending:</strong> Click 👤 Assign Vendor button to assign a service partner</p>
                  <p><strong>• Vendor Assigned:</strong> Click 🚗 Assign Driver button to assign vehicle and driver</p>
                  <p><strong>• Driver Assigned:</strong> Click 📍 Start Trip button when journey begins</p>
                </div>
              </CardContent>
            </Card>
          )}
          
          {activeTab === "in_progress" && filteredBookings.length > 0 && (
            <Card className="bg-orange-50 border-orange-200">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Car className="w-5 h-5 text-orange-600" />
                  <h3 className="font-semibold text-orange-900">Active Trips</h3>
                </div>
                <p className="text-sm text-orange-800">
                  <strong>Action:</strong> Click ✅ Complete Trip button when journey is finished to enter final details
                </p>
              </CardContent>
            </Card>
          )}
          
          {activeTab === "completed" && filteredBookings.length > 0 && (
            <Card className="bg-green-50 border-green-200">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle className="w-5 h-5 text-green-600" />
                  <h3 className="font-semibold text-green-900">Completed Trips</h3>
                </div>
                <p className="text-sm text-green-800">
                  <strong>Action:</strong> Click ⭐ Collect Feedback button to gather customer feedback before billing
                </p>
              </CardContent>
            </Card>
          )}
          
          {activeTab === "billing_pending" && filteredBookings.length > 0 && (
            <Card className="bg-teal-50 border-teal-200">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Receipt className="w-5 h-5 text-teal-600" />
                  <h3 className="font-semibold text-teal-900">Ready for Billing</h3>
                </div>
                <p className="text-sm text-teal-800">
                  <strong>Action:</strong> Click 🧾 Generate Bill button to create invoice and close booking
                </p>
              </CardContent>
            </Card>
          )}
          
          {filteredBookings.length === 0 ? (
            <Card>
              <CardContent className="flex items-center justify-center h-20">
                <div className="text-center">
                  <MessageSquare className="h-6 w-6 mx-auto mb-2 text-gray-400" />
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    No bookings found for this status
                  </p>
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="border rounded-lg overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50 dark:bg-gray-800">
                    <TableHead className="w-12">
                      <Checkbox
                        checked={selectedBookings.length === filteredBookings.length && filteredBookings.length > 0}
                        onCheckedChange={handleSelectAll}
                      />
                    </TableHead>
                    <TableHead className="font-semibold">Booking Details</TableHead>
                    <TableHead className="font-semibold">Customer</TableHead>
                    <TableHead className="font-semibold">Trip Schedule</TableHead>
                    <TableHead className="font-semibold">Booking Type</TableHead>
                    <TableHead className="font-semibold">Route</TableHead>
                    <TableHead className="font-semibold">Veh No & Driver</TableHead>
                    <TableHead className="font-semibold">Status & Priority</TableHead>
                    <TableHead className="font-semibold text-center">Actions & Messages</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredBookings.map((booking) => (
                    <BookingTableRow
                      key={booking.id}
                      booking={booking}
                      onUpdate={() => {
                        // Data will refresh automatically via query invalidation
                      }}
                      onDelete={handleDeleteBooking}
                      isSelected={selectedBookings.includes(booking.id)}
                      onSelect={handleSelectBooking}
                    />
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
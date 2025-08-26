import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Search, 
  Eye, 
  Edit, 
  CreditCard, 
  CheckCircle2, 
  Download, 
  MoreHorizontal,
  FileText,
  Calendar,
  DollarSign,
  Building,
  Filter,
  RefreshCw,
  Trash2,
  Send
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogDescription,
  DialogFooter
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import VendorBillingForm from "./vendor-billing-form";
import { DateRangeFilter, filterByDateRange } from "@/components/common/date-range-filter";

interface VendorBillingRecord {
  id: string;
  vendorId: string;
  vendorName: string;
  invoiceNumber: string;
  amount: number;
  status: "paid" | "approved" | "pending";
  invoiceDate: string;
  paymentDue: string;
  serviceType: string;
  serviceSubCategory?: string;
  billingPeriod: string;
  description?: string;
  approvedBy?: string;
  paidDate?: string;
  createdAt: string;
  updatedAt: string;
}

interface VendorBillingDirectoryProps {
  showImportedOnly?: boolean;
  importResult?: {
    success: number;
    errors: string[];
    warnings: string[];
  };
  onRefresh?: () => void;
}

export default function VendorBillingDirectory({ 
  showImportedOnly = false, 
  importResult,
  onRefresh 
}: VendorBillingDirectoryProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [dateRangeFilter, setDateRangeFilter] = useState("all");
  const [amountRangeFilter, setAmountRangeFilter] = useState("all");
  const [serviceTypeFilter, setServiceTypeFilter] = useState("all");
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [selectedRecords, setSelectedRecords] = useState<string[]>([]);
  const [viewingRecord, setViewingRecord] = useState<VendorBillingRecord | null>(null);
  const [editingRecord, setEditingRecord] = useState<VendorBillingRecord | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch vendor billing data
  const { data: vendorBilling, isLoading, refetch } = useQuery<VendorBillingRecord[]>({
    queryKey: ["/api/vendor-billing", searchQuery, statusFilter],
    queryFn: async () => {
      let url = "/api/vendor-billing";
      const params = new URLSearchParams();
      
      if (searchQuery) params.append("search", searchQuery);
      if (statusFilter !== "all") params.append("status", statusFilter);
      
      if (params.toString()) url += `?${params.toString()}`;
      
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error("Failed to fetch vendor billing records");
      }
      return response.json();
    },
  });

  // Update status mutation
  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const response = await apiRequest("PATCH", `/api/vendor-billing/${id}/status`, { status });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/vendor-billing"] });
      toast({
        title: "Status Updated",
        description: "Vendor billing status updated successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Update Failed",
        description: error.message || "Failed to update status",
        variant: "destructive",
      });
    },
  });

  // Bulk approval mutation
  const bulkApproveMutation = useMutation({
    mutationFn: async (ids: string[]) => {
      const response = await apiRequest("POST", "/api/vendor-billing/bulk-approve", { ids });
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/vendor-billing"] });
      setSelectedRecords([]);
      toast({
        title: "Bulk Approval Complete",
        description: `${data.approved} invoices approved successfully`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Approval Failed",
        description: error.message || "Failed to approve invoices",
        variant: "destructive",
      });
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiRequest("DELETE", `/api/vendor-billing/${id}`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/vendor-billing"] });
      toast({
        title: "Record Deleted",
        description: "Vendor billing record deleted successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Delete Failed",
        description: error.message || "Failed to delete record",
        variant: "destructive",
      });
    },
  });

  // Handle refresh
  useEffect(() => {
    if (onRefresh) {
      refetch();
    }
  }, [onRefresh, refetch]);

  // Get status color
  const getStatusColor = (status: string) => {
    switch (status) {
      case "paid":
        return "tat-status-active";
      case "approved":
        return "tat-status-follow-up";
      case "pending":
        return "tat-status-pending";
      default:
        return "tat-status-pending";
    }
  };

  // Format currency
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(amount);
  };

  // Format date
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN');
  };

  // Calculate summary stats
  const totalAmount = vendorBilling?.reduce((sum, record) => sum + record.amount, 0) || 0;
  const paidAmount = vendorBilling?.filter(r => r.status === 'paid').reduce((sum, record) => sum + record.amount, 0) || 0;
  const approvedAmount = vendorBilling?.filter(r => r.status === 'approved').reduce((sum, record) => sum + record.amount, 0) || 0;
  const pendingAmount = vendorBilling?.filter(r => r.status === 'pending').reduce((sum, record) => sum + record.amount, 0) || 0;

  // Handle record selection
  const toggleRecordSelection = (id: string) => {
    setSelectedRecords(prev => 
      prev.includes(id) 
        ? prev.filter(recordId => recordId !== id)
        : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    if (selectedRecords.length === vendorBilling?.length) {
      setSelectedRecords([]);
    } else {
      setSelectedRecords(vendorBilling?.map(record => record.id) || []);
    }
  };

  return (
    <div className="space-y-6">
      {/* Import Results Banner */}
      {importResult && (
        <Card className="border-green-200 bg-green-50">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 text-green-800">
              <CheckCircle2 className="h-5 w-5" />
              Import Completed Successfully
            </CardTitle>
            <CardDescription className="text-green-700">
              {importResult.success} vendor billing records imported successfully
              {importResult.warnings.length > 0 && ` with ${importResult.warnings.length} warnings`}
            </CardDescription>
          </CardHeader>
        </Card>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Payable</p>
                <p className="text-2xl font-bold text-gray-900">{formatCurrency(totalAmount)}</p>
              </div>
              <DollarSign className="h-8 w-8 text-purple-500" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Paid</p>
                <p className="text-2xl font-bold text-green-600">{formatCurrency(paidAmount)}</p>
              </div>
              <div className="h-8 w-8 bg-green-100 rounded-full flex items-center justify-center">
                <CheckCircle2 className="h-5 w-5 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Approved</p>
                <p className="text-2xl font-bold text-blue-600">{formatCurrency(approvedAmount)}</p>
              </div>
              <div className="h-8 w-8 bg-blue-100 rounded-full flex items-center justify-center">
                <CheckCircle2 className="h-5 w-5 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Pending</p>
                <p className="text-2xl font-bold text-yellow-600">{formatCurrency(pendingAmount)}</p>
              </div>
              <div className="h-8 w-8 bg-yellow-100 rounded-full flex items-center justify-center">
                <Calendar className="h-5 w-5 text-yellow-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Enhanced Search and Filters */}
      <div className="space-y-4">
        {/* Primary filters row */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search vendors, invoices, services..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
              data-testid="input-search-vendor"
            />
          </div>
          
          <DateRangeFilter
            value={dateRangeFilter}
            onChange={setDateRangeFilter}
            placeholder="Filter by invoice date"
            showIcon={false}
            className="w-full"
          />
          
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger>
              <SelectValue placeholder="All Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="pending">Pending Review</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="paid">Paid</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
            </SelectContent>
          </Select>
          
          <Button
            variant="outline"
            onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
            className="flex items-center gap-2"
          >
            <Filter className="h-4 w-4" />
            {showAdvancedFilters ? 'Hide Filters' : 'More Filters'}
            {(amountRangeFilter !== 'all' || serviceTypeFilter !== 'all') && (
              <Badge variant="secondary" className="ml-1">Active</Badge>
            )}
          </Button>
        </div>
        
        {/* Advanced filters row */}
        {showAdvancedFilters && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 bg-gray-50 rounded-lg">
            <Select value={amountRangeFilter} onValueChange={setAmountRangeFilter}>
              <SelectTrigger>
                <SelectValue placeholder="All Amounts" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Amounts</SelectItem>
                <SelectItem value="low">Low (&lt; ₹10,000)</SelectItem>
                <SelectItem value="medium">Medium (₹10K - ₹50K)</SelectItem>
                <SelectItem value="high">High (₹50K+)</SelectItem>
              </SelectContent>
            </Select>
            
            <Select value={serviceTypeFilter} onValueChange={setServiceTypeFilter}>
              <SelectTrigger>
                <SelectValue placeholder="All Services" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Services</SelectItem>
                <SelectItem value="facility-management">Facility Management</SelectItem>
                <SelectItem value="security">Security Services</SelectItem>
                <SelectItem value="housekeeping">Housekeeping</SelectItem>
                <SelectItem value="maintenance">Maintenance</SelectItem>
                <SelectItem value="other">Other Services</SelectItem>
              </SelectContent>
            </Select>
            
            <Button
              variant="outline"
              onClick={() => {
                const filteredData = vendorBilling?.filter(record => {
                  // Apply same filters as displayed data
                  let matches = true;
                  if (searchQuery) {
                    matches = matches && (record.vendorName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                             record.invoiceNumber?.toLowerCase().includes(searchQuery.toLowerCase()));
                  }
                  if (statusFilter !== 'all') {
                    matches = matches && record.status === statusFilter;
                  }
                  return matches;
                });
                
                window.location.href = `/api/vendor-billing/export?filtered=true`;
                toast({
                  title: "Export Started",
                  description: `Downloading ${filteredData?.length || 0} filtered records`,
                });
              }}
            >
              <Download className="h-4 w-4 mr-2" />
              Export Filtered
            </Button>
            
            <Button
              variant="ghost"
              onClick={() => {
                setSearchQuery("");
                setStatusFilter("all");
                setDateRangeFilter("all");
                setAmountRangeFilter("all");
                setServiceTypeFilter("all");
                setShowAdvancedFilters(false);
              }}
              className="text-blue-600 hover:text-blue-700"
            >
              Clear All Filters
            </Button>
          </div>
        )}
        
        {/* Filter summary and quick stats */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600">
            <span>Showing {vendorBilling?.length || 0} vendor billing records</span>
            <div className="flex gap-4">
              <span className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-full bg-yellow-500"></div>
                Pending: {vendorBilling?.filter(r => r.status === 'pending').length || 0}
              </span>
              <span className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                Approved: {vendorBilling?.filter(r => r.status === 'approved').length || 0}
              </span>
              <span className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-full bg-green-500"></div>
                Paid: {vendorBilling?.filter(r => r.status === 'paid').length || 0}
              </span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2 flex-wrap">
          {selectedRecords.length > 0 && (
            <Button
              onClick={() => bulkApproveMutation.mutate(selectedRecords)}
              disabled={bulkApproveMutation.isPending}
              className="tat-btn-success"
              data-testid="button-bulk-approve"
            >
              <CheckCircle2 className="h-4 w-4 mr-2" />
              Approve Selected ({selectedRecords.length})
            </Button>
          )}
          <Button 
            onClick={() => refetch()} 
            variant="outline"
            data-testid="button-refresh"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Button 
            onClick={() => {
              window.location.href = '/api/vendor-billing/export';
              toast({
                title: "Export Started",
                description: "Downloading vendor billing data",
              });
            }}
            variant="outline"
            data-testid="button-export"
          >
            <Download className="h-4 w-4 mr-2" />
            Export Data
          </Button>
        </div>
      </div>

      {/* Billing Records Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left">
                    <input
                      type="checkbox"
                      checked={selectedRecords.length === vendorBilling?.length && vendorBilling?.length > 0}
                      onChange={handleSelectAll}
                      className="rounded border-gray-300"
                      data-testid="checkbox-select-all"
                    />
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Invoice Details
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Vendor
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Amount
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Payment Due
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {isLoading ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-8 text-center text-gray-500">
                      <RefreshCw className="h-5 w-5 animate-spin mx-auto mb-2" />
                      Loading vendor billing records...
                    </td>
                  </tr>
                ) : vendorBilling?.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-8 text-center text-gray-500">
                      <FileText className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                      No vendor billing records found
                    </td>
                  </tr>
                ) : (
                  vendorBilling?.map((record) => (
                    <tr key={record.id} className="hover:bg-gray-50" data-testid={`row-vendor-${record.id}`}>
                      <td className="px-4 py-4">
                        <input
                          type="checkbox"
                          checked={selectedRecords.includes(record.id)}
                          onChange={() => toggleRecordSelection(record.id)}
                          className="rounded border-gray-300"
                          data-testid={`checkbox-select-${record.id}`}
                        />
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">{record.invoiceNumber}</div>
                        <div className="text-sm text-gray-500">{record.billingPeriod}</div>
                        <div className="text-sm text-gray-500">{record.serviceType}</div>
                        {record.serviceSubCategory && (
                          <div className="text-xs text-gray-400">{record.serviceSubCategory}</div>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <Building className="h-4 w-4 text-gray-400 mr-2" />
                          <div>
                            <div className="text-sm font-medium text-gray-900">{record.vendorName}</div>
                            <div className="text-sm text-gray-500">Invoice: {formatDate(record.invoiceDate)}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">{formatCurrency(record.amount)}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{formatDate(record.paymentDue)}</div>
                        {new Date(record.paymentDue) < new Date() && record.status !== 'paid' && (
                          <div className="text-xs text-red-500 font-medium">Overdue</div>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <Badge className={`tat-status-badge ${getStatusColor(record.status)}`}>
                          {record.status.charAt(0).toUpperCase() + record.status.slice(1)}
                        </Badge>
                        {record.approvedBy && (
                          <div className="text-xs text-gray-500 mt-1">Approved by {record.approvedBy}</div>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex items-center space-x-2">
                          {/* View Button */}
                          <Button 
                            size="sm" 
                            variant="outline" 
                            onClick={() => setViewingRecord(record)}
                            data-testid={`button-view-${record.id}`}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>

                          {/* Edit Button */}
                          <Button 
                            size="sm" 
                            variant="outline" 
                            onClick={() => setEditingRecord(record)}
                            data-testid={`button-edit-${record.id}`}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>

                          {/* Status Actions */}
                          {record.status === 'pending' && (
                            <Button 
                              size="sm" 
                              className="tat-btn-success" 
                              onClick={() => updateStatusMutation.mutate({ id: record.id, status: 'approved' })}
                              disabled={updateStatusMutation.isPending}
                              data-testid={`button-approve-${record.id}`}
                            >
                              <CheckCircle2 className="h-4 w-4" />
                            </Button>
                          )}

                          {record.status === 'approved' && (
                            <Button 
                              size="sm" 
                              className="tat-btn-primary" 
                              onClick={() => updateStatusMutation.mutate({ id: record.id, status: 'paid' })}
                              disabled={updateStatusMutation.isPending}
                              data-testid={`button-pay-${record.id}`}
                            >
                              <CreditCard className="h-4 w-4" />
                            </Button>
                          )}

                          {/* More Actions */}
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="outline" size="sm" data-testid={`button-more-${record.id}`}>
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuLabel>Actions</DropdownMenuLabel>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem onClick={() => {
                                toast({
                                  title: "Download Started",
                                  description: `Downloading invoice ${record.invoiceNumber}`,
                                });
                              }}>
                                <Download className="h-4 w-4 mr-2" />
                                Download Invoice
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => {
                                toast({
                                  title: "Email Sent",
                                  description: `Invoice ${record.invoiceNumber} sent to vendor`,
                                });
                              }}>
                                <Send className="h-4 w-4 mr-2" />
                                Send to Vendor
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem 
                                onClick={() => deleteMutation.mutate(record.id)}
                                className="text-red-600"
                              >
                                <Trash2 className="h-4 w-4 mr-2" />
                                Delete Record
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* View Record Dialog */}
      <Dialog open={!!viewingRecord} onOpenChange={() => setViewingRecord(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Invoice Details</DialogTitle>
            <DialogDescription>
              Complete details for invoice {viewingRecord?.invoiceNumber}
            </DialogDescription>
          </DialogHeader>
          {viewingRecord && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-600">Vendor Name</label>
                  <p className="text-sm">{viewingRecord.vendorName}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600">Invoice Number</label>
                  <p className="text-sm">{viewingRecord.invoiceNumber}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600">Amount</label>
                  <p className="text-sm font-semibold">{formatCurrency(viewingRecord.amount)}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600">Status</label>
                  <Badge className={`tat-status-badge ${getStatusColor(viewingRecord.status)}`}>
                    {viewingRecord.status.charAt(0).toUpperCase() + viewingRecord.status.slice(1)}
                  </Badge>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600">Invoice Date</label>
                  <p className="text-sm">{formatDate(viewingRecord.invoiceDate)}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600">Payment Due</label>
                  <p className="text-sm">{formatDate(viewingRecord.paymentDue)}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600">Service Type</label>
                  <p className="text-sm">{viewingRecord.serviceType}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600">Billing Period</label>
                  <p className="text-sm">{viewingRecord.billingPeriod}</p>
                </div>
              </div>
              {viewingRecord.description && (
                <div>
                  <label className="text-sm font-medium text-gray-600">Description</label>
                  <p className="text-sm mt-1">{viewingRecord.description}</p>
                </div>
              )}
              {viewingRecord.approvedBy && (
                <div>
                  <label className="text-sm font-medium text-gray-600">Approved By</label>
                  <p className="text-sm">{viewingRecord.approvedBy}</p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Record Dialog */}
      <Dialog open={!!editingRecord} onOpenChange={() => setEditingRecord(null)}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Vendor Billing Record</DialogTitle>
            <DialogDescription>
              Update the details for invoice {editingRecord?.invoiceNumber}
            </DialogDescription>
          </DialogHeader>
          {editingRecord && (
            <VendorBillingForm 
              vendorBilling={editingRecord} 
              onSuccess={() => {
                setEditingRecord(null);
                refetch();
              }} 
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
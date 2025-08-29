import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Search, FileText, Download, Eye, Upload, Filter, TrendingUp, AlertCircle, Trash2 } from "lucide-react";
import { useIsAdmin } from "@/lib/admin-utils";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import InvoiceTemplate from "@/components/billing/invoice-template";
import GSTInvoiceTemplate from "@/components/billing/gst-invoice-template";
import BillingImport from "@/components/billing/billing-import";
import { DateRangeFilter, filterByDateRange } from "@/components/common/date-range-filter";

interface BillingRecord {
  id: number;
  clientName: string;
  invoiceNumber: string;
  amount: number;
  status: "paid" | "pending" | "overdue";
  dueDate: string;
  serviceType: string;
  billingPeriod: string;
}

export default function ClientBilling() {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateRangeFilter, setDateRangeFilter] = useState("all");
  const [amountFilter, setAmountFilter] = useState("all");
  const [serviceFilter, setServiceFilter] = useState("all");
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<any>(null);
  const { toast } = useToast();
  const isAdmin = useIsAdmin();
  const queryClient = useQueryClient();

  // Mock data - in real app this would come from API
  // Sample invoice template data
  const sampleInvoice = {
    invoiceNumber: 'INV-2024-001',
    clientName: 'Tech Solutions Pvt Ltd',
    clientAddress: '456 Business District, Whitefield, Bangalore - 560066',
    clientGST: '29ABCDE1234F1Z5',
    clientPAN: 'ABCDE1234F',
    issueDate: '2024-01-15',
    dueDate: '2024-02-15',
    items: [
      {
        description: 'Facility Management Services - January 2024',
        quantity: 1,
        rate: 100000,
        amount: 100000
      },
      {
        description: 'Technical Support Services',
        quantity: 25,
        rate: 800,
        amount: 20000
      }
    ],
    subtotal: 120000,
    taxRate: 18,
    taxAmount: 21600,
    total: 141600,
    status: 'paid' as const
  };

  const mockBillingData: BillingRecord[] = [
    {
      id: 1,
      clientName: "ABC Corporation",
      invoiceNumber: "INV-2025-001",
      amount: 50000,
      status: "paid",
      dueDate: "2025-01-15",
      serviceType: "Facility Management",
      billingPeriod: "January 2025"
    },
    {
      id: 2,
      clientName: "XYZ Industries",
      invoiceNumber: "INV-2025-002",
      amount: 75000,
      status: "pending",
      dueDate: "2025-01-30",
      serviceType: "Security Services",
      billingPeriod: "January 2025"
    },
    {
      id: 3,
      clientName: "Tech Solutions Ltd",
      invoiceNumber: "INV-2025-003",
      amount: 32000,
      status: "overdue",
      dueDate: "2025-01-10",
      serviceType: "Housekeeping",
      billingPeriod: "December 2024"
    }
  ];

  const { data: allBillingRecords, isLoading } = useQuery<BillingRecord[]>({
    queryKey: ["/api/client-billing"],
    queryFn: async () => {
      const response = await fetch("/api/client-billing");
      if (!response.ok) {
        console.error("Failed to fetch client billing records");
        return mockBillingData;
      }
      const data = await response.json();
      // Convert string amounts to numbers to prevent NaN in calculations
      return data.map((record: any) => ({
        ...record,
        amount: parseFloat(record.amount) || 0,
        subtotal: parseFloat(record.subtotal) || 0,
        taxAmount: parseFloat(record.taxAmount) || 0,
      }));
    },
  });

  // Enhanced filtering with memoization
  const filteredBillingRecords = useMemo(() => {
    if (!allBillingRecords) return [];
    
    let filtered = allBillingRecords;
    
    // Text search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(record => 
        record.clientName?.toLowerCase().includes(query) ||
        record.invoiceNumber?.toLowerCase().includes(query) ||
        record.serviceType?.toLowerCase().includes(query) ||
        record.billingPeriod?.toLowerCase().includes(query)
      );
    }
    
    // Status filter
    if (statusFilter !== "all") {
      filtered = filtered.filter(record => record.status === statusFilter);
    }
    
    // Amount filter
    if (amountFilter !== "all") {
      if (amountFilter === "low") {
        filtered = filtered.filter(record => record.amount < 25000);
      } else if (amountFilter === "medium") {
        filtered = filtered.filter(record => record.amount >= 25000 && record.amount < 75000);
      } else if (amountFilter === "high") {
        filtered = filtered.filter(record => record.amount >= 75000);
      }
    }
    
    // Service type filter
    if (serviceFilter !== "all") {
      filtered = filtered.filter(record => record.serviceType === serviceFilter);
    }
    
    // Date range filter using dueDate as primary date field
    filtered = filterByDateRange(filtered.map(record => ({
      ...record,
      createdAt: record.dueDate // Map dueDate to createdAt for filter function
    })), dateRangeFilter, 'createdAt').map(record => {
      const { createdAt, ...rest } = record;
      return rest as BillingRecord;
    });
    
    return filtered;
  }, [allBillingRecords, searchQuery, statusFilter, dateRangeFilter, amountFilter, serviceFilter]);
  
  // Get unique values for filter options
  const uniqueServiceTypes = useMemo(() => {
    const types = new Set(allBillingRecords?.map(r => r.serviceType).filter(Boolean) || []);
    return Array.from(types).sort();
  }, [allBillingRecords]);
  
  // Calculate filter summary stats
  const filterStats = useMemo(() => {
    if (!allBillingRecords) return { total: 0, filtered: 0, dueSoon: 0, highValue: 0 };
    
    const now = new Date();
    const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const dueSoon = allBillingRecords.filter(r => {
      const dueDate = new Date(r.dueDate);
      return dueDate <= nextWeek && r.status !== 'paid';
    }).length;
    const highValue = allBillingRecords.filter(r => r.amount >= 75000).length;
    
    return {
      total: allBillingRecords.length,
      filtered: filteredBillingRecords.length,
      dueSoon,
      highValue
    };
  }, [allBillingRecords, filteredBillingRecords]);
  
  const billingRecords = filteredBillingRecords;

  const getStatusColor = (status: string) => {
    switch (status) {
      case "paid":
        return "tat-status-active";
      case "pending":
        return "tat-status-pending";
      case "overdue":
        return "tat-status-rejected";
      default:
        return "tat-status-pending";
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN');
  };

  const totalAmount = billingRecords?.reduce((sum, record) => sum + record.amount, 0) || 0;
  const paidAmount = billingRecords?.filter(r => r.status === 'paid').reduce((sum, record) => sum + record.amount, 0) || 0;
  const pendingAmount = billingRecords?.filter(r => r.status === 'pending').reduce((sum, record) => sum + record.amount, 0) || 0;
  const overdueAmount = billingRecords?.filter(r => r.status === 'overdue').reduce((sum, record) => sum + record.amount, 0) || 0;

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="tat-card p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Billing</p>
              <p className="text-2xl font-bold text-gray-900">{formatCurrency(totalAmount)}</p>
            </div>
            <FileText className="h-8 w-8 text-blue-500" />
          </div>
        </div>
        <div className="tat-card p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Paid</p>
              <p className="text-2xl font-bold text-green-600">{formatCurrency(paidAmount)}</p>
            </div>
            <div className="h-8 w-8 bg-green-100 rounded-full flex items-center justify-center">
              <span className="text-green-600 text-xs font-bold">✓</span>
            </div>
          </div>
        </div>
        <div className="tat-card p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Pending</p>
              <p className="text-2xl font-bold text-yellow-600">{formatCurrency(pendingAmount)}</p>
            </div>
            <div className="h-8 w-8 bg-yellow-100 rounded-full flex items-center justify-center">
              <span className="text-yellow-600 text-xs font-bold">⏳</span>
            </div>
          </div>
        </div>
        <div className="tat-card p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Overdue</p>
              <p className="text-2xl font-bold text-red-600">{formatCurrency(overdueAmount)}</p>
            </div>
            <div className="h-8 w-8 bg-red-100 rounded-full flex items-center justify-center">
              <span className="text-red-600 text-xs font-bold">!</span>
            </div>
          </div>
        </div>
      </div>

      {/* Enhanced Search and Filters */}
      <div className="space-y-4">
        {/* Primary filters row */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search invoices, clients, services..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          
          <DateRangeFilter
            value={dateRangeFilter}
            onChange={setDateRangeFilter}
            placeholder="Filter by due date"
            showIcon={false}
            className="w-full"
          />
          
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger>
              <SelectValue placeholder="All Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="paid">Paid</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="overdue">Overdue</SelectItem>
            </SelectContent>
          </Select>
          
          <Button
            variant="outline"
            onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
            className="flex items-center gap-2"
            title="Show more filter options"
          >
            <Filter className="h-4 w-4" />
            {showAdvancedFilters ? 'Hide Filters' : 'More Filters'}
            {(amountFilter !== 'all' || serviceFilter !== 'all') && (
              <Badge variant="secondary" className="ml-1">Active</Badge>
            )}
          </Button>
        </div>
        
        {/* Advanced filters row */}
        {showAdvancedFilters && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 bg-gray-50 rounded-lg">
            <Select value={amountFilter} onValueChange={setAmountFilter}>
              <SelectTrigger>
                <SelectValue placeholder="All Amounts" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Amounts</SelectItem>
                <SelectItem value="low">Low (&lt; ₹25,000)</SelectItem>
                <SelectItem value="medium">Medium (₹25K - ₹75K)</SelectItem>
                <SelectItem value="high">High (₹75K+)</SelectItem>
              </SelectContent>
            </Select>
            
            <Select value={serviceFilter} onValueChange={setServiceFilter}>
              <SelectTrigger>
                <SelectValue placeholder="All Services" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Services</SelectItem>
                {uniqueServiceTypes.map(service => (
                  <SelectItem key={service} value={service}>{service}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            <Button 
              variant="outline" 
              onClick={async () => {
                try {
                  const token = localStorage.getItem('tat_access_token');
                  const response = await fetch('/api/client-billing/export', {
                    method: 'GET',
                    headers: {
                      'Authorization': `Bearer ${token}`
                    }
                  });
                  
                  if (!response.ok) {
                    throw new Error(`Export failed: ${response.status}`);
                  }
                  
                  const blob = await response.blob();
                  const url = window.URL.createObjectURL(blob);
                  const link = document.createElement('a');
                  link.href = url;
                  link.download = 'client-billing.xlsx';
                  document.body.appendChild(link);
                  link.click();
                  document.body.removeChild(link);
                  window.URL.revokeObjectURL(url);
                  
                  toast({
                    title: "Export Successful",
                    description: "Client billing data downloaded successfully",
                  });
                } catch (error) {
                  toast({
                    title: "Export Failed",
                    description: error instanceof Error ? error.message : "Failed to export data",
                    variant: "destructive",
                  });
                }
              }}
              title="Export filtered data to Excel"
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
                setAmountFilter("all");
                setServiceFilter("all");
                setShowAdvancedFilters(false);
              }}
              className="text-blue-600 hover:text-blue-700"
              title="Clear all active filters"
            >
              Clear All Filters
            </Button>
          </div>
        )}
        
        {/* Actions and filter summary */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600">
            <span>Showing {filterStats.filtered} of {filterStats.total} invoices</span>
            <div className="flex gap-4">
              <span className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-full bg-red-500"></div>
                Due Soon: {filterStats.dueSoon}
              </span>
              <span className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-full bg-green-500"></div>
                High Value: {filterStats.highValue}
              </span>
            </div>
          </div>
          
          <div className="flex gap-2">
            <Dialog>
              <DialogTrigger asChild>
                <Button
                  variant="outline"
                  className="flex items-center gap-2"
                  data-testid="button-import-client-billing"
                  title="Import billing data from Excel file"
                >
                  <Upload className="h-4 w-4" />
                  Import
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Import Client Billing Data</DialogTitle>
                </DialogHeader>
                <BillingImport type="client" />
              </DialogContent>
            </Dialog>
            <Button
              variant="outline"
              onClick={async () => {
                try {
                  const token = localStorage.getItem('tat_access_token');
                  const response = await fetch('/api/client-billing/export', {
                    method: 'GET',
                    headers: {
                      'Authorization': `Bearer ${token}`
                    }
                  });
                  
                  if (!response.ok) {
                    throw new Error(`Export failed: ${response.status}`);
                  }
                  
                  const blob = await response.blob();
                  const url = window.URL.createObjectURL(blob);
                  const link = document.createElement('a');
                  link.href = url;
                  link.download = 'client-billing-export.xlsx';
                  document.body.appendChild(link);
                  link.click();
                  document.body.removeChild(link);
                  window.URL.revokeObjectURL(url);
                  
                  toast({
                    title: "Export Successful",
                    description: "Client billing data downloaded successfully",
                  });
                } catch (error) {
                  toast({
                    title: "Export Failed",
                    description: error instanceof Error ? error.message : "Failed to export data",
                    variant: "destructive",
                  });
                }
              }}
              className="flex items-center gap-2"
              data-testid="button-export-client-billing"
              title="Export all billing data to Excel"
            >
              <Download className="h-4 w-4" />
              Export
            </Button>
            <Dialog>
              <DialogTrigger asChild>
                <Button className="tat-btn-success">
                  <FileText className="h-4 w-4 mr-2" />
                  Generate Invoice
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-7xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Invoice Templates</DialogTitle>
                </DialogHeader>
                <Tabs defaultValue="gst-invoice" className="w-full">
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="gst-invoice">GST Invoice Template</TabsTrigger>
                    <TabsTrigger value="simple-invoice">Simple Invoice</TabsTrigger>
                  </TabsList>
                  <TabsContent value="gst-invoice" className="mt-6">
                    <GSTInvoiceTemplate isEditable={true} />
                  </TabsContent>
                  <TabsContent value="simple-invoice" className="mt-6">
                    <InvoiceTemplate invoice={sampleInvoice} />
                  </TabsContent>
                </Tabs>
              </DialogContent>
            </Dialog>
            <Button 
              variant="outline" 
              onClick={async () => {
                try {
                  const token = localStorage.getItem('tat_access_token');
                  const response = await fetch('/api/client-billing/template', {
                    method: 'GET',
                    headers: {
                      'Authorization': `Bearer ${token}`
                    }
                  });
                  
                  if (!response.ok) {
                    throw new Error(`Template download failed: ${response.status}`);
                  }
                  
                  const blob = await response.blob();
                  const url = window.URL.createObjectURL(blob);
                  const link = document.createElement('a');
                  link.href = url;
                  link.download = 'client-billing-template.xlsx';
                  document.body.appendChild(link);
                  link.click();
                  document.body.removeChild(link);
                  window.URL.revokeObjectURL(url);
                  
                  toast({
                    title: "Template Downloaded",
                    description: "Excel template has been downloaded successfully.",
                  });
                } catch (error) {
                  toast({
                    title: "Download Failed",
                    description: error instanceof Error ? error.message : "Failed to download template",
                    variant: "destructive",
                  });
                }
              }}
            >
              <Download className="h-4 w-4 mr-2" />
              Template
            </Button>
          </div>
        </div>
      </div>

      {/* Billing Table */}
      <div className="tat-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">
                  Invoice Details
                </th>
                <th className="px-6 py-3 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">
                  Client
                </th>
                <th className="px-6 py-3 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">
                  Amount
                </th>
                <th className="px-6 py-3 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">
                  Due Date
                </th>
                <th className="px-6 py-3 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-4 text-center text-gray-500">
                    Loading billing records...
                  </td>
                </tr>
              ) : billingRecords?.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-4 text-center text-gray-500">
                    No billing records found
                  </td>
                </tr>
              ) : (
                billingRecords?.map((record) => (
                  <tr key={record.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">{record.invoiceNumber}</div>
                      <div className="text-sm text-gray-500">{record.billingPeriod}</div>
                      <div className="text-sm text-gray-500">{record.serviceType}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">{record.clientName}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">{formatCurrency(record.amount)}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {formatDate(record.dueDate)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <Badge className={`tat-status-badge ${getStatusColor(record.status)}`}>
                        {record.status.charAt(0).toUpperCase() + record.status.slice(1)}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button size="sm" variant="outline" title="View">
                            <Eye className="h-4 w-4" />
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
                          <DialogHeader>
                            <DialogTitle>Invoice {record.invoiceNumber}</DialogTitle>
                          </DialogHeader>
                          <InvoiceTemplate invoice={{
                            ...sampleInvoice,
                            invoiceNumber: record.invoiceNumber,
                            clientName: record.clientName,
                            total: Number(record.amount) || 0,
                            subtotal: Number(record.amount) || 0,
                            status: record.status
                          }} />
                        </DialogContent>
                      </Dialog>
                      <Button 
                        size="sm" 
                        className="tat-btn-success" 
                        title="Download"
                        onClick={async () => {
                          try {
                            const invoiceData = {
                              ...sampleInvoice,
                              invoiceNumber: record.invoiceNumber,
                              clientName: record.clientName,
                              total: Number(record.amount) || 0,
                              subtotal: Number(record.amount) || 0,
                              status: record.status
                            };
                            
                            // Generate PDF download
                            const element = document.createElement('div');
                            element.innerHTML = `
                              <html>
                                <head><title>Invoice ${record.invoiceNumber}</title></head>
                                <body style="font-family: Arial, sans-serif; padding: 20px;">
                                  <h1>TAT INTEGRATED FACILITY MANAGEMENT</h1>
                                  <h2>Invoice: ${record.invoiceNumber}</h2>
                                  <p><strong>Client:</strong> ${record.clientName}</p>
                                  <p><strong>Amount:</strong> ₹${Number(record.amount).toFixed(2)}</p>
                                  <p><strong>Service Type:</strong> ${record.serviceType}</p>
                                  <p><strong>Due Date:</strong> ${record.dueDate}</p>
                                  <p><strong>Status:</strong> ${record.status}</p>
                                </body>
                              </html>
                            `;
                            
                            const blob = new Blob([element.innerHTML], { type: 'text/html' });
                            const url = window.URL.createObjectURL(blob);
                            const link = document.createElement('a');
                            link.href = url;
                            link.download = `invoice-${record.invoiceNumber}.html`;
                            document.body.appendChild(link);
                            link.click();
                            document.body.removeChild(link);
                            window.URL.revokeObjectURL(url);
                            
                            toast({
                              title: "Download Successful",
                              description: `Invoice ${record.invoiceNumber} downloaded`,
                            });
                          } catch (error) {
                            toast({
                              title: "Download Failed",
                              description: "Failed to download invoice",
                              variant: "destructive",
                            });
                          }
                        }}
                      >
                        <Download className="h-4 w-4" />
                      </Button>
                      {isAdmin && (
                        <Button 
                          size="sm" 
                          variant="outline"
                          title="Delete"
                          onClick={async () => {
                            if (confirm(`Are you sure you want to delete invoice ${record.invoiceNumber}?`)) {
                              try {
                                await apiRequest(`/api/client-billing/${record.id}`, 'DELETE');
                                queryClient.invalidateQueries({ queryKey: ['/api/client-billing'] });
                                toast({
                                  title: "Invoice Deleted",
                                  description: `Invoice ${record.invoiceNumber} has been deleted`,
                                });
                              } catch (error) {
                                toast({
                                  title: "Delete Failed",
                                  description: "Failed to delete invoice",
                                  variant: "destructive",
                                });
                              }
                            }
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
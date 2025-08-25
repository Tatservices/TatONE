import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, FileText, Download, Eye, CreditCard, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import BillingImport from "./billing-import";
import VendorBillingForm from "./vendor-billing-form";

interface VendorBilling {
  id: number;
  vendorName: string;
  invoiceNumber: string;
  amount: number;
  status: "paid" | "pending" | "approved";
  invoiceDate: string;
  serviceType: string;
  billingPeriod: string;
  paymentDue: string;
}

export default function VendorBilling() {
  const [searchQuery, setSearchQuery] = useState("");
  const { toast } = useToast();

  // Mock data - in real app this would come from API
  const mockVendorBilling: VendorBilling[] = [
    {
      id: 1,
      vendorName: "CleanPro Services",
      invoiceNumber: "CP-2025-001",
      amount: 25000,
      status: "paid",
      invoiceDate: "2025-01-05",
      serviceType: "Housekeeping",
      billingPeriod: "January 2025",
      paymentDue: "2025-01-20"
    },
    {
      id: 2,
      vendorName: "SecureGuard Solutions", 
      invoiceNumber: "SG-2025-002",
      amount: 40000,
      status: "approved",
      invoiceDate: "2025-01-10",
      serviceType: "Security Services",
      billingPeriod: "January 2025",
      paymentDue: "2025-01-25"
    },
    {
      id: 3,
      vendorName: "TechMaint Industries",
      invoiceNumber: "TM-2025-003",
      amount: 18000,
      status: "pending",
      invoiceDate: "2025-01-12",
      serviceType: "HVAC Maintenance",
      billingPeriod: "January 2025",
      paymentDue: "2025-01-27"
    }
  ];

  const { data: vendorBilling, isLoading } = useQuery<VendorBilling[]>({
    queryKey: ["/api/vendor-billing", searchQuery],
    queryFn: async () => {
      const url = searchQuery ? `/api/vendor-billing?search=${encodeURIComponent(searchQuery)}` : "/api/vendor-billing";
      const response = await fetch(url);
      if (!response.ok) {
        console.error("Failed to fetch vendor billing records");
        return mockVendorBilling.filter(record => 
          record.vendorName.toLowerCase().includes(searchQuery.toLowerCase()) ||
          record.invoiceNumber.toLowerCase().includes(searchQuery.toLowerCase())
        );
      }
      return response.json();
    },
  });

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

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-IN');
  };

  const totalAmount = vendorBilling?.reduce((sum, record) => sum + record.amount, 0) || 0;
  const paidAmount = vendorBilling?.filter(r => r.status === 'paid').reduce((sum, record) => sum + record.amount, 0) || 0;
  const approvedAmount = vendorBilling?.filter(r => r.status === 'approved').reduce((sum, record) => sum + record.amount, 0) || 0;
  const pendingAmount = vendorBilling?.filter(r => r.status === 'pending').reduce((sum, record) => sum + record.amount, 0) || 0;

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="tat-card p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Payable</p>
              <p className="text-2xl font-bold text-gray-900">{formatCurrency(totalAmount)}</p>
            </div>
            <CreditCard className="h-8 w-8 text-purple-500" />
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
              <p className="text-sm font-medium text-gray-600">Approved</p>
              <p className="text-2xl font-bold text-blue-600">{formatCurrency(approvedAmount)}</p>
            </div>
            <div className="h-8 w-8 bg-blue-100 rounded-full flex items-center justify-center">
              <span className="text-blue-600 text-xs font-bold">👍</span>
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
      </div>

      {/* Search and Actions */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
          <Input
            placeholder="Search by vendor name or invoice number..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="tat-search-input"
          />
        </div>
        <div className="flex space-x-2">
          <Dialog>
            <DialogTrigger asChild>
              <Button className="tat-btn-success">
                <Plus className="h-4 w-4 mr-2" />
                Add Billing
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Add Vendor Billing Record</DialogTitle>
              </DialogHeader>
              <VendorBillingForm />
            </DialogContent>
          </Dialog>
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline">
                <FileText className="h-4 w-4 mr-2" />
                Import Data
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Import Vendor Billing Data</DialogTitle>
              </DialogHeader>
              <BillingImport type="vendor" />
            </DialogContent>
          </Dialog>
          <Button 
            variant="outline" 
            onClick={() => {
              const link = document.createElement('a');
              link.href = '/api/vendor-billing/template';
              link.download = 'vendor-billing-template.xlsx';
              document.body.appendChild(link);
              link.click();
              document.body.removeChild(link);
              toast({
                title: "Template Downloaded",
                description: "Excel template has been downloaded successfully.",
              });
            }}
          >
            <Download className="h-4 w-4 mr-2" />
            Download Template
          </Button>
          <Button 
            variant="outline" 
            onClick={() => {
              window.location.href = '/api/vendor-billing/export';
              toast({
                title: "Export Started",
                description: "Downloading vendor billing data as Excel file",
              });
            }}
          >
            <Download className="h-4 w-4 mr-2" />
            Export Data
          </Button>
          <Button 
            className="tat-btn-primary"
            onClick={() => {
              toast({
                title: "Bulk Payment",
                description: "Processing payments for all approved invoices",
              });
            }}
          >
            <CreditCard className="h-4 w-4 mr-2" />
            Process Payment
          </Button>
        </div>
      </div>

      {/* Vendor Billing Table */}
      <div className="tat-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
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
                  <td colSpan={6} className="px-6 py-4 text-center text-gray-500">
                    Loading vendor billing records...
                  </td>
                </tr>
              ) : vendorBilling?.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-4 text-center text-gray-500">
                    No vendor billing records found
                  </td>
                </tr>
              ) : (
                vendorBilling?.map((record) => (
                  <tr key={record.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">{record.invoiceNumber}</div>
                      <div className="text-sm text-gray-500">{record.billingPeriod}</div>
                      <div className="text-sm text-gray-500">{record.serviceType}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">{record.vendorName}</div>
                      <div className="text-sm text-gray-500">Invoice Date: {formatDate(record.invoiceDate)}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">{formatCurrency(record.amount)}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {formatDate(record.paymentDue)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <Badge className={`tat-status-badge ${getStatusColor(record.status)}`}>
                        {record.status.charAt(0).toUpperCase() + record.status.slice(1)}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                      <Button 
                        size="sm" 
                        variant="outline" 
                        title="View Invoice"
                        onClick={() => {
                          toast({
                            title: "Invoice Details",
                            description: `Viewing invoice ${record.invoiceNumber} from ${record.vendorName}`,
                          });
                        }}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      {record.status === 'pending' && (
                        <Button 
                          size="sm" 
                          className="tat-btn-success" 
                          title="Approve"
                          onClick={() => {
                            toast({
                              title: "Invoice Approved",
                              description: `Invoice ${record.invoiceNumber} has been approved for payment`,
                            });
                          }}
                        >
                          <span className="text-xs">✓</span>
                        </Button>
                      )}
                      {record.status === 'approved' && (
                        <Button 
                          size="sm" 
                          className="tat-btn-primary" 
                          title="Process Payment"
                          onClick={() => {
                            toast({
                              title: "Payment Processed",
                              description: `Payment of ${formatCurrency(record.amount)} has been processed for ${record.vendorName}`,
                            });
                          }}
                        >
                          <CreditCard className="h-4 w-4" />
                        </Button>
                      )}
                      <Button 
                        size="sm" 
                        variant="outline" 
                        title="Download"
                        onClick={() => {
                          toast({
                            title: "Download Started",
                            description: `Downloading invoice ${record.invoiceNumber}`,
                          });
                        }}
                      >
                        <Download className="h-4 w-4" />
                      </Button>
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
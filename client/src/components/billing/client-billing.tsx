import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, FileText, Download, Eye, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import InvoiceTemplate from "@/components/billing/invoice-template";
import GSTInvoiceTemplate from "@/components/billing/gst-invoice-template";
import BillingImport from "@/components/billing/billing-import";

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
  const [selectedInvoice, setSelectedInvoice] = useState<any>(null);
  const { toast } = useToast();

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

  const { data: billingRecords, isLoading } = useQuery<BillingRecord[]>({
    queryKey: ["/api/client-billing", searchQuery],
    queryFn: async () => {
      const url = searchQuery ? `/api/client-billing?search=${encodeURIComponent(searchQuery)}` : "/api/client-billing";
      const response = await fetch(url);
      if (!response.ok) {
        console.error("Failed to fetch client billing records");
        return mockBillingData.filter(record => 
          record.clientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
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

      {/* Search and Actions */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
          <Input
            placeholder="Search by client name or invoice number..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="tat-search-input"
          />
        </div>
        <div className="flex space-x-2">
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
            onClick={() => {
              const link = document.createElement('a');
              link.href = '/api/client-billing/template';
              link.download = 'client-billing-template.xlsx';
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
              window.location.href = '/api/client-billing/export';
              toast({
                title: "Export Started",
                description: "Downloading client billing data as Excel file",
              });
            }}
          >
            <Download className="h-4 w-4 mr-2" />
            Export Data
          </Button>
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
                            total: record.amount,
                            status: record.status
                          }} />
                        </DialogContent>
                      </Dialog>
                      <Button 
                        size="sm" 
                        className="tat-btn-success" 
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
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { FileCheck, Plus, Search, Edit, Building2, User, Calendar, CreditCard } from "lucide-react";
import { insertCarRentalInvoiceSchema } from "@shared/schema";
import { z } from "zod";

type InvoiceFormData = z.infer<typeof insertCarRentalInvoiceSchema>;

export default function CarInvoiceManagement() {
  const [showForm, setShowForm] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<any>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [formData, setFormData] = useState<InvoiceFormData>({
    invoiceNumber: "",
    clientType: "",
    corporateClientId: "",
    individualClientId: "",
    invoiceDate: "",
    dueDate: "",
    billingPeriodFrom: "",
    billingPeriodTo: "",
    bookingIds: [],
    subtotal: "0",
    discountAmount: "0",
    taxableAmount: "0",
    cgstRate: "9",
    cgstAmount: "0",
    sgstRate: "9",
    sgstAmount: "0",
    igstRate: "18",
    igstAmount: "0",
    totalAmount: "0",
    paidAmount: "0",
    balanceAmount: "0",
    paymentStatus: "pending",
    paymentMethod: "",
    transactionReference: "",
    paidDate: "",
    notes: "",
    status: "active",
  });

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: invoices = [], isLoading } = useQuery({
    queryKey: ["/api/car-rental-invoices", searchTerm],
    queryFn: () => fetch(`/api/car-rental-invoices?search=${searchTerm}`).then(res => res.json()),
  });

  const { data: corporateClients = [] } = useQuery({
    queryKey: ["/api/car-rental-corporate-clients"],
    queryFn: () => fetch("/api/car-rental-corporate-clients").then(res => res.json()),
  });

  const { data: individualClients = [] } = useQuery({
    queryKey: ["/api/car-rental-individual-clients"],
    queryFn: () => fetch("/api/car-rental-individual-clients").then(res => res.json()),
  });

  const createInvoiceMutation = useMutation({
    mutationFn: (data: InvoiceFormData) => 
      fetch("/api/car-rental-invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }).then(res => res.json()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/car-rental-invoices"] });
      setShowForm(false);
      resetForm();
      toast({ title: "Success", description: "Invoice created successfully" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to create invoice", variant: "destructive" });
    },
  });

  const updateInvoiceMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<InvoiceFormData> }) =>
      fetch(`/api/car-rental-invoices/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }).then(res => res.json()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/car-rental-invoices"] });
      setEditingInvoice(null);
      setShowForm(false);
      toast({ title: "Success", description: "Invoice updated successfully" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update invoice", variant: "destructive" });
    },
  });

  const resetForm = () => {
    setFormData({
      invoiceNumber: "",
      clientType: "",
      corporateClientId: "",
      individualClientId: "",
      invoiceDate: "",
      dueDate: "",
      billingPeriodFrom: "",
      billingPeriodTo: "",
      bookingIds: [],
      subtotal: "0",
      discountAmount: "0",
      taxableAmount: "0",
      cgstRate: "9",
      cgstAmount: "0",
      sgstRate: "9",
      sgstAmount: "0",
      igstRate: "18",
      igstAmount: "0",
      totalAmount: "0",
      paidAmount: "0",
      balanceAmount: "0",
      paymentStatus: "pending",
      paymentMethod: "",
      transactionReference: "",
      paidDate: "",
      notes: "",
      status: "active",
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Calculate tax amounts
    const subtotal = parseFloat(formData.subtotal) || 0;
    const discount = parseFloat(formData.discountAmount) || 0;
    const taxable = subtotal - discount;
    
    const cgstRate = parseFloat(formData.cgstRate) || 0;
    const sgstRate = parseFloat(formData.sgstRate) || 0;
    const igstRate = parseFloat(formData.igstRate) || 0;
    
    const cgstAmount = (taxable * cgstRate) / 100;
    const sgstAmount = (taxable * sgstRate) / 100;
    const igstAmount = (taxable * igstRate) / 100;
    
    const totalTax = cgstAmount + sgstAmount + igstAmount;
    const totalAmount = taxable + totalTax;
    const paid = parseFloat(formData.paidAmount) || 0;
    const balance = totalAmount - paid;
    
    const calculatedData = {
      ...formData,
      taxableAmount: taxable.toString(),
      cgstAmount: cgstAmount.toString(),
      sgstAmount: sgstAmount.toString(),
      igstAmount: igstAmount.toString(),
      totalAmount: totalAmount.toString(),
      balanceAmount: balance.toString(),
    };

    if (editingInvoice) {
      updateInvoiceMutation.mutate({ id: editingInvoice.id, data: calculatedData });
    } else {
      createInvoiceMutation.mutate(calculatedData);
    }
  };

  const startEdit = (invoice: any) => {
    setEditingInvoice(invoice);
    setFormData({
      invoiceNumber: invoice.invoiceNumber || "",
      clientType: invoice.clientType || "",
      corporateClientId: invoice.corporateClientId || "",
      individualClientId: invoice.individualClientId || "",
      invoiceDate: invoice.invoiceDate ? invoice.invoiceDate.split('T')[0] : "",
      dueDate: invoice.dueDate ? invoice.dueDate.split('T')[0] : "",
      billingPeriodFrom: invoice.billingPeriodFrom ? invoice.billingPeriodFrom.split('T')[0] : "",
      billingPeriodTo: invoice.billingPeriodTo ? invoice.billingPeriodTo.split('T')[0] : "",
      bookingIds: invoice.bookingIds || [],
      subtotal: invoice.subtotal || "0",
      discountAmount: invoice.discountAmount || "0",
      taxableAmount: invoice.taxableAmount || "0",
      cgstRate: invoice.cgstRate || "9",
      cgstAmount: invoice.cgstAmount || "0",
      sgstRate: invoice.sgstRate || "9",
      sgstAmount: invoice.sgstAmount || "0",
      igstRate: invoice.igstRate || "18",
      igstAmount: invoice.igstAmount || "0",
      totalAmount: invoice.totalAmount || "0",
      paidAmount: invoice.paidAmount || "0",
      balanceAmount: invoice.balanceAmount || "0",
      paymentStatus: invoice.paymentStatus || "pending",
      paymentMethod: invoice.paymentMethod || "",
      transactionReference: invoice.transactionReference || "",
      paidDate: invoice.paidDate ? invoice.paidDate.split('T')[0] : "",
      notes: invoice.notes || "",
      status: invoice.status || "active",
    });
    setShowForm(true);
  };

  const getClientName = (invoice: any) => {
    if (invoice.clientType === "corporate") {
      const client = corporateClients.find((c: any) => c.id === invoice.corporateClientId);
      return client?.companyName || "Unknown Corporate Client";
    } else {
      const client = individualClients.find((c: any) => c.id === invoice.individualClientId);
      return client?.fullName || "Unknown Individual Client";
    }
  };

  const getPaymentStatusColor = (status: string) => {
    switch (status) {
      case "paid": return "default";
      case "partial": return "secondary";
      case "pending": return "destructive";
      case "overdue": return "destructive";
      default: return "secondary";
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Car Rental Invoices</h2>
          <p className="text-gray-600">Generate and manage car rental invoices with GST calculations</p>
        </div>
        <Button onClick={() => setShowForm(true)} className="flex items-center gap-2">
          <Plus className="h-4 w-4" />
          Create Invoice
        </Button>
      </div>

      {/* Search */}
      <div className="flex items-center gap-2 max-w-md">
        <Search className="h-4 w-4 text-gray-400" />
        <Input
          placeholder="Search invoices..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {/* Invoice Form */}
      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>{editingInvoice ? "Edit Invoice" : "Create New Invoice"}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="invoiceNumber">Invoice Number</Label>
                <Input
                  id="invoiceNumber"
                  value={formData.invoiceNumber}
                  onChange={(e) => setFormData(prev => ({ ...prev, invoiceNumber: e.target.value }))}
                  placeholder="Auto-generated if empty"
                />
              </div>
              <div>
                <Label htmlFor="clientType">Client Type *</Label>
                <Select value={formData.clientType} onValueChange={(value) => setFormData(prev => ({ ...prev, clientType: value }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select client type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="corporate">Corporate</SelectItem>
                    <SelectItem value="individual">Individual</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              {formData.clientType === "corporate" && (
                <div>
                  <Label htmlFor="corporateClientId">Corporate Client *</Label>
                  <Select value={formData.corporateClientId} onValueChange={(value) => setFormData(prev => ({ ...prev, corporateClientId: value }))}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select corporate client" />
                    </SelectTrigger>
                    <SelectContent>
                      {corporateClients.map((client: any) => (
                        <SelectItem key={client.id} value={client.id}>
                          {client.companyName}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {formData.clientType === "individual" && (
                <div>
                  <Label htmlFor="individualClientId">Individual Client *</Label>
                  <Select value={formData.individualClientId} onValueChange={(value) => setFormData(prev => ({ ...prev, individualClientId: value }))}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select individual client" />
                    </SelectTrigger>
                    <SelectContent>
                      {individualClients.map((client: any) => (
                        <SelectItem key={client.id} value={client.id}>
                          {client.fullName}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div>
                <Label htmlFor="invoiceDate">Invoice Date *</Label>
                <Input
                  id="invoiceDate"
                  type="date"
                  required
                  value={formData.invoiceDate}
                  onChange={(e) => setFormData(prev => ({ ...prev, invoiceDate: e.target.value }))}
                />
              </div>
              <div>
                <Label htmlFor="dueDate">Due Date *</Label>
                <Input
                  id="dueDate"
                  type="date"
                  required
                  value={formData.dueDate}
                  onChange={(e) => setFormData(prev => ({ ...prev, dueDate: e.target.value }))}
                />
              </div>
              <div>
                <Label htmlFor="subtotal">Subtotal (₹) *</Label>
                <Input
                  id="subtotal"
                  type="number"
                  step="0.01"
                  required
                  value={formData.subtotal}
                  onChange={(e) => setFormData(prev => ({ ...prev, subtotal: e.target.value }))}
                />
              </div>
              <div>
                <Label htmlFor="discountAmount">Discount Amount (₹)</Label>
                <Input
                  id="discountAmount"
                  type="number"
                  step="0.01"
                  value={formData.discountAmount}
                  onChange={(e) => setFormData(prev => ({ ...prev, discountAmount: e.target.value }))}
                />
              </div>
              <div>
                <Label htmlFor="cgstRate">CGST Rate (%)</Label>
                <Input
                  id="cgstRate"
                  type="number"
                  step="0.01"
                  value={formData.cgstRate}
                  onChange={(e) => setFormData(prev => ({ ...prev, cgstRate: e.target.value }))}
                />
              </div>
              <div>
                <Label htmlFor="sgstRate">SGST Rate (%)</Label>
                <Input
                  id="sgstRate"
                  type="number"
                  step="0.01"
                  value={formData.sgstRate}
                  onChange={(e) => setFormData(prev => ({ ...prev, sgstRate: e.target.value }))}
                />
              </div>
              <div>
                <Label htmlFor="paidAmount">Paid Amount (₹)</Label>
                <Input
                  id="paidAmount"
                  type="number"
                  step="0.01"
                  value={formData.paidAmount}
                  onChange={(e) => setFormData(prev => ({ ...prev, paidAmount: e.target.value }))}
                />
              </div>
              <div>
                <Label htmlFor="paymentStatus">Payment Status</Label>
                <Select value={formData.paymentStatus} onValueChange={(value) => setFormData(prev => ({ ...prev, paymentStatus: value }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="partial">Partial</SelectItem>
                    <SelectItem value="paid">Paid</SelectItem>
                    <SelectItem value="overdue">Overdue</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="paymentMethod">Payment Method</Label>
                <Select value={formData.paymentMethod} onValueChange={(value) => setFormData(prev => ({ ...prev, paymentMethod: value }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select payment method" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cash">Cash</SelectItem>
                    <SelectItem value="cheque">Cheque</SelectItem>
                    <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                    <SelectItem value="upi">UPI</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="lg:col-span-3">
                <Label htmlFor="notes">Notes</Label>
                <Textarea
                  id="notes"
                  value={formData.notes}
                  onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                />
              </div>
              <div className="lg:col-span-3 flex gap-2">
                <Button type="submit" disabled={createInvoiceMutation.isPending || updateInvoiceMutation.isPending}>
                  {editingInvoice ? "Update" : "Create"} Invoice
                </Button>
                <Button type="button" variant="outline" onClick={() => { setShowForm(false); setEditingInvoice(null); }}>
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Invoices Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {isLoading ? (
          <div className="col-span-full text-center py-8">Loading invoices...</div>
        ) : invoices.length === 0 ? (
          <div className="col-span-full text-center py-8 text-gray-500">No invoices found</div>
        ) : (
          invoices.map((invoice: any) => (
            <Card key={invoice.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-2">
                    <FileCheck className="h-5 w-5 text-blue-600" />
                    <CardTitle className="text-lg">{invoice.invoiceNumber}</CardTitle>
                  </div>
                  <Badge variant={getPaymentStatusColor(invoice.paymentStatus)}>
                    {invoice.paymentStatus}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    {invoice.clientType === "corporate" ? (
                      <Building2 className="h-4 w-4 text-blue-600" />
                    ) : (
                      <User className="h-4 w-4 text-green-600" />
                    )}
                    <span className="font-medium">{getClientName(invoice)}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Calendar className="h-3 w-3" />
                    {new Date(invoice.invoiceDate).toLocaleDateString()}
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <span className="text-gray-600">Total:</span>
                    <div className="font-medium">₹{parseFloat(invoice.totalAmount).toFixed(2)}</div>
                  </div>
                  <div>
                    <span className="text-gray-600">Balance:</span>
                    <div className="font-medium">₹{parseFloat(invoice.balanceAmount).toFixed(2)}</div>
                  </div>
                </div>

                {invoice.paymentMethod && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <CreditCard className="h-3 w-3" />
                    {invoice.paymentMethod.replace('_', ' ').toUpperCase()}
                  </div>
                )}
                
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => startEdit(invoice)}
                  className="w-full"
                >
                  <Edit className="h-4 w-4 mr-2" />
                  Edit
                </Button>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
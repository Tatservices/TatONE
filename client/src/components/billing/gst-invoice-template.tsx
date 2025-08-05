import { useState } from "react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Download, Printer, Plus, Trash2, Edit3, Save, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { numberToWords } from "@/utils/number-to-words";
import logoImage from "@assets/jpg-01_1754366846628.jpg";

interface InvoiceItem {
  srNo: number;
  particulars: string;
  sacCode: string;
  amount: number;
}

interface GSTInvoiceProps {
  invoice?: {
    invoiceNumber: string;
    orderNumber: string;
    date: string;
    paymentTerms: string;
    deliveryTerms: string;
    clientName: string;
    clientAddress: string;
    clientGSTIN?: string;
    clientPAN?: string;
    contactPerson?: string;
    mobile?: string;
    email?: string;
    items: InvoiceItem[];
    subtotal: number;
    cgstRate: number;
    cgstAmount: number;
    sgstRate: number;
    sgstAmount: number;
    total: number;
    amountInWords: string;
    remarks?: string;
  };
  isEditable?: boolean;
}

export default function GSTInvoiceTemplate({ invoice: initialInvoice, isEditable = false }: GSTInvoiceProps) {
  const { toast } = useToast();
  const [isEditing, setIsEditing] = useState(isEditable);
  const [invoice, setInvoice] = useState(initialInvoice || {
    invoiceNumber: "TAT/001/24-25",
    orderNumber: "PO-001",
    date: format(new Date(), 'dd-MMM-yy'),
    paymentTerms: "30 Days",
    deliveryTerms: "10 - 15 Working Days, As Per Scope of Work Finalized, 90 Days Support After Signoff",
    clientName: "",
    clientAddress: "",
    clientGSTIN: "",
    clientPAN: "",
    contactPerson: "",
    mobile: "",
    email: "",
    items: [
      {
        srNo: 1,
        particulars: "Facility Management Services\nComprehensive facility maintenance and support",
        sacCode: "998721",
        amount: 50000.00
      }
    ],
    subtotal: 50000.00,
    cgstRate: 9,
    cgstAmount: 4500.00,
    sgstRate: 9,
    sgstAmount: 4500.00,
    total: 59000.00,
    amountInWords: "INR Fifty Nine Thousand Only",
    remarks: "Thank you for your business"
  });

  const calculateTotals = (items: InvoiceItem[]) => {
    const subtotal = items.reduce((sum, item) => sum + item.amount, 0);
    const cgstAmount = (subtotal * invoice.cgstRate) / 100;
    const sgstAmount = (subtotal * invoice.sgstRate) / 100;
    const total = subtotal + cgstAmount + sgstAmount;
    const amountInWords = numberToWords(total);
    
    return { subtotal, cgstAmount, sgstAmount, total, amountInWords };
  };

  const updateInvoice = (field: string, value: any) => {
    setInvoice(prev => {
      const updated = { ...prev, [field]: value };
      if (field === 'items' || field === 'cgstRate' || field === 'sgstRate') {
        const totals = calculateTotals(updated.items);
        return { ...updated, ...totals };
      }
      return updated;
    });
  };

  const addItem = () => {
    const newItem: InvoiceItem = {
      srNo: invoice.items.length + 1,
      particulars: "",
      sacCode: "",
      amount: 0
    };
    updateInvoice('items', [...invoice.items, newItem]);
  };

  const updateItem = (index: number, field: keyof InvoiceItem, value: any) => {
    const updatedItems = invoice.items.map((item, i) => 
      i === index ? { ...item, [field]: value } : item
    );
    updateInvoice('items', updatedItems);
  };

  const removeItem = (index: number) => {
    const updatedItems = invoice.items.filter((_, i) => i !== index)
      .map((item, i) => ({ ...item, srNo: i + 1 }));
    updateInvoice('items', updatedItems);
  };

  const handleSave = () => {
    setIsEditing(false);
    toast({
      title: "Invoice Saved",
      description: "GST invoice has been updated successfully",
    });
  };

  const handleDownload = () => {
    toast({
      title: "Download Started",
      description: `Downloading GST invoice ${invoice.invoiceNumber} as PDF`,
    });
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="max-w-5xl mx-auto bg-white">
      {/* Header Actions */}
      <div className="flex justify-between items-center mb-6 no-print">
        <div className="flex space-x-2">
          {!isEditing ? (
            <Button variant="outline" onClick={() => setIsEditing(true)}>
              <Edit3 className="h-4 w-4 mr-2" />
              Edit Invoice
            </Button>
          ) : (
            <>
              <Button onClick={handleSave} className="bg-green-600 hover:bg-green-700">
                <Save className="h-4 w-4 mr-2" />
                Save
              </Button>
              <Button variant="outline" onClick={() => setIsEditing(false)}>
                <X className="h-4 w-4 mr-2" />
                Cancel
              </Button>
            </>
          )}
        </div>
        <div className="flex space-x-2">
          <Button variant="outline" onClick={handlePrint}>
            <Printer className="h-4 w-4 mr-2" />
            Print
          </Button>
          <Button className="tat-btn-success" onClick={handleDownload}>
            <Download className="h-4 w-4 mr-2" />
            Download PDF
          </Button>
        </div>
      </div>

      {/* Invoice Content */}
      <div className="border-2 border-gray-800">
        {/* Company Header */}
        <div className="flex justify-between items-start p-6 border-b-2 border-gray-800">
          <div className="flex items-start space-x-4">
            <img 
              src={logoImage} 
              alt="TAT Logo" 
              className="h-16 w-16 object-contain"
            />
            <div>
              <h1 className="text-2xl font-bold text-gray-900 mb-2">
                TAT INTEGRATED FACILITY MANAGEMENT SERVICES PRIVATE LIMITED
              </h1>
              <div className="text-sm text-gray-700 space-y-1">
                <p>#25, 1st Floor, 100ft Ring Road, Hoskerehalli,</p>
                <p>Banashankari 3rd Stage, Bangalore 560085, Karnataka</p>
                <p>Phone: +91 80 2345 6789 | Mobile: +91 98765 43210</p>
                <p>E-Mail: tatifmservices@gmail.com</p>
                <p>GSTIN: 29AALCT8092M1ZB</p>
                <p>PAN: AALCT8092M</p>
                <p>CIN: U79110KA2025PTC201464</p>
              </div>
            </div>
          </div>
        </div>

        {/* Tax Invoice Header */}
        <div className="text-center py-4 bg-gray-50 border-b-2 border-gray-800">
          <h2 className="text-2xl font-bold text-gray-900">Tax Invoice</h2>
        </div>

        {/* Bill To & Invoice Details */}
        <div className="flex border-b-2 border-gray-800">
          {/* Bill To Section */}
          <div className="flex-1 p-4 border-r-2 border-gray-800">
            <h3 className="font-bold text-gray-900 mb-3">Bill To</h3>
            {isEditing ? (
              <div className="space-y-2">
                <Input
                  value={invoice.clientName}
                  onChange={(e) => updateInvoice('clientName', e.target.value)}
                  placeholder="Client Name"
                  className="font-semibold"
                />
                <Textarea
                  value={invoice.clientAddress}
                  onChange={(e) => updateInvoice('clientAddress', e.target.value)}
                  placeholder="Client Address"
                  rows={3}
                />
                <Input
                  value={invoice.clientGSTIN}
                  onChange={(e) => updateInvoice('clientGSTIN', e.target.value)}
                  placeholder="GSTIN"
                />
                <Input
                  value={invoice.clientPAN}
                  onChange={(e) => updateInvoice('clientPAN', e.target.value)}
                  placeholder="PAN"
                />
                <Input
                  value={invoice.contactPerson}
                  onChange={(e) => updateInvoice('contactPerson', e.target.value)}
                  placeholder="Contact Person"
                />
                <Input
                  value={invoice.mobile}
                  onChange={(e) => updateInvoice('mobile', e.target.value)}
                  placeholder="Mobile"
                />
                <Input
                  value={invoice.email}
                  onChange={(e) => updateInvoice('email', e.target.value)}
                  placeholder="Email"
                />
              </div>
            ) : (
              <div className="text-sm space-y-1">
                <p className="font-semibold">{invoice.clientName}</p>
                <p className="whitespace-pre-line">{invoice.clientAddress}</p>
                {invoice.clientGSTIN && <p>GSTIN: {invoice.clientGSTIN}</p>}
                {invoice.clientPAN && <p>PAN: {invoice.clientPAN}</p>}
                {invoice.contactPerson && <p>Contact Person: {invoice.contactPerson}</p>}
                {invoice.mobile && <p>Mobile: {invoice.mobile}</p>}
                {invoice.email && <p>Email: {invoice.email}</p>}
              </div>
            )}
          </div>

          {/* Invoice Details Section */}
          <div className="w-80 p-4">
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="font-semibold">Invoice No.:</span>
                {isEditing ? (
                  <Input
                    value={invoice.invoiceNumber}
                    onChange={(e) => updateInvoice('invoiceNumber', e.target.value)}
                    className="w-32 h-8"
                  />
                ) : (
                  <span>{invoice.invoiceNumber}</span>
                )}
              </div>
              <div className="flex justify-between">
                <span className="font-semibold">Date:</span>
                {isEditing ? (
                  <Input
                    type="date"
                    value={format(new Date(invoice.date), 'yyyy-MM-dd')}
                    onChange={(e) => updateInvoice('date', format(new Date(e.target.value), 'dd-MMM-yy'))}
                    className="w-32 h-8"
                  />
                ) : (
                  <span>{invoice.date}</span>
                )}
              </div>
              <div className="flex justify-between">
                <span className="font-semibold">Order No.:</span>
                {isEditing ? (
                  <Input
                    value={invoice.orderNumber}
                    onChange={(e) => updateInvoice('orderNumber', e.target.value)}
                    className="w-32 h-8"
                  />
                ) : (
                  <span>{invoice.orderNumber}</span>
                )}
              </div>
              <div className="flex justify-between">
                <span className="font-semibold">Payment Terms:</span>
                {isEditing ? (
                  <Input
                    value={invoice.paymentTerms}
                    onChange={(e) => updateInvoice('paymentTerms', e.target.value)}
                    className="w-32 h-8"
                  />
                ) : (
                  <span>{invoice.paymentTerms}</span>
                )}
              </div>
              <div>
                <span className="font-semibold">Delivery Terms:</span>
                {isEditing ? (
                  <Textarea
                    value={invoice.deliveryTerms}
                    onChange={(e) => updateInvoice('deliveryTerms', e.target.value)}
                    className="mt-1"
                    rows={3}
                  />
                ) : (
                  <p className="text-sm mt-1">{invoice.deliveryTerms}</p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Items Table */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-gray-50">
                <th className="border-2 border-gray-800 p-3 text-left font-bold w-16">Sr. No</th>
                <th className="border-2 border-gray-800 p-3 text-left font-bold">Particulars</th>
                <th className="border-2 border-gray-800 p-3 text-left font-bold w-24">SAC Code</th>
                <th className="border-2 border-gray-800 p-3 text-right font-bold w-32">Amount</th>
                {isEditing && <th className="border-2 border-gray-800 p-3 text-center font-bold w-20">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {invoice.items.map((item, index) => (
                <tr key={index}>
                  <td className="border-2 border-gray-800 p-3 text-center">{item.srNo}</td>
                  <td className="border-2 border-gray-800 p-3">
                    {isEditing ? (
                      <Textarea
                        value={item.particulars}
                        onChange={(e) => updateItem(index, 'particulars', e.target.value)}
                        rows={2}
                        className="w-full"
                      />
                    ) : (
                      <div className="whitespace-pre-line">{item.particulars}</div>
                    )}
                  </td>
                  <td className="border-2 border-gray-800 p-3">
                    {isEditing ? (
                      <Input
                        value={item.sacCode}
                        onChange={(e) => updateItem(index, 'sacCode', e.target.value)}
                        className="w-full"
                      />
                    ) : (
                      item.sacCode
                    )}
                  </td>
                  <td className="border-2 border-gray-800 p-3 text-right">
                    {isEditing ? (
                      <Input
                        type="number"
                        value={item.amount}
                        onChange={(e) => updateItem(index, 'amount', parseFloat(e.target.value) || 0)}
                        className="w-full text-right"
                      />
                    ) : (
                      `₹${item.amount.toFixed(2)}`
                    )}
                  </td>
                  {isEditing && (
                    <td className="border-2 border-gray-800 p-3 text-center">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => removeItem(index)}
                        className="text-red-600 hover:text-red-800"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </td>
                  )}
                </tr>
              ))}
              {/* Empty rows for spacing */}
              {Array.from({ length: Math.max(0, 8 - invoice.items.length) }).map((_, index) => (
                <tr key={`empty-${index}`} className="h-12">
                  <td className="border-2 border-gray-800 p-3"></td>
                  <td className="border-2 border-gray-800 p-3"></td>
                  <td className="border-2 border-gray-800 p-3"></td>
                  <td className="border-2 border-gray-800 p-3"></td>
                  {isEditing && <td className="border-2 border-gray-800 p-3"></td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {isEditing && (
          <div className="p-4 border-b-2 border-gray-800 no-print">
            <Button onClick={addItem} variant="outline" className="w-full">
              <Plus className="h-4 w-4 mr-2" />
              Add Item
            </Button>
          </div>
        )}

        {/* Totals Section */}
        <div className="flex">
          <div className="flex-1 border-r-2 border-gray-800">
            {/* Amount in Words */}
            <div className="p-4 border-b-2 border-gray-800">
              <span className="font-bold">Amount in Words: </span>
              {isEditing ? (
                <Input
                  value={invoice.amountInWords}
                  onChange={(e) => updateInvoice('amountInWords', e.target.value)}
                  className="mt-2"
                />
              ) : (
                <span>{invoice.amountInWords}</span>
              )}
            </div>

            {/* Bank Details */}
            <div className="p-4">
              <h4 className="font-bold mb-2">Bank Details</h4>
              <div className="text-sm space-y-1">
                <p>Company Name: TAT INTEGRATED FACILITY MANAGEMENT SERVICES PRIVATE LIMITED</p>
                <p>A/c No.: 10228373403</p>
                <p>IFS Code: IDFB0080158</p>
                <p>Branch: Sarjapura Road Branch</p>
              </div>
              <div className="mt-4 flex justify-center">
                <div className="text-center">
                  <div className="border-2 border-gray-400 rounded-full w-24 h-24 flex items-center justify-center mb-2">
                    <span className="text-xs font-bold">COMPANY<br/>SEAL</span>
                  </div>
                  <p className="text-sm font-semibold">For TAT INTEGRATED FACILITY MANAGEMENT SERVICES PRIVATE LIMITED</p>
                  <div className="mt-8 border-t border-gray-400 pt-2">
                    <p className="text-sm">Authorised Signatory</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Totals */}
          <div className="w-80">
            <table className="w-full border-collapse">
              <tbody>
                <tr>
                  <td className="border-2 border-gray-800 p-3 text-right font-bold">SUB TOTAL</td>
                  <td className="border-2 border-gray-800 p-3 text-right">₹{invoice.subtotal.toFixed(2)}</td>
                </tr>
                <tr>
                  <td className="border-2 border-gray-800 p-3 text-right font-bold">
                    CGST @ {invoice.cgstRate}%
                  </td>
                  <td className="border-2 border-gray-800 p-3 text-right">₹{invoice.cgstAmount.toFixed(2)}</td>
                </tr>
                <tr>
                  <td className="border-2 border-gray-800 p-3 text-right font-bold">
                    SGST @ {invoice.sgstRate}%
                  </td>
                  <td className="border-2 border-gray-800 p-3 text-right">₹{invoice.sgstAmount.toFixed(2)}</td>
                </tr>
                <tr>
                  <td className="border-2 border-gray-800 p-3 text-right font-bold text-lg bg-gray-100">
                    Total
                  </td>
                  <td className="border-2 border-gray-800 p-3 text-right font-bold text-lg bg-gray-100">
                    ₹{invoice.total.toFixed(2)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t-2 border-gray-800 space-y-4">
          <div>
            <span className="font-bold">Remarks: </span>
            {isEditing ? (
              <Textarea
                value={invoice.remarks}
                onChange={(e) => updateInvoice('remarks', e.target.value)}
                className="mt-2"
                rows={2}
              />
            ) : (
              <span>{invoice.remarks}</span>
            )}
          </div>
          
          <div className="text-sm">
            <p><span className="font-bold">Declaration:</span> We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct.</p>
          </div>
          
          <div className="text-center">
            <p className="font-bold">SUBJECT TO BANGALORE JURISDICTION</p>
          </div>
        </div>
      </div>

      {/* Print Styles */}
      <style dangerouslySetInnerHTML={{
        __html: `
          @media print {
            .no-print { display: none !important; }
            body { print-color-adjust: exact; }
            .border-gray-800 { border-color: #000000 !important; }
            .bg-gray-50 { background-color: #f9f9f9 !important; }
            .bg-gray-100 { background-color: #f3f4f6 !important; }
          }
        `
      }} />
    </div>
  );
}
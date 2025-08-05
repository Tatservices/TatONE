import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Download, Printer } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface InvoiceTemplateProps {
  invoice: {
    invoiceNumber: string;
    clientName: string;
    clientAddress: string;
    clientGST?: string;
    clientPAN?: string;
    issueDate: string;
    dueDate: string;
    items: Array<{
      description: string;
      quantity: number;
      rate: number;
      amount: number;
    }>;
    subtotal: number;
    taxRate: number;
    taxAmount: number;
    total: number;
    status: 'paid' | 'pending' | 'overdue';
  };
}

export default function InvoiceTemplate({ invoice }: InvoiceTemplateProps) {
  const { toast } = useToast();

  const handleDownload = () => {
    toast({
      title: "Download Started",
      description: `Downloading invoice ${invoice.invoiceNumber} as PDF`,
    });
    // In real implementation, would generate and download PDF
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="max-w-4xl mx-auto bg-white">
      {/* Header Actions */}
      <div className="flex justify-end space-x-2 mb-6 no-print">
        <Button variant="outline" onClick={handlePrint}>
          <Printer className="h-4 w-4 mr-2" />
          Print
        </Button>
        <Button className="tat-btn-success" onClick={handleDownload}>
          <Download className="h-4 w-4 mr-2" />
          Download PDF
        </Button>
      </div>

      {/* Invoice Content */}
      <div className="p-8 border border-gray-200 rounded-lg">
        {/* Company Header */}
        <div className="flex justify-between items-start mb-8">
          <div>
            <h1 className="text-3xl font-bold text-tat-primary mb-2">
              TAT INTEGRATED FACILITY MANAGEMENT SERVICES PRIVATE LIMITED
            </h1>
            <div className="text-gray-600 space-y-1">
              <p>#25, 1st Floor, 100ft Ring Road, Hoskerehalli</p>
              <p>Banashankari 3rd Stage, Bangalore 560085, Karnataka</p>
              <p>Website: www.tatservices.in</p>
              <p>Email: tatifmservices@gmail.com</p>
              <p>CIN: U79110KA2025PTC201464</p>
              <p>GST IN: 29AALCT8092M1ZB</p>
              <p>PAN No: AALCT8092M</p>
            </div>
          </div>
          <div className="text-right">
            <h2 className="text-2xl font-bold text-gray-900 mb-2">INVOICE</h2>
            <div className="text-gray-600">
              <p className="font-semibold">Invoice #: {invoice.invoiceNumber}</p>
              <p>Issue Date: {format(new Date(invoice.issueDate), 'dd/MM/yyyy')}</p>
              <p>Due Date: {format(new Date(invoice.dueDate), 'dd/MM/yyyy')}</p>
            </div>
            <Badge className={`mt-2 ${
              invoice.status === 'paid' ? 'bg-green-100 text-green-800' :
              invoice.status === 'overdue' ? 'bg-red-100 text-red-800' :
              'bg-yellow-100 text-yellow-800'
            }`}>
              {invoice.status.toUpperCase()}
            </Badge>
          </div>
        </div>

        {/* Bill To */}
        <div className="mb-8">
          <h3 className="text-lg font-semibold text-gray-900 mb-3">Bill To:</h3>
          <div className="bg-gray-50 p-4 rounded-lg">
            <p className="font-semibold text-gray-900">{invoice.clientName}</p>
            <p className="text-gray-600">{invoice.clientAddress}</p>
            {invoice.clientGST && <p className="text-gray-600">GST: {invoice.clientGST}</p>}
            {invoice.clientPAN && <p className="text-gray-600">PAN: {invoice.clientPAN}</p>}
          </div>
        </div>

        {/* Items Table */}
        <div className="mb-8">
          <table className="w-full border border-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900 border-b">Description</th>
                <th className="px-4 py-3 text-center text-sm font-semibold text-gray-900 border-b">Qty</th>
                <th className="px-4 py-3 text-right text-sm font-semibold text-gray-900 border-b">Rate</th>
                <th className="px-4 py-3 text-right text-sm font-semibold text-gray-900 border-b">Amount</th>
              </tr>
            </thead>
            <tbody>
              {invoice.items.map((item, index) => (
                <tr key={index} className="border-b">
                  <td className="px-4 py-3 text-sm text-gray-900">{item.description}</td>
                  <td className="px-4 py-3 text-center text-sm text-gray-900">{item.quantity}</td>
                  <td className="px-4 py-3 text-right text-sm text-gray-900">₹{item.rate.toFixed(2)}</td>
                  <td className="px-4 py-3 text-right text-sm text-gray-900">₹{item.amount.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totals */}
        <div className="flex justify-end">
          <div className="w-80">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Subtotal:</span>
                <span className="text-gray-900">₹{invoice.subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">GST ({invoice.taxRate}%):</span>
                <span className="text-gray-900">₹{invoice.taxAmount.toFixed(2)}</span>
              </div>
              <div className="border-t pt-2">
                <div className="flex justify-between text-lg font-semibold">
                  <span className="text-gray-900">Total Amount:</span>
                  <span className="text-tat-primary">₹{invoice.total.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Payment Terms */}
        <div className="mt-8 pt-6 border-t border-gray-200">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div>
              <h4 className="font-semibold text-gray-900 mb-2">Payment Terms:</h4>
              <ul className="text-sm text-gray-600 space-y-1">
                <li>• Payment due within 30 days of invoice date</li>
                <li>• Late payment charges: 2% per month</li>
                <li>• All payments in Indian Rupees (INR)</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-gray-900 mb-2">Bank Details:</h4>
              <div className="text-sm text-gray-600 space-y-1">
                <p>Company Name: TAT INTEGRATED FACILITY MANAGEMENT SERVICES PRIVATE LIMITED</p>
                <p>Account Number: 10228373403</p>
                <p>IFSC: IDFB0080158</p>
                <p>SWIFT Code: IDFBINBBMUM</p>
                <p>Bank Name: IDFC FIRST</p>
                <p>Branch: Sarjapura Road Branch</p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-8 pt-4 border-t border-gray-200 text-center text-sm text-gray-600">
          <p>Thank you for your business!</p>
          <p className="mt-2">This is a computer-generated invoice and does not require a signature.</p>
        </div>
      </div>

      {/* Print Styles */}
      <style dangerouslySetInnerHTML={{
        __html: `
          @media print {
            .no-print { display: none !important; }
            body { print-color-adjust: exact; }
          }
        `
      }} />
    </div>
  );
}
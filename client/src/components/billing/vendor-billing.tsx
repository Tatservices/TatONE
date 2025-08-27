import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, FileText, Download, Eye, CreditCard, Plus, FolderOpen, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import BillingImport from "./billing-import";
import VendorBillingForm from "./vendor-billing-form";
import VendorBillingDirectory from "./vendor-billing-directory";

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
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const { toast } = useToast();

  const handleRefresh = () => {
    setRefreshTrigger(prev => prev + 1);
  };

  return (
    <div className="space-y-6">
      <Tabs defaultValue="directory" className="w-full">
        <div className="flex justify-between items-center mb-6">
          <TabsList className="grid w-auto grid-cols-2">
            <TabsTrigger value="directory" className="flex items-center gap-2">
              <FolderOpen className="h-4 w-4" />
              Billing Directory
            </TabsTrigger>
            <TabsTrigger value="import" className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Import Data
            </TabsTrigger>
          </TabsList>

          <div className="flex space-x-2">
            <Dialog>
              <DialogTrigger asChild>
                <Button
                  variant="outline"
                  className="flex items-center gap-2"
                  data-testid="button-import-vendor-billing"
                >
                  <Upload className="h-4 w-4" />
                  Import
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Import Vendor Billing Data</DialogTitle>
                </DialogHeader>
                <BillingImport type="vendor" />
              </DialogContent>
            </Dialog>
            <Button
              variant="outline"
              onClick={async () => {
                try {
                  const token = localStorage.getItem('tat_access_token');
                  const response = await fetch('/api/vendor-billing/export', {
                    method: 'GET',
                    headers: {
                      'Authorization': `Bearer ${token}`
                    }
                  });
                  
                  if (response.ok) {
                    const blob = await response.blob();
                    const url = URL.createObjectURL(blob);
                    const link = document.createElement('a');
                    link.href = url;
                    link.download = response.headers.get('Content-Disposition')?.split('filename=')[1]?.replace(/"/g, '') || 'vendor-billing-export.xlsx';
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                    URL.revokeObjectURL(url);
                    
                    toast({
                      title: "Export Complete",
                      description: "Vendor billing data exported successfully.",
                    });
                  } else {
                    throw new Error('Export failed');
                  }
                } catch (error) {
                  toast({
                    title: "Export Failed",
                    description: "Failed to export vendor billing data.",
                    variant: "destructive",
                  });
                }
              }}
              className="flex items-center gap-2"
              data-testid="button-export-vendor-billing"
            >
              <Download className="h-4 w-4" />
              Export
            </Button>
            <Dialog>
              <DialogTrigger asChild>
                <Button className="tat-btn-success" data-testid="button-add-billing">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Billing
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Add Vendor Billing Record</DialogTitle>
                </DialogHeader>
                <VendorBillingForm onSuccess={handleRefresh} />
              </DialogContent>
            </Dialog>
            <Button 
              variant="outline" 
              onClick={async () => {
                try {
                  const token = localStorage.getItem('tat_access_token');
                  const response = await fetch('/api/vendor-billing/template', {
                    method: 'GET',
                    headers: {
                      'Authorization': `Bearer ${token}`
                    }
                  });
                  
                  if (response.ok) {
                    const blob = await response.blob();
                    const url = URL.createObjectURL(blob);
                    const link = document.createElement('a');
                    link.href = url;
                    link.download = 'vendor-billing-template.xlsx';
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                    URL.revokeObjectURL(url);
                    
                    toast({
                      title: "Template Downloaded",
                      description: "Excel template has been downloaded successfully.",
                    });
                  } else {
                    throw new Error('Template download failed');
                  }
                } catch (error) {
                  toast({
                    title: "Download Failed",
                    description: "Failed to download template.",
                    variant: "destructive",
                  });
                }
              }}
              data-testid="button-download-template"
            >
              <Download className="h-4 w-4 mr-2" />
              Download Template
            </Button>
          </div>
        </div>

        <TabsContent value="directory" className="mt-6">
          <VendorBillingDirectory onRefresh={handleRefresh} />
        </TabsContent>

        <TabsContent value="import" className="mt-6">
          <BillingImport type="vendor" />
        </TabsContent>
      </Tabs>
    </div>
  );
}
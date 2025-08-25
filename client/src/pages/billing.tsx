import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText, CreditCard } from "lucide-react";
import ClientBilling from "@/components/billing/client-billing";
import VendorBilling from "@/components/billing/vendor-billing";

export default function BillingPage() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Billing Management</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Manage client invoicing and vendor payments
          </p>
        </div>

        {/* Main Content */}
        <Card className="bg-white dark:bg-gray-800 border-0 shadow-sm">
          <CardContent className="p-0">
            <Tabs defaultValue="client-billing" className="w-full">
              <div className="border-b border-gray-200 dark:border-gray-700 px-6 pt-6">
                <TabsList className="grid w-full grid-cols-2 max-w-md">
                  <TabsTrigger value="client-billing" className="flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    Client Billing
                  </TabsTrigger>
                  <TabsTrigger value="vendor-billing" className="flex items-center gap-2">
                    <CreditCard className="h-4 w-4" />
                    Vendor Billing
                  </TabsTrigger>
                </TabsList>
              </div>

              <TabsContent value="client-billing" className="p-6 pt-6">
                <div className="space-y-4">
                  <div>
                    <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">Client Invoicing</h2>
                    <p className="text-gray-600 dark:text-gray-400 text-sm mb-4">
                      Generate invoices, track payments, and manage client billing records
                    </p>
                  </div>
                  <ClientBilling />
                </div>
              </TabsContent>

              <TabsContent value="vendor-billing" className="p-6 pt-6">
                <div className="space-y-4">
                  <div>
                    <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">Vendor Payments</h2>
                    <p className="text-gray-600 dark:text-gray-400 text-sm mb-4">
                      Process vendor invoices, manage payments, and track expenses
                    </p>
                  </div>
                  <VendorBilling />
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
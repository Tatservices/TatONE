import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, FileText } from "lucide-react";
import EnquiryList from "@/components/enquiries/enquiry-list";
import SimpleEnquiryForm from "@/components/enquiries/simple-enquiry-form";
import EnquiryKPIs from "@/components/enquiries/enquiry-kpis";

export default function EnquiriesPage() {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);

  const handleCreateSuccess = () => {
    setIsCreateDialogOpen(false);
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Client Enquiries</h1>
            <p className="text-gray-600 dark:text-gray-400 mt-1">
              Manage incoming client enquiries and convert them to active clients
            </p>
          </div>
          
          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-blue-600 hover:bg-blue-700 text-white" data-testid="button-create-enquiry">
                <Plus className="h-4 w-4 mr-2" />
                New Enquiry
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Create New Client Enquiry</DialogTitle>
                <DialogDescription>
                  Fill in the client details and service requirements to create a new enquiry
                </DialogDescription>
              </DialogHeader>
              <SimpleEnquiryForm onSuccess={handleCreateSuccess} />
            </DialogContent>
          </Dialog>
        </div>

        {/* KPI Dashboard */}
        <EnquiryKPIs />

        {/* Main Content */}
        <Card className="bg-white dark:bg-gray-800 border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              All Enquiries
            </CardTitle>
          </CardHeader>
          <CardContent>
            <EnquiryList />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
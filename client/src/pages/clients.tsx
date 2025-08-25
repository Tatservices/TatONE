import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Building } from "lucide-react";
import ClientForm from "@/components/clients/client-form";
import ClientGrid from "@/components/clients/client-grid";
import ClientKPICards from "@/components/clients/client-kpi-cards";

export default function ClientsPage() {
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
            <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Active Clients</h1>
            <p className="text-gray-600 dark:text-gray-400 mt-1">
              Manage your active client relationships and agreements
            </p>
          </div>
          
          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-blue-600 hover:bg-blue-700 text-white" data-testid="button-create-client">
                <Plus className="h-4 w-4 mr-2" />
                New Client
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Add New Active Client</DialogTitle>
                <DialogDescription>
                  Add a new active client with billing information and service agreements
                </DialogDescription>
              </DialogHeader>
              <ClientForm />
            </DialogContent>
          </Dialog>
        </div>

        {/* KPI Cards */}
        <ClientKPICards />

        {/* Main Content */}
        <Card className="bg-white dark:bg-gray-800 border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building className="h-5 w-5" />
              Client Management
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ClientGrid />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
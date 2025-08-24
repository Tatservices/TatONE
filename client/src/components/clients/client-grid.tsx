import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { getStatusColor } from "@/lib/utils";
import { ActiveClient } from "@shared/schema";

export default function ClientGrid() {
  const [searchQuery, setSearchQuery] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: clients, isLoading } = useQuery<ActiveClient[]>({
    queryKey: ["/api/active-clients", searchQuery],
    queryFn: async () => {
      const url = searchQuery ? `/api/active-clients?search=${encodeURIComponent(searchQuery)}` : "/api/active-clients";
      const response = await fetch(url);
      if (!response.ok) throw new Error("Failed to fetch active clients");
      return response.json();
    },
  });

  const deleteClientMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/active-clients/${id}`);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Active client deleted successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/active-clients"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete active client",
        variant: "destructive",
      });
    },
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    // Search is handled by the query key change
  };

  if (isLoading) {
    return (
      <div className="tat-card p-8 text-center">
        <p>Loading active clients...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Search Bar */}
      <div className="tat-card p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
          <div className="flex-1 mr-4">
            <form onSubmit={handleSearch} className="relative">
              <Input
                type="text"
                placeholder="Search clients by name, contact, location..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="tat-search-input"
              />
              <span className="material-icons absolute left-3 top-2.5 text-gray-400">search</span>
            </form>
          </div>
          <Button className="mt-4 sm:mt-0 flex items-center tat-btn-primary">
            <span className="material-icons mr-2">add</span>
            Add Client
          </Button>
        </div>
      </div>

      {/* Clients List */}
      <div className="tat-card">
        {clients?.length === 0 ? (
          <div className="p-8 text-center">
            <span className="material-icons text-4xl text-gray-400 mb-4">people</span>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Active Clients</h3>
            <p className="text-gray-600">Convert enquiries to active clients or add clients directly.</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {clients?.map((client) => (
              <div key={client.id} className="p-6" data-testid={`client-${client.id}`}>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="p-2 bg-green-100 rounded-lg">
                        <span className="material-icons text-green-600">business</span>
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900">{client.companyName}</h3>
                        <Badge className="tat-status-badge tat-status-active">
                          Active
                        </Badge>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                      <div>
                        <h4 className="text-sm font-medium text-gray-700 mb-2">Contact Information</h4>
                        <div className="space-y-1 text-sm text-gray-600">
                          {client.contactPerson && (
                            <div className="flex items-center">
                              <span className="material-icons text-gray-400 mr-2 text-sm">person</span>
                              <span>{client.contactPerson}</span>
                            </div>
                          )}
                          {client.phone && (
                            <div className="flex items-center">
                              <span className="material-icons text-gray-400 mr-2 text-sm">phone</span>
                              <span>{client.phone}</span>
                            </div>
                          )}
                          {client.email && (
                            <div className="flex items-center">
                              <span className="material-icons text-gray-400 mr-2 text-sm">email</span>
                              <span>{client.email}</span>
                            </div>
                          )}
                          {client.tatSpoc && (
                            <div className="flex items-center">
                              <span className="material-icons text-gray-400 mr-2 text-sm">support_agent</span>
                              <span>SPOC: {client.tatSpoc}</span>
                            </div>
                          )}
                        </div>
                      </div>
                      
                      <div>
                        <h4 className="text-sm font-medium text-gray-700 mb-2">Billing & Status</h4>
                        <div className="space-y-2">
                          <p className="text-sm text-gray-600">{client.billingType} - {client.billingCycle}</p>
                          <div className="flex flex-wrap gap-2">
                            <div className={`text-xs px-2 py-1 rounded ${client.agreementSigned ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                              {client.agreementSigned ? '✅ Agreement' : '❌ Agreement'}
                            </div>
                            <div className={`text-xs px-2 py-1 rounded ${client.gstVerified ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                              {client.gstVerified ? '✅ GST' : '❌ GST'}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex flex-col gap-2 ml-4">
                    <Button size="sm" variant="outline" data-testid={`button-edit-${client.id}`}>
                      <span className="material-icons text-sm mr-1">edit</span>
                      Edit
                    </Button>
                    <Button size="sm" className="tat-btn-success" data-testid={`button-billing-${client.id}`}>
                      <span className="material-icons text-sm mr-1">receipt</span>
                      Billing
                    </Button>
                    <Button size="sm" variant="outline" className="text-purple-600" data-testid={`button-assignment-${client.id}`}>
                      <span className="material-icons text-sm mr-1">assignment</span>
                      Assignment
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => deleteClientMutation.mutate(client.id)}
                      disabled={deleteClientMutation.isPending}
                      data-testid={`button-delete-${client.id}`}
                    >
                      <span className="material-icons text-sm mr-1">delete</span>
                      Delete
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

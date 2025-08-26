import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { getStatusColor } from "@/lib/utils";
import { ActiveClient } from "@shared/schema";
import { useIsAdmin } from "@/lib/admin-utils";

// Function to determine client data completeness status
const getClientCompletionStatus = (client: ActiveClient) => {
  const requiredFields = [
    client.companyName,
    client.contactPerson,
    client.phone,
    client.agreementSigned,
    client.gstVerified,
    client.billingType,
    client.billingCycle
  ];
  
  const optionalFields = [
    client.email,
    client.gstNumber,
    client.tatSpoc
  ];
  
  const requiredComplete = requiredFields.every(field => field);
  const optionalComplete = optionalFields.some(field => field);
  
  if (requiredComplete && optionalComplete) {
    return { status: 'complete', color: 'bg-green-500', label: 'Complete' };
  } else if (requiredComplete) {
    return { status: 'partial', color: 'bg-yellow-500', label: 'Partial' };
  } else {
    return { status: 'pending', color: 'bg-red-500', label: 'Pending' };
  }
};

export default function ClientGrid() {
  const [searchQuery, setSearchQuery] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const isAdmin = useIsAdmin();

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

  const totalClients = clients?.length || 0;
  const agreementSigned = clients?.filter(c => c.agreementSigned)?.length || 0;
  const gstVerified = clients?.filter(c => c.gstVerified)?.length || 0;
  const pendingClients = clients?.filter(c => !c.agreementSigned || !c.gstVerified)?.length || 0;

  return (
    <div className="space-y-6">

      {/* Search Bar */}
      <div className="bg-white rounded-2xl shadow-lg p-6 border-none">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex-1">
            <form onSubmit={handleSearch} className="relative">
              <Input
                type="text"
                placeholder="Search clients by name, contact, location..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                data-testid="input-search-clients"
              />
              <span className="material-icons absolute left-3 top-2.5 text-gray-400">search</span>
            </form>
          </div>
          <div className="flex gap-2">
            <Button className="bg-blue-600 hover:bg-blue-700 text-white" data-testid="button-add-client">
              <span className="material-icons mr-2">add</span>
              Add Client
            </Button>
            <Button 
              variant="outline" 
              className="border-gray-300" 
              data-testid="button-export-clients"
              onClick={() => {
                window.location.href = '/api/active-clients/export';
                toast({
                  title: "Export Started", 
                  description: "Downloading active clients data",
                });
              }}
            >
              <span className="material-icons mr-2">download</span>
              Export
            </Button>
          </div>
        </div>
      </div>

      {/* Clients Table */}
      <div className="bg-white rounded-2xl shadow-lg border-none overflow-hidden">
        {clients?.length === 0 ? (
          <div className="p-12 text-center">
            <div className="p-4 bg-gray-100 rounded-full w-16 h-16 mx-auto mb-4">
              <span className="material-icons text-4xl text-gray-400">people</span>
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Active Clients</h3>
            <p className="text-gray-600 mb-6">Convert enquiries to active clients or add clients directly.</p>
            <Button className="bg-blue-600 hover:bg-blue-700 text-white">
              <span className="material-icons mr-2">add</span>
              Add Client
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Client Details</th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Contact</th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Billing</th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {clients?.map((client, index) => (
                  <tr key={client.id} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'} data-testid={`client-row-${client.id}`}>
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <div className="relative p-2 bg-green-100 rounded-lg mr-3">
                          <span className="material-icons text-green-600">business</span>
                          {/* Status Dot Indicator */}
                          <div className={`absolute -top-1 -right-1 w-4 h-4 rounded-full border-2 border-white ${getClientCompletionStatus(client).color}`} 
                               title={`Data Status: ${getClientCompletionStatus(client).label}`}>
                          </div>
                        </div>
                        <div>
                          <div className="text-sm font-medium text-gray-900">{client.companyName}</div>
                          <div className="flex items-center gap-2">
                            {client.tatSpoc && (
                              <div className="text-sm text-gray-500">SPOC: {client.tatSpoc}</div>
                            )}
                            <div className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                              getClientCompletionStatus(client).status === 'complete' ? 'bg-green-100 text-green-800' :
                              getClientCompletionStatus(client).status === 'partial' ? 'bg-yellow-100 text-yellow-800' :
                              'bg-red-100 text-red-800'
                            }`}>
                              <span className={`w-2 h-2 rounded-full mr-1 ${getClientCompletionStatus(client).color}`}></span>
                              {getClientCompletionStatus(client).label}
                            </div>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900">{client.contactPerson}</div>
                      <div className="text-sm text-gray-500">{client.phone}</div>
                      {client.email && (
                        <div className="text-sm text-gray-500">{client.email}</div>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900">{client.billingType}</div>
                      <div className="text-sm text-gray-500">{client.billingCycle}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-1">
                        <Badge className="tat-status-badge tat-status-active w-fit">
                          Active
                        </Badge>
                        <div className="flex gap-1">
                          <div className={`text-xs px-2 py-1 rounded ${client.agreementSigned ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                            {client.agreementSigned ? '✅ Agreement' : '❌ Agreement'}
                          </div>
                          <div className={`text-xs px-2 py-1 rounded ${client.gstVerified ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                            {client.gstVerified ? '✅ GST' : '❌ GST'}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-2">
                        <Button 
                          size="sm" 
                          variant="outline"
                          className="h-8 w-8 p-0"
                          onClick={() => {
                            toast({
                              title: "Edit Client",
                              description: `Opening edit form for ${client.companyName}`,
                            });
                          }}
                          data-testid={`button-edit-${client.id}`}
                        >
                          <span className="material-icons text-sm">edit</span>
                        </Button>
                        <Button 
                          size="sm" 
                          className="h-8 w-8 p-0 bg-green-600 hover:bg-green-700"
                          onClick={() => {
                            toast({
                              title: "Generate Invoice",
                              description: `Opening billing module for ${client.companyName}`,
                            });
                          }}
                          data-testid={`button-billing-${client.id}`}
                        >
                          <span className="material-icons text-sm">receipt</span>
                        </Button>
                        <Button 
                          size="sm" 
                          variant="outline"
                          className="h-8 w-8 p-0 text-purple-600 border-purple-600 hover:bg-purple-50"
                          onClick={() => {
                            toast({
                              title: "Service Assignment",
                              description: `Opening assignment module for ${client.companyName}`,
                            });
                          }}
                          data-testid={`button-assignment-${client.id}`}
                        >
                          <span className="material-icons text-sm">assignment</span>
                        </Button>
                        {isAdmin && (
                          <Button
                            size="sm"
                            variant="destructive"
                            className="h-8 w-8 p-0"
                            onClick={() => {
                              if (window.confirm('Are you sure you want to delete this client? This action cannot be undone.')) {
                                deleteClientMutation.mutate(client.id);
                              }
                            }}
                            disabled={deleteClientMutation.isPending}
                            data-testid={`button-delete-${client.id}`}
                          >
                            <span className="material-icons text-sm">delete</span>
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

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

      {/* Clients Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {clients?.length === 0 ? (
          <div className="col-span-full tat-card p-8 text-center">
            <span className="material-icons text-4xl text-gray-400 mb-4">people</span>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Active Clients</h3>
            <p className="text-gray-600">Convert enquiries to active clients or add clients directly.</p>
          </div>
        ) : (
          clients?.map((client) => (
            <div key={client.id} className="tat-card p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-green-100 rounded-full">
                  <span className="material-icons text-green-600">business</span>
                </div>
                <Badge className="tat-status-badge tat-status-active">
                  Active
                </Badge>
              </div>
              <h3 className="text-base font-medium text-gray-900 mb-2">{client.companyName}</h3>
              <p className="text-sm text-gray-600 mb-4">{client.billingType} - {client.billingCycle}</p>
              <div className="space-y-2">
                {client.contactPerson && (
                  <div className="flex items-center">
                    <span className="material-icons text-gray-400 mr-2 text-sm">person</span>
                    <span className="text-sm">{client.contactPerson}</span>
                  </div>
                )}
                {client.phone && (
                  <div className="flex items-center">
                    <span className="material-icons text-gray-400 mr-2 text-sm">phone</span>
                    <span className="text-sm">{client.phone}</span>
                  </div>
                )}
                {client.email && (
                  <div className="flex items-center">
                    <span className="material-icons text-gray-400 mr-2 text-sm">email</span>
                    <span className="text-sm">{client.email}</span>
                  </div>
                )}
                {client.tatSpoc && (
                  <div className="flex items-center">
                    <span className="material-icons text-gray-400 mr-2 text-sm">support_agent</span>
                    <span className="text-sm">SPOC: {client.tatSpoc}</span>
                  </div>
                )}
              </div>
              <div className="mt-4 flex items-center justify-between">
                <div className="flex space-x-2">
                  <div className={`text-xs px-2 py-1 rounded ${client.agreementSigned ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                    {client.agreementSigned ? '✅ Agreement' : '❌ Agreement'}
                  </div>
                  <div className={`text-xs px-2 py-1 rounded ${client.gstVerified ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                    {client.gstVerified ? '✅ GST' : '❌ GST'}
                  </div>
                </div>
              </div>
              <div className="mt-4 flex justify-between">
                <Button size="sm" variant="outline" className="text-xs px-2" title="Edit">
                  <span className="material-icons text-sm">edit</span>
                  <span className="ml-1">Edit</span>
                </Button>
                <Button size="sm" className="tat-btn-success text-xs px-2" title="Billing">
                  <span className="material-icons text-sm">receipt</span>
                  <span className="ml-1">Billing</span>
                </Button>
                <Button size="sm" className="text-purple-600 text-xs px-2" title="Assignment">
                  <span className="material-icons text-sm">assignment</span>
                  <span className="ml-1">Assign</span>
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => deleteClientMutation.mutate(client.id)}
                  disabled={deleteClientMutation.isPending}
                  className="text-xs px-2"
                  title="Delete"
                >
                  <span className="material-icons text-sm">delete</span>
                  <span className="ml-1">Delete</span>
                </Button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

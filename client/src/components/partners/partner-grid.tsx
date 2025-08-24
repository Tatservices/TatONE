import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { getStatusColor } from "@/lib/utils";
import { ServicePartner } from "@shared/schema";

export default function PartnerGrid() {
  const [searchQuery, setSearchQuery] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: partners, isLoading } = useQuery<ServicePartner[]>({
    queryKey: ["/api/service-partners", searchQuery],
    queryFn: async () => {
      const url = searchQuery ? `/api/service-partners?search=${encodeURIComponent(searchQuery)}` : "/api/service-partners";
      const response = await fetch(url);
      if (!response.ok) throw new Error("Failed to fetch service partners");
      return response.json();
    },
  });

  const deletePartnerMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/service-partners/${id}`);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Service partner deleted successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/service-partners"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete service partner",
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
        <p>Loading service partners...</p>
      </div>
    );
  }

  const activePartners = partners?.filter(p => p.status === 'active')?.length || 0;
  const pendingPartners = partners?.filter(p => p.status === 'pending')?.length || 0;
  const inactivePartners = partners?.filter(p => p.status === 'inactive')?.length || 0;
  const totalPartners = partners?.length || 0;

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-2xl shadow-lg p-6 border-none" data-testid="card-total-partners">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Partners</p>
              <p className="text-2xl font-bold text-gray-900">{totalPartners}</p>
            </div>
            <div className="p-3 bg-blue-100 rounded-full">
              <span className="material-icons text-blue-600">business</span>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-2xl shadow-lg p-6 border-none" data-testid="card-active-partners">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Active</p>
              <p className="text-2xl font-bold text-green-600">{activePartners}</p>
            </div>
            <div className="p-3 bg-green-100 rounded-full">
              <span className="material-icons text-green-600">check_circle</span>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-2xl shadow-lg p-6 border-none" data-testid="card-pending-partners">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Pending</p>
              <p className="text-2xl font-bold text-orange-600">{pendingPartners}</p>
            </div>
            <div className="p-3 bg-orange-100 rounded-full">
              <span className="material-icons text-orange-600">pending</span>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-2xl shadow-lg p-6 border-none" data-testid="card-inactive-partners">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Inactive</p>
              <p className="text-2xl font-bold text-red-600">{inactivePartners}</p>
            </div>
            <div className="p-3 bg-red-100 rounded-full">
              <span className="material-icons text-red-600">cancel</span>
            </div>
          </div>
        </div>
      </div>

      {/* Search and Actions */}
      <div className="bg-white rounded-2xl shadow-lg p-6 border-none">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex-1">
            <form onSubmit={handleSearch} className="relative">
              <Input
                type="text"
                placeholder="Search partners by name, category, location..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                data-testid="input-search-partners"
              />
              <span className="material-icons absolute left-3 top-2.5 text-gray-400">search</span>
            </form>
          </div>
          <div className="flex gap-2">
            <Button className="bg-blue-600 hover:bg-blue-700 text-white" data-testid="button-add-partner">
              <span className="material-icons mr-2">add</span>
              Add Partner
            </Button>
            <Button variant="outline" className="border-gray-300" data-testid="button-export-partners">
              <span className="material-icons mr-2">download</span>
              Export
            </Button>
          </div>
        </div>
      </div>

      {/* Partners Table */}
      <div className="bg-white rounded-2xl shadow-lg border-none overflow-hidden">
        {partners?.length === 0 ? (
          <div className="p-12 text-center">
            <div className="p-4 bg-gray-100 rounded-full w-16 h-16 mx-auto mb-4">
              <span className="material-icons text-4xl text-gray-400">business</span>
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Service Partners</h3>
            <p className="text-gray-600 mb-6">Add your first service partner to get started.</p>
            <Button className="bg-blue-600 hover:bg-blue-700 text-white">
              <span className="material-icons mr-2">add</span>
              Add Partner
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Partner Details</th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Contact</th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Services</th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {partners?.map((partner, index) => (
                  <tr key={partner.id} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'} data-testid={`partner-row-${partner.id}`}>
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <div className="p-2 bg-blue-100 rounded-lg mr-3">
                          <span className="material-icons text-blue-600">business</span>
                        </div>
                        <div>
                          <div className="text-sm font-medium text-gray-900">{partner.companyName}</div>
                          <div className="text-sm text-gray-500">{partner.city}, {partner.state}</div>
                          {partner.rating && (
                            <div className="flex items-center mt-1">
                              <span className="material-icons text-yellow-500 text-sm mr-1">star</span>
                              <span className="text-xs text-gray-600">{partner.rating}/5</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900">{partner.contactPerson}</div>
                      <div className="text-sm text-gray-500">{partner.phone}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="space-y-1">
                        {Array.isArray(partner.serviceCategories) &&
                          partner.serviceCategories.slice(0, 2).map((service: any, index: number) => (
                            <div key={index} className="text-sm text-gray-600">
                              <span className="font-medium">{service.category}</span>
                              {service.subCategory && (
                                <span className="text-xs text-gray-500 ml-1">({service.subCategory})</span>
                              )}
                            </div>
                          ))}
                        {Array.isArray(partner.serviceCategories) && partner.serviceCategories.length > 2 && (
                          <div className="text-xs text-gray-400">+{partner.serviceCategories.length - 2} more</div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <Badge className={`tat-status-badge ${getStatusColor(partner.status)}`}>
                        {partner.status.charAt(0).toUpperCase() + partner.status.slice(1)}
                      </Badge>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-2">
                        <Button 
                          size="sm" 
                          variant="outline"
                          className="h-8 w-8 p-0"
                          onClick={() => {
                            toast({
                              title: "Edit Partner",
                              description: `Opening edit form for ${partner.companyName}`,
                            });
                          }}
                          data-testid={`button-edit-${partner.id}`}
                        >
                          <span className="material-icons text-sm">edit</span>
                        </Button>
                        <Button 
                          size="sm" 
                          className="h-8 w-8 p-0 bg-green-600 hover:bg-green-700"
                          onClick={() => {
                            toast({
                              title: "Message Sent",
                              description: `Message sent to ${partner.contactPerson} at ${partner.phone}`,
                            });
                          }}
                          data-testid={`button-message-${partner.id}`}
                        >
                          <span className="material-icons text-sm">message</span>
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          className="h-8 w-8 p-0"
                          onClick={() => deletePartnerMutation.mutate(partner.id)}
                          disabled={deletePartnerMutation.isPending}
                          data-testid={`button-delete-${partner.id}`}
                        >
                          <span className="material-icons text-sm">delete</span>
                        </Button>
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

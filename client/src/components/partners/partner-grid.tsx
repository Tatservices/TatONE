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

  return (
    <div className="space-y-6">
      {/* Search and Actions */}
      <div className="tat-card p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
          <div className="flex-1 mr-4">
            <form onSubmit={handleSearch} className="relative">
              <Input
                type="text"
                placeholder="Search partners by name, category, location..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="tat-search-input"
              />
              <span className="material-icons absolute left-3 top-2.5 text-gray-400">search</span>
            </form>
          </div>
          <Button className="mt-4 sm:mt-0 flex items-center tat-btn-primary">
            <span className="material-icons mr-2">add</span>
            Partner
          </Button>
        </div>
      </div>

      {/* Partners List */}
      <div className="tat-card">
        {partners?.length === 0 ? (
          <div className="p-8 text-center">
            <span className="material-icons text-4xl text-gray-400 mb-4">business</span>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Service Partners</h3>
            <p className="text-gray-600">Add your first service partner to get started.</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {partners?.map((partner) => (
              <div key={partner.id} className="p-6" data-testid={`partner-${partner.id}`}>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="p-2 bg-blue-100 rounded-lg">
                        <span className="material-icons text-blue-600">business</span>
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900">{partner.companyName}</h3>
                        <Badge className={`tat-status-badge ${getStatusColor(partner.status)}`}>
                          {partner.status.charAt(0).toUpperCase() + partner.status.slice(1)}
                        </Badge>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                      <div>
                        <h4 className="text-sm font-medium text-gray-700 mb-2">Contact Information</h4>
                        <div className="space-y-1 text-sm text-gray-600">
                          <div className="flex items-center">
                            <span className="material-icons text-gray-400 mr-2 text-sm">person</span>
                            <span>{partner.contactPerson}</span>
                          </div>
                          <div className="flex items-center">
                            <span className="material-icons text-gray-400 mr-2 text-sm">phone</span>
                            <span>{partner.phone}</span>
                          </div>
                          <div className="flex items-center">
                            <span className="material-icons text-gray-400 mr-2 text-sm">location_on</span>
                            <span>{partner.city}, {partner.state}</span>
                          </div>
                          {partner.rating && (
                            <div className="flex items-center">
                              <span className="material-icons text-yellow-500 mr-2 text-sm">star</span>
                              <span>{partner.rating}/5</span>
                            </div>
                          )}
                        </div>
                      </div>
                      
                      <div>
                        <h4 className="text-sm font-medium text-gray-700 mb-2">Service Categories</h4>
                        <div className="space-y-1">
                          {Array.isArray(partner.serviceCategories) &&
                            partner.serviceCategories.map((service: any, index: number) => (
                              <div key={index} className="text-sm text-gray-600">
                                <span className="font-medium">{service.category}</span>
                                {service.subCategory && (
                                  <span className="text-xs text-gray-500 ml-1">({service.subCategory})</span>
                                )}
                              </div>
                            ))}
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex flex-col gap-2 ml-4">
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={() => {
                        toast({
                          title: "Edit Partner",
                          description: `Opening edit form for ${partner.companyName}`,
                        });
                      }}
                      data-testid={`button-edit-${partner.id}`}
                    >
                      <span className="material-icons text-sm mr-1">edit</span>
                      Edit
                    </Button>
                    <Button 
                      size="sm" 
                      className="tat-btn-success"
                      onClick={() => {
                        toast({
                          title: "Message Sent",
                          description: `Message sent to ${partner.contactPerson} at ${partner.phone}`,
                        });
                      }}
                      data-testid={`button-message-${partner.id}`}
                    >
                      <span className="material-icons text-sm mr-1">message</span>
                      Message
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => deletePartnerMutation.mutate(partner.id)}
                      disabled={deletePartnerMutation.isPending}
                      data-testid={`button-delete-${partner.id}`}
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

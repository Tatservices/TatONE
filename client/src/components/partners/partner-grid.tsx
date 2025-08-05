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

      {/* Partners Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {partners?.length === 0 ? (
          <div className="col-span-full tat-card p-8 text-center">
            <span className="material-icons text-4xl text-gray-400 mb-4">business</span>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Service Partners</h3>
            <p className="text-gray-600">Add your first service partner to get started.</p>
          </div>
        ) : (
          partners?.map((partner) => (
            <div key={partner.id} className="tat-card p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-blue-100 rounded-full">
                  <span className="material-icons text-blue-600">business</span>
                </div>
                <Badge className={`tat-status-badge ${getStatusColor(partner.status)}`}>
                  {partner.status.charAt(0).toUpperCase() + partner.status.slice(1)}
                </Badge>
              </div>
              <h3 className="text-base font-medium text-gray-900 mb-2">{partner.companyName}</h3>
              <div className="text-sm text-gray-600 mb-4">
                {Array.isArray(partner.serviceCategories) &&
                  partner.serviceCategories.map((service: any, index: number) => (
                    <div key={index} className="mb-1">
                      <span className="font-medium">{service.category}</span>
                      {service.subCategory && (
                        <span className="text-xs text-gray-500 ml-1">({service.subCategory})</span>
                      )}
                    </div>
                  ))}
              </div>
              <div className="space-y-2">
                <div className="flex items-center">
                  <span className="material-icons text-gray-400 mr-2 text-sm">person</span>
                  <span className="text-sm">{partner.contactPerson}</span>
                </div>
                <div className="flex items-center">
                  <span className="material-icons text-gray-400 mr-2 text-sm">phone</span>
                  <span className="text-sm">{partner.phone}</span>
                </div>
                <div className="flex items-center">
                  <span className="material-icons text-gray-400 mr-2 text-sm">location_on</span>
                  <span className="text-sm">{partner.city}, {partner.state}</span>
                </div>
                {partner.rating && (
                  <div className="flex items-center">
                    <span className="material-icons text-yellow-500 mr-2 text-sm">star</span>
                    <span className="text-sm">{partner.rating}/5</span>
                  </div>
                )}
              </div>
              <div className="mt-4 flex justify-between">
                <Button 
                  size="sm" 
                  variant="outline"
                  onClick={() => {
                    toast({
                      title: "Edit Partner",
                      description: `Opening edit form for ${partner.companyName}`,
                    });
                  }}
                  title="Edit Partner"
                  className="text-xs px-2"
                >
                  <span className="material-icons text-sm">edit</span>
                  <span className="ml-1">Edit</span>
                </Button>
                <Button 
                  size="sm" 
                  className="tat-btn-success text-xs px-2"
                  onClick={() => {
                    toast({
                      title: "Message Sent",
                      description: `Message sent to ${partner.contactPerson} at ${partner.phone}`,
                    });
                  }}
                  title="Send Message"
                >
                  <span className="material-icons text-sm">message</span>
                  <span className="ml-1">Message</span>
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => deletePartnerMutation.mutate(partner.id)}
                  disabled={deletePartnerMutation.isPending}
                  title="Delete Partner"
                  className="text-xs px-2"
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

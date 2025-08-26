import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Users } from "lucide-react";
import PartnerForm from "@/components/partners/partner-form";
import { useQuery } from "@tanstack/react-query";
import { ServicePartner } from "@shared/schema";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, cacheManager } from "@/lib/queryClient";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Eye, Edit, MessageCircle, Trash2 } from "lucide-react";

export default function PartnersPage() {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const handleCreateSuccess = () => {
    setIsCreateDialogOpen(false);
  };

  const { data: partners, isLoading, error } = useQuery<ServicePartner[]>({
    queryKey: ["/api/service-partners", searchQuery],
    queryFn: async () => {
      const url = searchQuery ? `/api/service-partners?search=${encodeURIComponent(searchQuery)}` : "/api/service-partners";
      const response = await fetch(url);
      if (!response.ok) throw new Error("Failed to fetch service partners");
      const data = await response.json();
      console.log('🔍 Fetched vendor data:', data); // Debug log
      return data;
    },
    staleTime: 0, // Force fresh data
    refetchOnMount: true,
    refetchOnWindowFocus: true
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
      // Use smart cache invalidation
      cacheManager.smartInvalidate('service-partners', 'delete');
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete service partner",
        variant: "destructive",
      });
    },
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-300 rounded w-64 mb-4"></div>
            <div className="h-4 bg-gray-200 rounded w-96 mb-8"></div>
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-20 bg-gray-200 rounded"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Service Partners</h1>
            <p className="text-gray-600 dark:text-gray-400 mt-1">
              Manage vendor network and service provider relationships
            </p>
          </div>
          
          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-blue-600 hover:bg-blue-700 text-white" data-testid="button-create-partner">
                <Plus className="h-4 w-4 mr-2" />
                New Partner
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Add New Service Partner</DialogTitle>
                <DialogDescription>
                  Register a new service partner with their contact details and service capabilities
                </DialogDescription>
              </DialogHeader>
              <PartnerForm />
            </DialogContent>
          </Dialog>
        </div>

        {/* Search and Filters */}
        <Card className="bg-white dark:bg-gray-800 border-0 shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center gap-4">
              <div className="flex-1">
                <Input
                  placeholder="Search partners by name, city, or service category..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="max-w-md"
                  data-testid="input-search-partners"
                />
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">
                {partners?.length || 0} partners found
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Partners List */}
        <Card className="bg-white dark:bg-gray-800 border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              All Partners ({partners?.length || 0})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {partners?.length === 0 ? (
              <div className="text-center py-8">
                <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">No service partners found</p>
              </div>
            ) : (
              <div className="space-y-4">
                {partners?.map((partner) => (
                  <div key={partner.id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 hover:shadow-md transition-shadow">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="font-semibold text-gray-900 dark:text-gray-100">{partner.companyName}</h3>
                          <Badge variant={partner.status === "active" ? "default" : "secondary"}>
                            {partner.status}
                          </Badge>
                          {partner.rating && (
                            <Badge variant="outline">★ {partner.rating}</Badge>
                          )}
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                          Contact: {partner.contactPerson} • {partner.phone}
                          {partner.email && ` • ${partner.email}`}
                        </p>
                        <p className="text-sm text-gray-500">
                          {partner.city}, {partner.state}
                          {partner.pinCode && ` - ${partner.pinCode}`}
                        </p>
                        {Array.isArray(partner.serviceCategories) && partner.serviceCategories.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-2">
                            {partner.serviceCategories.map((service: any, idx: number) => (
                              <Badge key={idx} variant="outline" className="text-xs">
                                {service.category} - {service.subCategory}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          onClick={() => {
                            toast({
                              title: "Partner Details",
                              description: `Viewing details for ${partner.companyName}`,
                            });
                          }}
                          data-testid={`button-view-partner-${partner.id}`}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          onClick={() => {
                            toast({
                              title: "Edit Partner",
                              description: `Opening edit form for ${partner.companyName}`,
                            });
                          }}
                          data-testid={`button-edit-partner-${partner.id}`}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          onClick={() => {
                            const message = `Hello ${partner.contactPerson}, this is TAT Services. Please contact us for service coordination.`;
                            if (navigator.clipboard) {
                              navigator.clipboard.writeText(message);
                            }
                            toast({
                              title: "Message Ready",
                              description: `Message for ${partner.contactPerson} (${partner.phone}) copied to clipboard`,
                            });
                          }}
                          data-testid={`button-message-partner-${partner.id}`}
                        >
                          <MessageCircle className="h-4 w-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          onClick={() => {
                            if (window.confirm(`Are you sure you want to delete ${partner.companyName}? This action cannot be undone.`)) {
                              deletePartnerMutation.mutate(partner.id);
                            }
                          }}
                          disabled={deletePartnerMutation.isPending}
                          className="text-red-600 hover:text-red-700"
                          data-testid={`button-delete-partner-${partner.id}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
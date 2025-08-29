import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Search, Plus, Edit, Trash2, Building, Phone, Mail, MapPin, Star } from "lucide-react";
import TatPartnerForm from "@/components/tat-partner/tat-partner-form";

interface TatPartner {
  id: string;
  vendorId: string;
  companyName: string;
  contactPerson: string;
  phone: string;
  email?: string;
  city: string;
  state: string;
  pinCode: string;
  serviceCategories: Array<{ category: string; subCategory: string }>;
  rateCardReceived: boolean;
  rating?: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export default function TatPartnerPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingPartner, setEditingPartner] = useState<TatPartner | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: partners, isLoading } = useQuery<TatPartner[]>({
    queryKey: ["/api/service-partners"],
    staleTime: 0, // Always fetch fresh data
    cacheTime: 0, // Don't cache
  });

  const deletePartnerMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/service-partners/${id}`);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Partner deleted successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/service-partners"] });
      queryClient.refetchQueries({ queryKey: ["/api/service-partners"] });
      queryClient.removeQueries({ queryKey: ["/api/service-partners"] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete partner",
        variant: "destructive",
      });
    },
  });

  const filteredPartners = useMemo(() => {
    if (!partners) return [];
    if (!searchQuery) return partners;
    
    const query = searchQuery.toLowerCase();
    return partners.filter(partner => 
      partner.companyName?.toLowerCase().includes(query) ||
      partner.contactPerson?.toLowerCase().includes(query) ||
      partner.city?.toLowerCase().includes(query) ||
      partner.state?.toLowerCase().includes(query) ||
      partner.phone?.toLowerCase().includes(query)
    );
  }, [partners, searchQuery]);

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case "active": return "bg-green-100 text-green-800";
      case "inactive": return "bg-red-100 text-red-800";
      case "pending": return "bg-yellow-100 text-yellow-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const handleAddSuccess = () => {
    setIsAddModalOpen(false);
    queryClient.invalidateQueries({ queryKey: ["/api/service-partners"] });
    queryClient.refetchQueries({ queryKey: ["/api/service-partners"] });
  };

  const handleEditSuccess = () => {
    setEditingPartner(null);
    queryClient.invalidateQueries({ queryKey: ["/api/service-partners"] });
    queryClient.refetchQueries({ queryKey: ["/api/service-partners"] });
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Loading TAT Partners...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">TAT Partners</h1>
          <p className="text-gray-600">Manage your trusted service partners</p>
        </div>
        <div className="flex gap-2">
          <Button 
            onClick={() => {
              queryClient.invalidateQueries({ queryKey: ["/api/service-partners"] });
              queryClient.refetchQueries({ queryKey: ["/api/service-partners"] });
              queryClient.removeQueries({ queryKey: ["/api/service-partners"] });
              window.location.reload();
            }}
            variant="outline"
            className="text-blue-600 border-blue-600 hover:bg-blue-50"
          >
            🔄 Refresh Data
          </Button>
          <Button 
            onClick={() => setIsAddModalOpen(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add New Partner
          </Button>
        </div>
      </div>

      {/* Search */}
      <Card>
        <CardContent className="p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search partners by name, contact, location..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      {/* Partners Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredPartners.map((partner) => (
          <Card key={partner.id} className="hover:shadow-lg transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <CardTitle className="text-lg font-semibold text-gray-900 mb-1">
                    {partner.companyName}
                  </CardTitle>
                  <p className="text-sm text-gray-600 mb-2">{partner.contactPerson}</p>
                  <Badge className={getStatusColor(partner.status)}>
                    {partner.status}
                  </Badge>
                </div>
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setEditingPartner(partner)}
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      if (confirm('Are you sure you want to delete this partner?')) {
                        deletePartnerMutation.mutate(partner.id);
                      }
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="space-y-2">
                <div className="flex items-center text-sm text-gray-600">
                  <Phone className="h-4 w-4 mr-2" />
                  {partner.phone}
                </div>
                {partner.email && (
                  <div className="flex items-center text-sm text-gray-600">
                    <Mail className="h-4 w-4 mr-2" />
                    {partner.email}
                  </div>
                )}
                <div className="flex items-center text-sm text-gray-600">
                  <MapPin className="h-4 w-4 mr-2" />
                  {partner.city}, {partner.state}
                </div>
                {partner.rating && (
                  <div className="flex items-center text-sm text-gray-600">
                    <Star className="h-4 w-4 mr-2" />
                    {partner.rating}/5
                  </div>
                )}
                <div className="mt-3">
                  <p className="text-xs text-gray-500 mb-1">Services:</p>
                  <div className="flex flex-wrap gap-1">
                    {partner.serviceCategories?.map((service, index) => (
                      <Badge key={index} variant="outline" className="text-xs">
                        {service.subCategory}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredPartners.length === 0 && (
        <div className="text-center py-12">
          <Building className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No partners found</h3>
          <p className="text-gray-600">
            {searchQuery ? "Try adjusting your search terms" : "Get started by adding your first partner"}
          </p>
        </div>
      )}

      {/* Add Partner Modal */}
      <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add New TAT Partner</DialogTitle>
          </DialogHeader>
          <TatPartnerForm onSuccess={handleAddSuccess} />
        </DialogContent>
      </Dialog>

      {/* Edit Partner Modal */}
      <Dialog open={!!editingPartner} onOpenChange={() => setEditingPartner(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit TAT Partner</DialogTitle>
          </DialogHeader>
          <TatPartnerForm 
            initialData={editingPartner}
            onSuccess={handleEditSuccess}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
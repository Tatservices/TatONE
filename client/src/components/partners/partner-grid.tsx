import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { getStatusColor } from "@/lib/utils";
import { ServicePartner } from "@shared/schema";
import { useIsAdmin } from "@/lib/admin-utils";
import { Download, Search, Plus, Edit, MessageSquare, Trash2, Star, Building } from "lucide-react";
import PartnerForm from "@/components/partners/partner-form";
import { openModalParam, closeModalParam, currentModal, modalId } from "@/lib/url";

export default function PartnerGrid() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPartner, setSelectedPartner] = useState<ServicePartner | null>(null);
  const [internalModalOpen, setInternalModalOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const isAdmin = useIsAdmin();

  // Modal state management
  const isNewModalOpen = currentModal() === 'partner-new';
  const isEditModalOpen = currentModal() === 'partner-edit';
  const editPartnerId = modalId();

  const { data: partners, isLoading } = useQuery<ServicePartner[]>({
    queryKey: ["/api/service-partners", searchQuery],
    queryFn: async () => {
      const url = searchQuery ? `/api/service-partners?search=${encodeURIComponent(searchQuery)}` : "/api/service-partners";
      const response = await fetch(url);
      if (!response.ok) throw new Error("Failed to fetch service partners");
      return response.json();
    },
  });

  useEffect(() => {
    const open = isNewModalOpen || isEditModalOpen;
    setInternalModalOpen(open);
    
    if (isEditModalOpen && editPartnerId) {
      const partner = partners?.find(p => p.id === editPartnerId);
      setSelectedPartner(partner || null);
    } else {
      setSelectedPartner(null);
    }
  }, [isNewModalOpen, isEditModalOpen, editPartnerId, partners]);

  useEffect(() => {
    const onPop = () => {
      const modal = currentModal();
      setInternalModalOpen(modal === 'partner-new' || modal === 'partner-edit');
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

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
              <Search className="absolute left-3 top-2.5 text-gray-400 h-4 w-4" />
            </form>
          </div>
          <div className="flex gap-2">
            <Button 
              className="bg-blue-600 hover:bg-blue-700 text-white" 
              data-testid="button-add-partner"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                openModalParam('partner-new');
              }}
              title="Add new service partner"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Partner
            </Button>
            <Button 
              variant="outline" 
              className="border-gray-300" 
              data-testid="button-export-partners"
              onClick={async () => {
                try {
                  const token = localStorage.getItem('tat_access_token');
                  const response = await fetch('/api/service-partners/export', {
                    method: 'GET',
                    headers: {
                      'Authorization': `Bearer ${token}`
                    }
                  });
                  
                  if (!response.ok) {
                    throw new Error(`Export failed: ${response.status}`);
                  }
                  
                  const blob = await response.blob();
                  const url = window.URL.createObjectURL(blob);
                  const link = document.createElement('a');
                  link.href = url;
                  link.download = 'service-partners.xlsx';
                  document.body.appendChild(link);
                  link.click();
                  document.body.removeChild(link);
                  window.URL.revokeObjectURL(url);
                  
                  toast({
                    title: "Export Successful",
                    description: "Service partners data downloaded successfully",
                  });
                } catch (error) {
                  toast({
                    title: "Export Failed",
                    description: error instanceof Error ? error.message : "Failed to export data",
                    variant: "destructive",
                  });
                }
              }}
              title="Export partners data to Excel"
            >
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
            
            <Button 
              variant="outline" 
              className="border-gray-300" 
              data-testid="button-import-partners"
              onClick={() => document.getElementById('import-file-input')?.click()}
              title="Import partners from Excel file"
            >
              <Plus className="h-4 w-4 mr-2" />
              Import
            </Button>
            
            <input
              id="import-file-input"
              type="file"
              accept=".xlsx,.xls,.csv"
              style={{ display: 'none' }}
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                
                try {
                  const formData = new FormData();
                  formData.append('file', file);
                  
                  const token = localStorage.getItem('tat_access_token');
                  const response = await fetch('/api/service-partners/import', {
                    method: 'POST',
                    headers: {
                      'Authorization': `Bearer ${token}`
                    },
                    body: formData
                  });
                  
                  if (!response.ok) {
                    const errorText = await response.text();
                    throw new Error(`Import failed: ${errorText}`);
                  }
                  
                  const result = await response.json();
                  
                  toast({
                    title: "Import Successful",
                    description: `Imported ${result.imported || 0} service partners successfully`,
                  });
                  
                  // Refresh the partners list
                  queryClient.invalidateQueries({ queryKey: ["/api/service-partners"] });
                  
                } catch (error) {
                  toast({
                    title: "Import Failed",
                    description: error instanceof Error ? error.message : "Failed to import data",
                    variant: "destructive",
                  });
                }
                
                // Reset file input
                e.target.value = '';
              }}
            />
          </div>
        </div>
      </div>

      {/* Partners Table */}
      <div className="bg-white rounded-2xl shadow-lg border-none overflow-hidden">
        {partners?.length === 0 ? (
          <div className="p-12 text-center">
            <div className="p-4 bg-gray-100 rounded-full w-16 h-16 mx-auto mb-4">
              <Building className="text-4xl text-gray-400 h-8 w-8 mx-auto mt-2" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Service Partners</h3>
            <p className="text-gray-600 mb-6">Add your first service partner to get started.</p>
            <Button 
              className="bg-blue-600 hover:bg-blue-700 text-white" 
              title="Add new service partner"
              onClick={() => openModalParam('partner-new')}
            >
              <Plus className="h-4 w-4 mr-2" />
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
                          <Building className="text-blue-600 h-5 w-5" />
                        </div>
                        <div>
                          <div className="text-sm font-medium text-gray-900">{partner.companyName}</div>
                          <div className="text-sm text-gray-500">{partner.city}, {partner.state}</div>
                          {partner.rating && (
                            <div className="flex items-center mt-1">
                              <Star className="text-yellow-500 h-3 w-3 mr-1" />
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
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            openModalParam('partner-edit', { id: partner.id });
                          }}
                          title="Edit partner information"
                          data-testid={`button-edit-${partner.id}`}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button 
                          size="sm" 
                          className="h-8 w-8 p-0 bg-green-600 hover:bg-green-700"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            const message = `Dear ${partner.contactPerson},

We hope this message finds you well. TAT Integrated Facility Management Services would like to connect with you regarding potential service collaboration opportunities.

Company: ${partner.companyName}
Contact: ${partner.contactPerson}
Phone: ${partner.phone}

We specialize in comprehensive facility management solutions and believe there could be valuable synergies between our organizations.

Please feel free to reach out to us at your convenience to discuss how we can work together.

Best regards,
TAT Integrated Facility Management Services
Contact: +91 9886852952
Email: tatifmservices@gmail.com`;
                            
                            if (navigator.clipboard) {
                              navigator.clipboard.writeText(message);
                            }
                            toast({
                              title: "Professional Message Ready",
                              description: `Business message for ${partner.contactPerson} (${partner.phone}) copied to clipboard`,
                            });
                          }}
                          title="Copy professional message template"
                          data-testid={`button-message-${partner.id}`}
                        >
                          <MessageSquare className="h-4 w-4" />
                        </Button>
                        {isAdmin && (
                          <Button
                            size="sm"
                            variant="destructive"
                            className="h-8 w-8 p-0"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              if (window.confirm(`Are you sure you want to delete ${partner.companyName}? This action cannot be undone.`)) {
                                deletePartnerMutation.mutate(partner.id);
                              }
                            }}
                            disabled={deletePartnerMutation.isPending}
                            title="Delete partner permanently"
                            data-testid={`button-delete-${partner.id}`}
                          >
                            <Trash2 className="h-4 w-4" />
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

      {/* Partner Modal Dialog */}
      <Dialog open={internalModalOpen} onOpenChange={(v) => !v && closeModalParam()}>
        <DialogContent 
          className="sm:max-w-4xl w-[min(92vw,920px)] max-h-[85vh] overflow-y-auto rounded-2xl
                     border-0 shadow-2xl z-[80] bg-white dark:bg-neutral-900"
          aria-describedby={undefined}
        >
          <DialogHeader>
            <DialogTitle>{isNewModalOpen ? "Add Service Partner" : "Edit Service Partner"}</DialogTitle>
            <DialogDescription>
              {isNewModalOpen 
                ? "Add a new service partner to your network" 
                : "Update the service partner information and capabilities"
              }
            </DialogDescription>
          </DialogHeader>
          <PartnerForm 
            initialData={isEditModalOpen && selectedPartner ? selectedPartner : undefined} 
            onSuccess={() => {
              closeModalParam();
              setInternalModalOpen(false);
              queryClient.invalidateQueries({ queryKey: ["/api/service-partners"] });
            }} 
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}

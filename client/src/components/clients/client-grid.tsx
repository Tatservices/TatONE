import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { getStatusColor } from "@/lib/utils";
import { ActiveClient } from "@shared/schema";
import { useIsAdmin } from "@/lib/admin-utils";
import { DateRangeFilter, filterByDateRange } from "@/components/common/date-range-filter";
import { Search, Filter, TrendingUp, Users, AlertCircle, Download, Plus, Eye, Edit, Receipt, UserCheck, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import ClientForm from "@/components/clients/client-form";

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
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateRangeFilter, setDateRangeFilter] = useState("all");
  const [billingTypeFilter, setBillingTypeFilter] = useState("all");
  const [completionFilter, setCompletionFilter] = useState("all");
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [selectedClient, setSelectedClient] = useState<ActiveClient | null>(null);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const isAdmin = useIsAdmin();

  const { data: allClients, isLoading } = useQuery<ActiveClient[]>({
    queryKey: ["/api/active-clients"],
    queryFn: async () => {
      const response = await fetch("/api/active-clients");
      if (!response.ok) throw new Error("Failed to fetch active clients");
      return response.json();
    },
  });

  // Enhanced filtering with memoization
  const filteredClients = useMemo(() => {
    if (!allClients) return [];
    
    let filtered = allClients;
    
    // Text search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(client => 
        client.companyName?.toLowerCase().includes(query) ||
        client.contactPerson?.toLowerCase().includes(query) ||
        client.phone?.toLowerCase().includes(query) ||
        client.email?.toLowerCase().includes(query) ||
        client.tatSpoc?.toLowerCase().includes(query) ||
        client.gstNumber?.toLowerCase().includes(query)
      );
    }
    
    // Billing type filter
    if (billingTypeFilter !== "all") {
      filtered = filtered.filter(client => client.billingType === billingTypeFilter);
    }
    
    // Completion status filter
    if (completionFilter !== "all") {
      filtered = filtered.filter(client => {
        // Simple completion check based on required fields
        const isComplete = client.agreementSigned && client.gstVerified;
        if (completionFilter === 'complete') return isComplete;
        if (completionFilter === 'partial') return !isComplete && (client.agreementSigned || client.gstVerified);
        if (completionFilter === 'pending') return !client.agreementSigned && !client.gstVerified;
        return true;
      });
    }
    
    // Date range filter (based on creation date)
    filtered = filterByDateRange(filtered, dateRangeFilter, 'createdAt');
    
    return filtered;
  }, [allClients, searchQuery, statusFilter, dateRangeFilter, billingTypeFilter, completionFilter]);
  
  // Get unique values for filter options
  const uniqueBillingTypes = useMemo(() => {
    const types = new Set(allClients?.map(c => c.billingType).filter(Boolean) || []);
    return Array.from(types).sort();
  }, [allClients]);
  
  // Calculate filter summary stats
  const filterStats = useMemo(() => {
    if (!allClients) return { total: 0, filtered: 0, newThisWeek: 0, pendingVerification: 0, completeProfiles: 0 };
    
    const newThisWeek = filterByDateRange(allClients, 'week', 'createdAt').length;
    const pendingVerification = allClients.filter(c => !c.agreementSigned || !c.gstVerified).length;
    const completeProfiles = allClients.filter(c => getClientCompletionStatus(c).status === 'complete').length;
    
    return {
      total: allClients.length,
      filtered: filteredClients.length,
      newThisWeek,
      pendingVerification,
      completeProfiles
    };
  }, [allClients, filteredClients]);
  
  const clients = filteredClients;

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

      {/* Enhanced Search and Filters */}
      <div className="bg-white rounded-2xl shadow-lg p-6 border-none">
        <div className="space-y-4">
          {/* Primary filters row */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                type="text"
                placeholder="Search clients, contacts, GST..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
                data-testid="input-search-clients"
              />
            </div>
            
            <DateRangeFilter
              value={dateRangeFilter}
              onChange={setDateRangeFilter}
              placeholder="Filter by onboard date"
              showIcon={false}
              className="w-full"
            />
            
            <Select value={completionFilter} onValueChange={setCompletionFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Profile Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Profiles</SelectItem>
                <SelectItem value="complete">Complete Profiles</SelectItem>
                <SelectItem value="partial">Partial Profiles</SelectItem>
                <SelectItem value="pending">Pending Setup</SelectItem>
              </SelectContent>
            </Select>
            
            <Button
              variant="outline"
              onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
              className="flex items-center gap-2"
            >
              <Filter className="h-4 w-4" />
              {showAdvancedFilters ? 'Hide Filters' : 'More Filters'}
              {billingTypeFilter !== 'all' && (
                <Badge variant="secondary" className="ml-1">Active</Badge>
              )}
            </Button>
          </div>
          
          {/* Advanced filters row */}
          {showAdvancedFilters && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-gray-50 rounded-lg">
              <Select value={billingTypeFilter} onValueChange={setBillingTypeFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="All Billing Types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Billing Types</SelectItem>
                  {uniqueBillingTypes.map(type => (
                    <SelectItem key={type} value={type}>{type}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  onClick={async () => {
                    try {
                      const token = localStorage.getItem('tat_access_token');
                      const response = await fetch('/api/active-clients/export', {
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
                      link.download = 'active-clients.xlsx';
                      document.body.appendChild(link);
                      link.click();
                      document.body.removeChild(link);
                      window.URL.revokeObjectURL(url);
                      
                      toast({
                        title: "Export Successful", 
                        description: "Client data downloaded successfully",
                      });
                    } catch (error) {
                      toast({
                        title: "Export Failed",
                        description: error instanceof Error ? error.message : "Failed to export data",
                        variant: "destructive",
                      });
                    }
                  }}
                  data-testid="button-export-clients"
                >
                  <Download className="h-4 w-4 mr-2" />
                  Export Filtered
                </Button>
              </div>
              
              <Button
                variant="ghost"
                onClick={() => {
                  setSearchQuery("");
                  setStatusFilter("all");
                  setDateRangeFilter("all");
                  setBillingTypeFilter("all");
                  setCompletionFilter("all");
                  setShowAdvancedFilters(false);
                }}
                className="text-blue-600 hover:text-blue-700"
              >
                Clear All Filters
              </Button>
            </div>
          )}
          
          {/* Action buttons and filter summary */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600">
              <span>Showing {filterStats.filtered} of {filterStats.total} clients</span>
              <div className="flex gap-4">
                <span className="flex items-center gap-1">
                  <div className="w-2 h-2 rounded-full bg-green-500"></div>
                  Complete: {filterStats.completeProfiles}
                </span>
                <span className="flex items-center gap-1">
                  <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                  New This Week: {filterStats.newThisWeek}
                </span>
                <span className="flex items-center gap-1">
                  <div className="w-2 h-2 rounded-full bg-orange-500"></div>
                  Pending: {filterStats.pendingVerification}
                </span>
              </div>
            </div>
            
            <div className="flex gap-2">
              {/* Add Client button removed - using the one in page header instead */}
            </div>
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
            <p className="text-sm text-gray-500">Use the "Add Client" button above to add your first client.</p>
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
                          className="h-8 w-8 p-0 text-blue-600 border-blue-600 hover:bg-blue-50"
                          onClick={() => {
                            setSelectedClient(client);
                            setIsViewDialogOpen(true);
                          }}
                          title="View client details"
                          data-testid={`button-view-${client.id}`}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button 
                          size="sm" 
                          variant="outline"
                          className="h-8 w-8 p-0"
                          onClick={() => {
                            setSelectedClient(client);
                            setIsEditDialogOpen(true);
                          }}
                          title="Edit client information"
                          data-testid={`button-edit-${client.id}`}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button 
                          size="sm" 
                          className="h-8 w-8 p-0 bg-green-600 hover:bg-green-700"
                          onClick={() => {
                            window.location.href = `/billing?client=${encodeURIComponent(client.companyName)}`;
                          }}
                          title="Manage client billing"
                          data-testid={`button-billing-${client.id}`}
                        >
                          <Receipt className="h-4 w-4" />
                        </Button>
                        <Button 
                          size="sm" 
                          variant="outline"
                          className="h-8 w-8 p-0 text-purple-600 border-purple-600 hover:bg-purple-50"
                          onClick={() => {
                            const url = `/service-partners?client=${encodeURIComponent(client.companyName)}`;
                            window.history.pushState({}, '', url);
                            window.dispatchEvent(new PopStateEvent('popstate'));
                          }}
                          title="Assign service partners"
                          data-testid={`button-assignment-${client.id}`}
                        >
                          <UserCheck className="h-4 w-4" />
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
                            title="Delete client"
                            data-testid={`button-delete-${client.id}`}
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
      
      {/* View Client Dialog */}
      <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Client Details - {selectedClient?.companyName}</DialogTitle>
          </DialogHeader>
          {selectedClient && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-4">
                  <div>
                    <h3 className="text-sm font-medium text-gray-500">Company Information</h3>
                    <div className="mt-1">
                      <p className="text-lg font-semibold">{selectedClient.companyName}</p>
                      <p className="text-sm text-gray-600">{selectedClient.contactPerson}</p>
                      <p className="text-sm text-gray-600">{selectedClient.phone}</p>
                      {selectedClient.email && <p className="text-sm text-gray-600">{selectedClient.email}</p>}
                    </div>
                  </div>
                  
                  <div>
                    <h3 className="text-sm font-medium text-gray-500">Business Details</h3>
                    <div className="mt-1 space-y-1">
                      <p className="text-sm"><span className="font-medium">Billing Type:</span> {selectedClient.billingType}</p>
                      <p className="text-sm"><span className="font-medium">Billing Cycle:</span> {selectedClient.billingCycle}</p>
                      {selectedClient.gstNumber && <p className="text-sm"><span className="font-medium">GST Number:</span> {selectedClient.gstNumber}</p>}
                      {selectedClient.tatSpoc && <p className="text-sm"><span className="font-medium">TAT SPOC:</span> {selectedClient.tatSpoc}</p>}
                    </div>
                  </div>
                </div>
                
                <div className="space-y-4">
                  <div>
                    <h3 className="text-sm font-medium text-gray-500">Status & Verification</h3>
                    <div className="mt-1 space-y-2">
                      <div className="flex items-center gap-2">
                        <div className={`w-3 h-3 rounded-full ${getClientCompletionStatus(selectedClient).color}`}></div>
                        <span className="text-sm font-medium">{getClientCompletionStatus(selectedClient).label} Profile</span>
                      </div>
                      <div className="flex gap-2">
                        <div className={`text-xs px-2 py-1 rounded ${selectedClient.agreementSigned ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                          {selectedClient.agreementSigned ? '✅ Agreement Signed' : '❌ Agreement Pending'}
                        </div>
                        <div className={`text-xs px-2 py-1 rounded ${selectedClient.gstVerified ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                          {selectedClient.gstVerified ? '✅ GST Verified' : '❌ GST Verification Pending'}
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div>
                    <h3 className="text-sm font-medium text-gray-500">Dates</h3>
                    <div className="mt-1 space-y-1">
                      <p className="text-sm"><span className="font-medium">Created:</span> {new Date(selectedClient.createdAt).toLocaleDateString()}</p>
                      <p className="text-sm"><span className="font-medium">Updated:</span> {new Date(selectedClient.updatedAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="flex justify-end gap-2 pt-4 border-t">
                <Button variant="outline" onClick={() => setIsViewDialogOpen(false)}>Close</Button>
                <Button onClick={() => {
                  setIsViewDialogOpen(false);
                  setIsEditDialogOpen(true);
                }}>Edit Client</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
      
      {/* Edit Client Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Client - {selectedClient?.companyName}</DialogTitle>
          </DialogHeader>
          {selectedClient && (
            <ClientForm 
              client={selectedClient} 
              onSuccess={() => {
                setIsEditDialogOpen(false);
                setSelectedClient(null);
                queryClient.invalidateQueries({ queryKey: ["/api/active-clients"] });
                toast({
                  title: "Success",
                  description: "Client updated successfully",
                });
              }}
              onCancel={() => {
                setIsEditDialogOpen(false);
                setSelectedClient(null);
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

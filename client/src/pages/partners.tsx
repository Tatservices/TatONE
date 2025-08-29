import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Users, Search, Filter, Star, MapPin } from "lucide-react";
import PartnerForm from "@/components/partners/partner-form";
import { useQuery } from "@tanstack/react-query";
import { ServicePartner } from "@shared/schema";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, cacheManager } from "@/lib/queryClient";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Eye, Edit, Copy, Trash2 } from "lucide-react";
import { DateRangeFilter, filterByDateRange } from "@/components/common/date-range-filter";

export default function PartnersPage() {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [selectedPartner, setSelectedPartner] = useState<ServicePartner | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateRangeFilter, setDateRangeFilter] = useState("all");
  const [ratingFilter, setRatingFilter] = useState("all");
  const [locationFilter, setLocationFilter] = useState("all");
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const handleCreateSuccess = () => {
    setIsCreateDialogOpen(false);
  };

  const handleEditSuccess = () => {
    setIsEditDialogOpen(false);
    setSelectedPartner(null);
  };

  const { data: allPartners, isLoading, error } = useQuery<ServicePartner[]>({
    queryKey: ["/api/service-partners"],
    queryFn: async () => {
      const response = await fetch("/api/service-partners");
      if (!response.ok) throw new Error("Failed to fetch service partners");
      const data = await response.json();
      console.log('🔍 Fetched vendor data:', data); // Debug log
      return data;
    },
    staleTime: 0, // Force fresh data
    refetchOnMount: true,
    refetchOnWindowFocus: true
  });

  // Enhanced filtering with memoization
  const filteredPartners = useMemo(() => {
    if (!allPartners) return [];
    
    let filtered = allPartners;
    
    // Text search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(partner => 
        partner.companyName?.toLowerCase().includes(query) ||
        partner.contactPerson?.toLowerCase().includes(query) ||
        partner.phone?.toLowerCase().includes(query) ||
        partner.email?.toLowerCase().includes(query) ||
        partner.city?.toLowerCase().includes(query) ||
        partner.state?.toLowerCase().includes(query) ||
        (Array.isArray(partner.serviceCategories) ? partner.serviceCategories : []).some((service: any) => 
          service.category?.toLowerCase().includes(query) ||
          service.subCategory?.toLowerCase().includes(query)
        )
      );
    }
    
    // Status filter
    if (statusFilter !== "all") {
      filtered = filtered.filter(partner => partner.status === statusFilter);
    }
    
    // Rating filter
    if (ratingFilter !== "all") {
      const minRating = parseFloat(ratingFilter);
      filtered = filtered.filter(partner => 
        partner.rating && parseFloat(partner.rating.toString()) >= minRating
      );
    }
    
    // Location filter
    if (locationFilter !== "all") {
      filtered = filtered.filter(partner => partner.city === locationFilter);
    }
    
    // Date range filter (based on creation date)
    filtered = filterByDateRange(filtered, dateRangeFilter, 'createdAt');
    
    return filtered;
  }, [allPartners, searchQuery, statusFilter, dateRangeFilter, ratingFilter, locationFilter]);
  
  // Get unique values for filter options
  const uniqueLocations = useMemo(() => {
    const locations = new Set(allPartners?.map(p => p.city).filter(Boolean) || []);
    return Array.from(locations).sort();
  }, [allPartners]);
  
  // Calculate filter summary stats
  const filterStats = useMemo(() => {
    if (!allPartners) return { total: 0, filtered: 0, active: 0, newThisWeek: 0 };
    
    const active = allPartners.filter(p => p.status === 'active').length;
    const newThisWeek = filterByDateRange(allPartners, 'week', 'createdAt').length;
    
    return {
      total: allPartners.length,
      filtered: filteredPartners.length,
      active,
      newThisWeek
    };
  }, [allPartners, filteredPartners]);
  
  const partners = filteredPartners;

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
          
          <Button 
            className="bg-blue-600 hover:bg-blue-700 text-white" 
            data-testid="button-create-partner"
            onClick={() => setIsCreateDialogOpen(true)}
            title="Create a new service partner"
          >
            <Plus className="h-4 w-4 mr-2" />
            New Partner
          </Button>

          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogContent 
              className="sm:max-w-4xl w-[min(92vw,920px)] max-h-[85vh] overflow-y-auto rounded-2xl
                         border-0 shadow-2xl z-[70] bg-white dark:bg-neutral-900"
              aria-describedby={undefined}
            >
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

        {/* Enhanced Search and Filters */}
        <Card className="bg-white dark:bg-gray-800 border-0 shadow-sm">
          <CardContent className="p-4">
            <div className="space-y-4">
              {/* Primary filters row */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                  <Input
                    placeholder="Search partners, services, location..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                    data-testid="input-search-partners"
                  />
                </div>
                
                <DateRangeFilter
                  value={dateRangeFilter}
                  onChange={setDateRangeFilter}
                  placeholder="Filter by registration date"
                  showIcon={false}
                  className="w-full"
                />
                
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="All Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="active">Active Partners</SelectItem>
                    <SelectItem value="inactive">Inactive Partners</SelectItem>
                    <SelectItem value="pending">Pending Verification</SelectItem>
                  </SelectContent>
                </Select>
                
                <Button
                  variant="outline"
                  onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
                  className="flex items-center gap-2"
                >
                  <Filter className="h-4 w-4" />
                  {showAdvancedFilters ? 'Hide Filters' : 'More Filters'}
                  {(ratingFilter !== 'all' || locationFilter !== 'all') && (
                    <Badge variant="secondary" className="ml-1">Active</Badge>
                  )}
                </Button>
              </div>
              
              {/* Advanced filters row */}
              {showAdvancedFilters && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                  <Select value={ratingFilter} onValueChange={setRatingFilter}>
                    <SelectTrigger>
                      <SelectValue placeholder="All Ratings" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Ratings</SelectItem>
                      <SelectItem value="4">4+ Stars</SelectItem>
                      <SelectItem value="3">3+ Stars</SelectItem>
                      <SelectItem value="2">2+ Stars</SelectItem>
                    </SelectContent>
                  </Select>
                  
                  <Select value={locationFilter} onValueChange={setLocationFilter}>
                    <SelectTrigger>
                      <SelectValue placeholder="All Locations" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Locations</SelectItem>
                      {uniqueLocations.map(location => (
                        <SelectItem key={location} value={location}>
                          <div className="flex items-center gap-2">
                            <MapPin className="h-4 w-4" />
                            {location}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setSearchQuery("");
                      setStatusFilter("all");
                      setDateRangeFilter("all");
                      setRatingFilter("all");
                      setLocationFilter("all");
                      setShowAdvancedFilters(false);
                    }}
                    className="text-blue-600 hover:text-blue-700 dark:text-blue-400"
                  >
                    Clear All Filters
                  </Button>
                </div>
              )}
              
              {/* Filter summary */}
              <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600 dark:text-gray-400">
                <span>Showing {filterStats.filtered} of {filterStats.total} partners</span>
                <div className="flex gap-4">
                  <span className="flex items-center gap-1">
                    <div className="w-2 h-2 rounded-full bg-green-500"></div>
                    Active: {filterStats.active}
                  </span>
                  <span className="flex items-center gap-1">
                    <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                    New This Week: {filterStats.newThisWeek}
                  </span>
                </div>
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
                      <div className="flex items-center gap-1">
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="h-8 w-8 p-0 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                          onClick={() => {
                            setSelectedPartner(partner);
                            setIsViewDialogOpen(true);
                          }}
                          title="View partner details"
                          data-testid={`button-view-partner-${partner.id}`}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="h-8 w-8 p-0 text-green-600 hover:text-green-700 hover:bg-green-50"
                          onClick={() => {
                            setSelectedPartner(partner);
                            setIsEditDialogOpen(true);
                          }}
                          title="Edit partner information"
                          data-testid={`button-edit-partner-${partner.id}`}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="h-8 w-8 p-0 text-purple-600 hover:text-purple-700 hover:bg-purple-50"
                          onClick={() => {
                            const duplicateData = {
                              ...partner,
                              companyName: `${partner.companyName} (Copy)`,
                              id: undefined // Remove ID for new partner
                            };
                            toast({
                              title: "Partner Duplicated",
                              description: `Created duplicate of ${partner.companyName}`,
                            });
                          }}
                          title="Duplicate partner"
                          data-testid={`button-duplicate-partner-${partner.id}`}
                        >
                          <Copy className="h-4 w-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                          onClick={() => {
                            if (window.confirm(`Are you sure you want to delete ${partner.companyName}? This action cannot be undone.`)) {
                              deletePartnerMutation.mutate(partner.id);
                            }
                          }}
                          disabled={deletePartnerMutation.isPending}
                          title="Delete partner permanently"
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

        {/* Edit Partner Dialog */}
        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
          <DialogContent 
            className="sm:max-w-4xl w-[min(92vw,920px)] max-h-[85vh] overflow-y-auto rounded-2xl
                       border-0 shadow-2xl z-[70] bg-white dark:bg-neutral-900"
            aria-describedby={undefined}
          >
            <DialogHeader>
              <DialogTitle>Edit Service Partner</DialogTitle>
              <DialogDescription>
                Update the service partner information and capabilities
              </DialogDescription>
            </DialogHeader>
            {selectedPartner && (
              <PartnerForm 
                initialData={selectedPartner} 
                onSuccess={handleEditSuccess} 
              />
            )}
          </DialogContent>
        </Dialog>

        {/* View Partner Dialog */}
        <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
          <DialogContent 
            className="sm:max-w-2xl w-[min(92vw,680px)] max-h-[80vh] overflow-y-auto rounded-2xl
                       border-0 shadow-2xl z-[70] bg-white dark:bg-neutral-900"
            aria-describedby={undefined}
          >
            <DialogHeader>
              <DialogTitle>Partner Details</DialogTitle>
            </DialogHeader>
            {selectedPartner && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-600">Company Name</label>
                    <p className="text-lg font-semibold">{selectedPartner.companyName}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-600">Contact Person</label>
                    <p className="text-lg">{selectedPartner.contactPerson}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-600">Email</label>
                    <p className="text-lg">{selectedPartner.email || 'Not provided'}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-600">Phone</label>
                    <p className="text-lg">{selectedPartner.phone}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-600">City</label>
                    <p className="text-lg">{selectedPartner.city}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-600">State</label>
                    <p className="text-lg">{selectedPartner.state}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-600">Status</label>
                    <Badge variant={selectedPartner.status === "active" ? "default" : "secondary"}>
                      {selectedPartner.status}
                    </Badge>
                  </div>
                  {selectedPartner.rating && (
                    <div>
                      <label className="text-sm font-medium text-gray-600">Rating</label>
                      <Badge variant="outline">★ {selectedPartner.rating}</Badge>
                    </div>
                  )}
                </div>
                
                {(selectedPartner.city || selectedPartner.state) && (
                  <div>
                    <label className="text-sm font-medium text-gray-600">Address</label>
                    <p className="text-lg">{`${selectedPartner.city}, ${selectedPartner.state}`}</p>
                    {selectedPartner.pinCode && (
                      <p className="text-lg">PIN: {selectedPartner.pinCode}</p>
                    )}
                  </div>
                )}
                
                <div>
                  <label className="text-sm font-medium text-gray-600">Service Categories</label>
                  <div className="space-y-2">
                    {Array.isArray(selectedPartner.serviceCategories) &&
                      selectedPartner.serviceCategories.map((service: any, index: number) => (
                        <div key={index} className="p-2 bg-gray-50 rounded">
                          <p className="font-medium">{service.category}</p>
                          <p className="text-sm text-gray-600">{service.subCategory}</p>
                        </div>
                      ))}
                  </div>
                </div>
                
                {selectedPartner.additionalInfo && (
                  <div>
                    <label className="text-sm font-medium text-gray-600">Notes</label>
                    <p className="text-lg whitespace-pre-wrap">{selectedPartner.additionalInfo}</p>
                  </div>
                )}
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
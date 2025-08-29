import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Truck, Search, Filter, MapPin, Star, Phone, Mail, Building, Users } from "lucide-react";

interface TransportVendor {
  id: string;
  companyName: string;
  contactPerson: string;
  phone: string;
  email?: string;
  city: string;
  state: string;
  serviceCategories: Array<{ category: string; subCategory: string }>;
  rateCardReceived: boolean;
  rating?: string;
  status: string;
}

export default function VendorManagement() {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [locationFilter, setLocationFilter] = useState("all");

  // Fetch only Corporate Transportation Services vendors from Service Partners
  const { data: allVendors, isLoading } = useQuery<TransportVendor[]>({
    queryKey: ["/api/service-partners/transport-vendors"],
    queryFn: async () => {
      const response = await fetch("/api/service-partners");
      if (!response.ok) throw new Error("Failed to fetch vendors");
      const servicePartners = await response.json();
      
      // Filter only Corporate Transportation Services
      return servicePartners.filter((partner: any) => 
        Array.isArray(partner.serviceCategories) && 
        partner.serviceCategories.some((cat: any) => 
          cat.category?.toLowerCase().includes('transport') || 
          cat.category?.toLowerCase().includes('car') ||
          cat.category?.toLowerCase().includes('vehicle')
        )
      );
    },
  });

  // Enhanced filtering with memoization
  const filteredVendors = useMemo(() => {
    if (!allVendors) return [];
    
    let filtered = allVendors;
    
    // Text search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(vendor => 
        vendor.companyName?.toLowerCase().includes(query) ||
        vendor.contactPerson?.toLowerCase().includes(query) ||
        vendor.phone?.toLowerCase().includes(query) ||
        vendor.city?.toLowerCase().includes(query) ||
        vendor.state?.toLowerCase().includes(query)
      );
    }
    
    // Status filter
    if (statusFilter !== "all") {
      filtered = filtered.filter(vendor => vendor.status === statusFilter);
    }
    
    // Location filter  
    if (locationFilter !== "all") {
      filtered = filtered.filter(vendor => vendor.city === locationFilter);
    }
    
    return filtered;
  }, [allVendors, searchQuery, statusFilter, locationFilter]);

  // Get unique locations for filter
  const locations = useMemo(() => {
    if (!allVendors) return [];
    const uniqueLocations = [...new Set(allVendors.map(vendor => vendor.city))];
    return uniqueLocations.sort();
  }, [allVendors]);

  const vendorStats = useMemo(() => {
    if (!allVendors) return { total: 0, active: 0, withRateCard: 0, avgRating: 0 };
    
    const active = allVendors.filter(v => v.status === 'active').length;
    const withRateCard = allVendors.filter(v => v.rateCardReceived).length;
    const ratingsSum = allVendors
      .filter(v => v.rating)
      .reduce((sum, v) => sum + parseFloat(v.rating || '0'), 0);
    const ratedVendors = allVendors.filter(v => v.rating).length;
    const avgRating = ratedVendors > 0 ? ratingsSum / ratedVendors : 0;
    
    return {
      total: allVendors.length,
      active,
      withRateCard,
      avgRating: Math.round(avgRating * 10) / 10
    };
  }, [allVendors]);

  if (isLoading) {
    return (
      <div className="tat-card p-8 text-center">
        <p>Loading transport vendors...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Transport Vendor Management</h1>
          <p className="text-gray-600 dark:text-gray-400">Unified from Service Partners - Corporate Transportation Services</p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="bg-gradient-to-r from-blue-500 to-blue-600 text-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium opacity-90">Total Transport Vendors</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center">
              <Users className="h-5 w-5 mr-2" />
              <span className="text-2xl font-bold">{vendorStats.total}</span>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-r from-green-500 to-green-600 text-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium opacity-90">Active Vendors</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center">
              <Truck className="h-5 w-5 mr-2" />
              <span className="text-2xl font-bold">{vendorStats.active}</span>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-r from-purple-500 to-purple-600 text-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium opacity-90">With Rate Cards</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center">
              <Building className="h-5 w-5 mr-2" />
              <span className="text-2xl font-bold">{vendorStats.withRateCard}</span>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-r from-yellow-500 to-yellow-600 text-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium opacity-90">Average Rating</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center">
              <Star className="h-5 w-5 mr-2" />
              <span className="text-2xl font-bold">{vendorStats.avgRating || 'N/A'}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filters */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Input
                  type="text"
                  placeholder="Search vendors by name, contact, or location..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
                <Search className="absolute left-3 top-2.5 text-gray-400 h-4 w-4" />
              </div>
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
              </SelectContent>
            </Select>
            <Select value={locationFilter} onValueChange={setLocationFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Filter by location" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Locations</SelectItem>
                {locations.map(location => (
                  <SelectItem key={location} value={location}>{location}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Vendors List */}
      <Card>
        <CardHeader>
          <CardTitle>Transport Vendors ({filteredVendors.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {filteredVendors.length === 0 ? (
            <div className="text-center py-8">
              <Truck className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No Transport Vendors Found</h3>
              <p className="text-gray-600">No service partners with transportation services available.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredVendors.map((vendor) => (
                <Card key={vendor.id} className="hover:shadow-lg transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <h3 className="font-semibold text-lg text-gray-900 mb-1">{vendor.companyName}</h3>
                        <p className="text-gray-600 text-sm">{vendor.contactPerson}</p>
                      </div>
                      <Badge variant={vendor.status === "active" ? "default" : "secondary"}>
                        {vendor.status}
                      </Badge>
                    </div>
                    
                    <div className="space-y-2 mb-4">
                      <div className="flex items-center text-sm text-gray-600">
                        <Phone className="h-4 w-4 mr-2" />
                        {vendor.phone}
                      </div>
                      {vendor.email && (
                        <div className="flex items-center text-sm text-gray-600">
                          <Mail className="h-4 w-4 mr-2" />
                          {vendor.email}
                        </div>
                      )}
                      <div className="flex items-center text-sm text-gray-600">
                        <MapPin className="h-4 w-4 mr-2" />
                        {vendor.city}, {vendor.state}
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center">
                        {vendor.rateCardReceived && (
                          <Badge variant="outline" className="text-xs">Rate Card ✓</Badge>
                        )}
                        {vendor.rating && (
                          <div className="flex items-center ml-2">
                            <Star className="h-3 w-3 text-yellow-500 mr-1" />
                            <span className="text-xs text-gray-600">{vendor.rating}</span>
                          </div>
                        )}
                      </div>
                      <Button size="sm" variant="outline">
                        View Details
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
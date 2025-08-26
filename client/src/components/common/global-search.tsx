import { useState, useEffect, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Card, CardContent } from "@/components/ui/card";
import { Search, FileText, Users, Building, Car, Wrench, Calendar, ExternalLink } from "lucide-react";

interface GlobalSearchProps {
  placeholder?: string;
  className?: string;
}

interface SearchResult {
  id: string;
  type: 'ticket' | 'client' | 'partner' | 'rental' | 'enquiry' | 'billing';
  title: string;
  subtitle: string;
  description: string;
  url: string;
  metadata?: Record<string, any>;
}

export default function GlobalSearch({ placeholder = "Search across all modules...", className = "" }: GlobalSearchProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [debouncedQuery, setDebouncedQuery] = useState("");

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(searchQuery), 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Fetch data from all modules for search
  const { data: searchData, isLoading } = useQuery({
    queryKey: ["/api/global-search", debouncedQuery],
    queryFn: async () => {
      if (debouncedQuery.length < 2) return { results: [] };
      
      // Parallel fetch from all modules
      const [tickets, clients, partners, rentals, enquiries] = await Promise.allSettled([
        fetch("/api/service-tickets").then(r => r.ok ? r.json() : []),
        fetch("/api/active-clients").then(r => r.ok ? r.json() : []),
        fetch("/api/service-partners").then(r => r.ok ? r.json() : []),
        fetch("/api/car-rentals").then(r => r.ok ? r.json() : []),
        fetch("/api/enquiries").then(r => r.ok ? r.json() : [])
      ]);

      const results: SearchResult[] = [];
      const query = debouncedQuery.toLowerCase();

      // Search service tickets
      if (tickets.status === 'fulfilled') {
        tickets.value?.forEach((ticket: any) => {
          const matches = 
            ticket.ticketId?.toLowerCase().includes(query) ||
            ticket.description?.toLowerCase().includes(query) ||
            ticket.serviceType?.toLowerCase().includes(query) ||
            ticket.clientId?.toLowerCase().includes(query);
          
          if (matches) {
            results.push({
              id: ticket.id,
              type: 'ticket',
              title: `Ticket #${ticket.ticketId || ticket.id.slice(0, 8)}`,
              subtitle: ticket.serviceType || 'Service Ticket',
              description: ticket.description || 'No description',
              url: `/service-tickets`,
              metadata: { status: ticket.status, priority: ticket.priority }
            });
          }
        });
      }

      // Search active clients
      if (clients.status === 'fulfilled') {
        clients.value?.forEach((client: any) => {
          const matches = 
            client.companyName?.toLowerCase().includes(query) ||
            client.contactPerson?.toLowerCase().includes(query) ||
            client.phone?.toLowerCase().includes(query) ||
            client.email?.toLowerCase().includes(query);
          
          if (matches) {
            results.push({
              id: client.id,
              type: 'client',
              title: client.companyName,
              subtitle: client.contactPerson || 'Client',
              description: `${client.phone || ''} ${client.email || ''}`.trim(),
              url: `/clients`,
              metadata: { billingType: client.billingType }
            });
          }
        });
      }

      // Search service partners (limit results to avoid clutter)
      if (partners.status === 'fulfilled') {
        const partnerMatches = partners.value?.filter((partner: any) => {
          return partner.companyName?.toLowerCase().includes(query) ||
            partner.contactPerson?.toLowerCase().includes(query) ||
            partner.phone?.toLowerCase().includes(query) ||
            partner.city?.toLowerCase().includes(query);
        }).slice(0, 3); // Limit to 3 partner results
        
        partnerMatches?.forEach((partner: any) => {
          results.push({
            id: partner.id,
            type: 'partner',
            title: partner.companyName,
            subtitle: partner.contactPerson || 'Service Partner',
            description: `${partner.city || ''} - ${partner.phone || ''}`.trim(),
            url: `/partners`,
            metadata: { status: partner.status, rating: partner.rating }
          });
        });
      }

      // Search car rentals
      if (rentals.status === 'fulfilled') {
        rentals.value?.forEach((rental: any) => {
          const matches = 
            rental.bookingId?.toLowerCase().includes(query) ||
            rental.customerName?.toLowerCase().includes(query) ||
            rental.companyName?.toLowerCase().includes(query) ||
            rental.vehicleType?.toLowerCase().includes(query);
          
          if (matches) {
            results.push({
              id: rental.id,
              type: 'rental',
              title: `Booking #${rental.bookingId || rental.id.slice(0, 8)}`,
              subtitle: rental.customerName || rental.companyName || 'Car Rental',
              description: `${rental.vehicleType || ''} - ${rental.pickupLocation || ''}`.trim(),
              url: `/car-rentals`,
              metadata: { status: rental.status, vehicleType: rental.vehicleType }
            });
          }
        });
      }

      // Search enquiries
      if (enquiries.status === 'fulfilled') {
        enquiries.value?.forEach((enquiry: any) => {
          const matches = 
            enquiry.companyName?.toLowerCase().includes(query) ||
            enquiry.contactPerson?.toLowerCase().includes(query) ||
            enquiry.phone?.toLowerCase().includes(query) ||
            enquiry.serviceCategory?.toLowerCase().includes(query);
          
          if (matches) {
            results.push({
              id: enquiry.id,
              type: 'enquiry',
              title: enquiry.companyName || 'Enquiry',
              subtitle: enquiry.contactPerson || 'Client Enquiry',
              description: enquiry.serviceCategory || 'Service enquiry',
              url: `/enquiries`,
              metadata: { status: enquiry.status }
            });
          }
        });
      }

      return { results: results.slice(0, 20) }; // Limit to top 20 results
    },
    enabled: debouncedQuery.length >= 2,
  });

  const getIcon = (type: SearchResult['type']) => {
    switch (type) {
      case 'ticket': return Wrench;
      case 'client': return Building;
      case 'partner': return Users;
      case 'rental': return Car;
      case 'enquiry': return FileText;
      case 'billing': return Calendar;
      default: return FileText;
    }
  };

  const getTypeColor = (type: SearchResult['type']) => {
    switch (type) {
      case 'ticket': return 'bg-blue-100 text-blue-800';
      case 'client': return 'bg-green-100 text-green-800';
      case 'partner': return 'bg-purple-100 text-purple-800';
      case 'rental': return 'bg-orange-100 text-orange-800';
      case 'enquiry': return 'bg-yellow-100 text-yellow-800';
      case 'billing': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const handleResultClick = (result: SearchResult) => {
    window.location.href = result.url;
    setIsOpen(false);
    setSearchQuery("");
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <div className={`relative ${className}`}>
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
          <Input
            placeholder={placeholder}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => setIsOpen(true)}
            className="pl-10 cursor-pointer"
            data-testid="global-search-input"
          />
        </div>
      </DialogTrigger>
      
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Search className="h-5 w-5" />
            Global Search
          </DialogTitle>
        </DialogHeader>
        
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
          <Input
            placeholder="Search across all modules..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
            autoFocus
          />
        </div>
        
        <div className="max-h-96 overflow-y-auto">
          {isLoading && debouncedQuery.length >= 2 && (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
            </div>
          )}
          
          {!isLoading && searchData && searchData.results?.length === 0 && debouncedQuery.length >= 2 && (
            <div className="text-center py-8 text-gray-500">
              No results found for "{debouncedQuery}"
            </div>
          )}
          
          {debouncedQuery.length < 2 && (
            <div className="text-center py-8 text-gray-500">
              Type at least 2 characters to search...
            </div>
          )}
          
          <div className="space-y-2">
            {searchData?.results.map((result) => {
              const Icon = getIcon(result.type);
              return (
                <Card 
                  key={`${result.type}-${result.id}`} 
                  className="cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                  onClick={() => handleResultClick(result)}
                >
                  <CardContent className="p-3">
                    <div className="flex items-start gap-3">
                      <div className="p-2 rounded-lg bg-gray-100 dark:bg-gray-700">
                        <Icon className="h-4 w-4 text-gray-600 dark:text-gray-400" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-medium text-gray-900 dark:text-gray-100 truncate">
                            {result.title}
                          </h4>
                          <Badge className={`text-xs ${getTypeColor(result.type)}`}>
                            {result.type}
                          </Badge>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                          {result.subtitle}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-500 overflow-hidden">
                          {result.description}
                        </p>
                      </div>
                      <ExternalLink className="h-4 w-4 text-gray-400" />
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
        
        {searchData && searchData.results && searchData.results.length > 0 && (
          <div className="text-xs text-gray-500 text-center pt-2 border-t">
            Showing {searchData.results.length} results
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
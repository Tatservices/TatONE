import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Search, Plus, Edit, Trash2 } from "lucide-react";
import SimplePartnerForm from "@/components/fresh-partners/simple-partner-form";

interface Partner {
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
  status: string;
  createdAt: string;
  updatedAt: string;
}

export default function FreshPartnersPage() {
  const [partners, setPartners] = useState<Partner[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingPartner, setEditingPartner] = useState<Partner | null>(null);
  const { toast } = useToast();

  // Simple data fetching without complex caching
  const fetchPartners = async () => {
    try {
      console.log('🔄 Fetching partners...');
      const token = localStorage.getItem('tat_access_token');
      console.log('📝 Token exists:', !!token);
      
      const response = await fetch('/api/service-partners', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      console.log('📊 Response status:', response.status);
      
      if (response.ok) {
        const data = await response.json();
        console.log('✅ Partners data received:', data.length, 'partners');
        console.log('🔍 First partner:', data[0]);
        setPartners(data);
      } else {
        const errorText = await response.text();
        console.error('❌ Response error:', response.status, errorText);
        throw new Error(`Failed to fetch partners: ${response.status}`);
      }
    } catch (error) {
      console.error('💥 Error fetching partners:', error);
      toast({
        title: "Error",
        description: "Failed to load partners",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Load data on component mount
  useEffect(() => {
    fetchPartners();
  }, []);

  // Handle delete partner
  const handleDelete = async (id: string) => {
    try {
      const token = localStorage.getItem('tat_access_token');
      const response = await fetch(`/api/service-partners/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        toast({
          title: "Success",
          description: "Partner deleted successfully",
        });
        fetchPartners(); // Refresh list
      } else {
        throw new Error('Failed to delete partner');
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete partner",
        variant: "destructive",
      });
    }
  };

  const handleFormSuccess = () => {
    setShowAddModal(false);
    setShowEditModal(false);
    setEditingPartner(null);
    fetchPartners(); // Refresh list
  };

  // Filter partners based on search
  const filteredPartners = partners.filter(partner =>
    partner.companyName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    partner.contactPerson?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    partner.city?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    partner.phone?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Count partners by status
  const stats = {
    total: partners.length,
    active: partners.filter(p => p.status === 'active').length,
    pending: partners.filter(p => p.status === 'pending').length,
    inactive: partners.filter(p => p.status === 'inactive').length,
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case "active": return "bg-green-100 text-green-800";
      case "inactive": return "bg-red-100 text-red-800";
      case "pending": return "bg-yellow-100 text-yellow-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  console.log('🎯 Current state:', { 
    loading, 
    partnersCount: partners.length, 
    filteredCount: filteredPartners.length, 
    searchQuery 
  });

  if (loading) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Loading Service Partners...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header with exact design */}
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Service Partners Management</h1>
        <p className="text-gray-600 mb-6">Manage your service partner network</p>
        
        {/* Stats Cards - exact design from screenshot */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-blue-600">{stats.total}</div>
              <div className="text-sm text-gray-600">Total Partners</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-green-600">{stats.active}</div>
              <div className="text-sm text-gray-600">Active</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-yellow-600">{stats.pending}</div>
              <div className="text-sm text-gray-600">Pending</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-red-600">{stats.inactive}</div>
              <div className="text-sm text-gray-600">Inactive</div>
            </CardContent>
          </Card>
        </div>

        {/* Search and Actions Bar */}
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search partners by name, category, location..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          
          <div className="flex gap-2">
            <Button 
              onClick={() => fetchPartners()}
              variant="outline"
            >
              🔄 Refresh
            </Button>
            <Button 
              onClick={() => setShowAddModal(true)}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Partner
            </Button>
            <Button variant="outline">
              Export
            </Button>
            <Button variant="outline">
              Import
            </Button>
          </div>
        </div>
      </div>

      {/* Partners Table - exact design from screenshot */}
      <div className="bg-white rounded-lg shadow-sm border">
        <div className="p-4 border-b">
          <div className="grid grid-cols-5 gap-4 text-sm font-medium text-gray-600">
            <div>PARTNER DETAILS</div>
            <div>CONTACT</div>
            <div>SERVICES</div>
            <div>STATUS</div>
            <div>ACTIONS</div>
          </div>
        </div>
        
        <div className="divide-y">
          {filteredPartners.map((partner) => (
            <div key={partner.id} className="p-4 hover:bg-gray-50">
              <div className="grid grid-cols-5 gap-4 items-center">
                {/* Partner Details */}
                <div>
                  <div className="font-medium text-gray-900">{partner.companyName}</div>
                  <div className="text-sm text-gray-600">{partner.city}, {partner.state}</div>
                </div>
                
                {/* Contact */}
                <div>
                  <div className="text-sm text-gray-900">{partner.contactPerson}</div>
                  <div className="text-sm text-gray-600">{partner.phone}</div>
                </div>
                
                {/* Services */}
                <div>
                  {partner.serviceCategories?.map((service, index) => (
                    <Badge key={index} variant="outline" className="text-xs mb-1 mr-1">
                      {service.subCategory}
                    </Badge>
                  ))}
                </div>
                
                {/* Status */}
                <div>
                  <Badge className={getStatusColor(partner.status)}>
                    {partner.status}
                  </Badge>
                </div>
                
                {/* Actions */}
                <div className="flex gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setEditingPartner(partner);
                      setShowEditModal(true);
                    }}
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      if (confirm(`Are you sure you want to delete ${partner.companyName}?`)) {
                        handleDelete(partner.id);
                      }
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
        
        {filteredPartners.length === 0 && (
          <div className="p-8 text-center text-gray-500">
            <div>{searchQuery ? "No partners match your search" : "No partners found"}</div>
            <div className="text-sm mt-2 text-red-500">
              Debug: Total partners: {partners.length}, Filtered: {filteredPartners.length}
            </div>
          </div>
        )}
      </div>

      {/* Add Partner Modal */}
      <Dialog open={showAddModal} onOpenChange={setShowAddModal}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add New Partner</DialogTitle>
          </DialogHeader>
          <SimplePartnerForm 
            onSuccess={handleFormSuccess}
            onCancel={() => setShowAddModal(false)}
          />
        </DialogContent>
      </Dialog>

      {/* Edit Partner Modal */}
      <Dialog open={showEditModal} onOpenChange={setShowEditModal}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Partner</DialogTitle>
          </DialogHeader>
          <SimplePartnerForm 
            initialData={editingPartner}
            onSuccess={handleFormSuccess}
            onCancel={() => setShowEditModal(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { formatDate, getStatusColor } from "@/lib/utils";
import { Enquiry } from "@shared/schema";
import { Eye, Edit, Trash2, Download } from "lucide-react";
import { useIsAdmin } from "@/lib/admin-utils";
import SimpleEnquiryForm from "./simple-enquiry-form";
import { useAuth } from "@/components/auth/SimpleAuthProvider";

export default function EnquiryList() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedEnquiry, setSelectedEnquiry] = useState<Enquiry | null>(null);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const isAdmin = useIsAdmin();


  const { data: enquiries, isLoading } = useQuery<Enquiry[]>({
    queryKey: ["/api/enquiries", searchQuery],
    queryFn: async () => {
      const url = searchQuery ? `/api/enquiries?search=${encodeURIComponent(searchQuery)}` : "/api/enquiries";
      const token = localStorage.getItem('auth-token');
      const response = await fetch(url, {
        headers: token ? { "Authorization": `Bearer ${token}` } : {}
      });
      if (!response.ok) throw new Error("Failed to fetch enquiries");
      return response.json();
    },
  });

  const deleteEnquiryMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/enquiries/${id}`);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Enquiry deleted successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/enquiries"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete enquiry",
        variant: "destructive",
      });
    },
  });

  const convertToClientMutation = useMutation({
    mutationFn: async (enquiry: Enquiry) => {
      const clientData = {
        clientId: enquiry.clientId,
        companyName: enquiry.companyName,
        contactPerson: enquiry.contactPerson,
        email: enquiry.email,
        phone: enquiry.phone,
        billingCycle: "Monthly",
        billingType: "Contract",
        // Auto-select the new client for better UX
        autoSelected: true,
      };
      await apiRequest("POST", "/api/active-clients", clientData);
      await apiRequest("PUT", `/api/enquiries/${enquiry.id}`, { status: "converted" });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Enquiry converted to active client and automatically selected",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/enquiries"] });
      queryClient.invalidateQueries({ queryKey: ["/api/active-clients"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      
      // Navigate to active clients page to show the new client
      setTimeout(() => {
        window.location.href = '/clients';
      }, 1500);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to convert enquiry",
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
        <p>Loading enquiries...</p>
      </div>
    );
  }

  return (
    <div className="tat-card">
      <div className="px-6 py-4 border-b border-gray-200">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
          <h3 className="text-lg font-medium text-gray-900">Enquiries Directory</h3>
          <div className="mt-4 sm:mt-0 flex gap-2">
            <form onSubmit={handleSearch} className="flex">
              <Input
                type="text"
                placeholder="Search enquiries..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="tat-search-input rounded-r-none"
              />
              <Button type="submit" className="tat-btn-primary rounded-l-none">
                <span className="material-icons">search</span>
              </Button>
            </form>
            <Button 
              variant="outline" 
              onClick={() => {
                window.location.href = '/api/enquiries/export';
                toast({
                  title: "Export Started",
                  description: "Downloading enquiries data",
                });
              }}
              data-testid="button-export-enquiries"
            >
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
          </div>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Date</th>
              <th className="px-6 py-3 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Company</th>
              <th className="px-6 py-3 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Contact</th>
              <th className="px-6 py-3 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Services</th>
              <th className="px-6 py-3 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Status</th>
              <th className="px-6 py-3 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {enquiries?.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-8 text-center text-gray-500">
                  No enquiries found. Add your first enquiry to get started.
                </td>
              </tr>
            ) : (
              enquiries?.map((enquiry) => (
                <tr key={enquiry.id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {formatDate(enquiry.date)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">{enquiry.companyName}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{enquiry.contactPerson}</div>
                    <div className="text-sm text-gray-500">{enquiry.phone}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="space-y-1">
                      {Array.isArray(enquiry.serviceCategories) &&
                        enquiry.serviceCategories.slice(0, 2).map((service: any, index: number) => (
                          <Badge key={index} variant="outline" className="mr-1">
                            {service.category}
                          </Badge>
                        ))}
                      {Array.isArray(enquiry.serviceCategories) && enquiry.serviceCategories.length > 2 && (
                        <Badge variant="outline">+{enquiry.serviceCategories.length - 2} more</Badge>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <Badge className={`tat-status-badge ${getStatusColor(enquiry.status)}`}>
                      {enquiry.status.charAt(0).toUpperCase() + enquiry.status.slice(1)}
                    </Badge>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                    <Button 
                      size="sm" 
                      variant="default" 
                      className="text-xs px-3 py-1" 
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setSelectedEnquiry(enquiry);
                        setIsViewDialogOpen(true);
                      }}
                    >
                      View
                    </Button>
                    <Button 
                      size="sm" 
                      variant="secondary" 
                      className="text-xs px-3 py-1" 
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setSelectedEnquiry(enquiry);
                        setIsEditDialogOpen(true);
                      }}
                    >
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-xs px-3 py-1"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setSelectedEnquiry({...enquiry, status: "follow_up"});
                        setIsEditDialogOpen(true);
                      }}
                      disabled={enquiry.status === "converted"}
                    >
                      Follow Up
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-xs px-3 py-1"
                      onClick={() => convertToClientMutation.mutate(enquiry)}
                      disabled={convertToClientMutation.isPending || enquiry.status === "converted"}
                    >
                      Convert
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      className="text-xs px-3 py-1"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        if (window.confirm('Are you sure you want to delete this enquiry? This action cannot be undone.')) {
                          deleteEnquiryMutation.mutate(enquiry.id);
                        }
                      }}
                      disabled={deleteEnquiryMutation.isPending}
                    >
                      Delete
                    </Button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* View Dialog */}
      <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Enquiry Details</DialogTitle>
          </DialogHeader>
          {selectedEnquiry && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-600">Company Name</label>
                  <p className="text-lg font-semibold">{selectedEnquiry.companyName}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600">Contact Person</label>
                  <p className="text-lg">{selectedEnquiry.contactPerson}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600">Email</label>
                  <p className="text-lg">{selectedEnquiry.email}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600">Phone</label>
                  <p className="text-lg">{selectedEnquiry.phone}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600">Date</label>
                  <p className="text-lg">{formatDate(selectedEnquiry.date)}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-600">Status</label>
                  <Badge className={`tat-status-badge ${getStatusColor(selectedEnquiry.status)}`}>
                    {selectedEnquiry.status.charAt(0).toUpperCase() + selectedEnquiry.status.slice(1)}
                  </Badge>
                </div>
              </div>
              
              {selectedEnquiry.address && (
                <div>
                  <label className="text-sm font-medium text-gray-600">Address</label>
                  <p className="text-lg">{selectedEnquiry.address}</p>
                  {selectedEnquiry.city && selectedEnquiry.state && (
                    <p className="text-lg">{selectedEnquiry.city}, {selectedEnquiry.state} {selectedEnquiry.pinCode}</p>
                  )}
                </div>
              )}
              
              {selectedEnquiry.expectedBudget && (
                <div>
                  <label className="text-sm font-medium text-gray-600">Expected Budget</label>
                  <p className="text-lg">₹{selectedEnquiry.expectedBudget}</p>
                </div>
              )}
              
              <div>
                <label className="text-sm font-medium text-gray-600">Service Categories</label>
                <div className="space-y-2">
                  {Array.isArray(selectedEnquiry.serviceCategories) &&
                    selectedEnquiry.serviceCategories.map((service: any, index: number) => (
                      <div key={index} className="p-2 bg-gray-50 rounded">
                        <p className="font-medium">{service.category}</p>
                        <p className="text-sm text-gray-600">{service.subCategory}</p>
                      </div>
                    ))}
                </div>
              </div>
              
              {selectedEnquiry.requirements && (
                <div>
                  <label className="text-sm font-medium text-gray-600">Requirements</label>
                  <p className="text-lg whitespace-pre-wrap">{selectedEnquiry.requirements}</p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Enquiry</DialogTitle>
          </DialogHeader>
          {selectedEnquiry && (
            <SimpleEnquiryForm 
              enquiry={selectedEnquiry} 
              onSuccess={() => {
                setIsEditDialogOpen(false);
                setSelectedEnquiry(null);
              }} 
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

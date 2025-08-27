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
import { Eye, Edit, Trash2, Download, MoreHorizontal, Calendar, UserCheck } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useIsAdmin } from "@/lib/admin-utils";
import SimpleEnquiryForm from "./simple-enquiry-form";
import { useAuth } from "@/components/auth/SimpleAuthProvider";

export default function EnquiryList() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedEnquiry, setSelectedEnquiry] = useState<Enquiry | null>(null);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isFollowUpDialogOpen, setIsFollowUpDialogOpen] = useState(false);
  const [followUpDate, setFollowUpDate] = useState("");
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
        // Don't pass clientId - let server generate a unique one
        companyName: enquiry.companyName,
        contactPerson: enquiry.contactPerson,
        email: enquiry.email,
        phone: enquiry.phone,
        billingCycle: "Monthly",
        billingType: "Contract",
        autoSelected: true,
      };
      // Create active client
      await apiRequest("POST", "/api/active-clients", clientData);
      // Delete enquiry from enquiries list (move to active clients)
      await apiRequest("DELETE", `/api/enquiries/${enquiry.id}`);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Enquiry converted to active client and moved from enquiries",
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

  const followUpMutation = useMutation({
    mutationFn: async (data: { enquiryId: string; followUpDate: string }) => {
      await apiRequest("PUT", `/api/enquiries/${data.enquiryId}`, {
        status: "follow_up",
        followUpDate: data.followUpDate
      });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Follow-up scheduled successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/enquiries"] });
      setIsFollowUpDialogOpen(false);
      setFollowUpDate("");
      setSelectedEnquiry(null);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to schedule follow-up",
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
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0" title="More actions">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onClick={() => {
                            setSelectedEnquiry(enquiry);
                            setIsViewDialogOpen(true);
                          }}
                          title="View enquiry details"
                        >
                          <Eye className="mr-2 h-4 w-4" />
                          View Details
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => {
                            setSelectedEnquiry(enquiry);
                            setIsEditDialogOpen(true);
                          }}
                          title="Edit enquiry information"
                        >
                          <Edit className="mr-2 h-4 w-4" />
                          Edit Enquiry
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() => {
                            setSelectedEnquiry(enquiry);
                            setFollowUpDate(enquiry.followUpDate || "");
                            setIsFollowUpDialogOpen(true);
                          }}
                          disabled={enquiry.status === "converted"}
                          title="Schedule a follow-up call"
                        >
                          <Calendar className="mr-2 h-4 w-4" />
                          Schedule Follow-up
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => {
                            if (window.confirm('Are you sure you want to convert this enquiry to an active client? The enquiry will be moved to the Active Clients section.')) {
                              convertToClientMutation.mutate(enquiry);
                            }
                          }}
                          disabled={convertToClientMutation.isPending || enquiry.status === "converted"}
                          title="Convert to active client"
                        >
                          <UserCheck className="mr-2 h-4 w-4" />
                          Convert to Client
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() => {
                            if (window.confirm('Are you sure you want to delete this enquiry? This action cannot be undone.')) {
                              deleteEnquiryMutation.mutate(enquiry.id);
                            }
                          }}
                          disabled={deleteEnquiryMutation.isPending}
                          className="text-red-600"
                          title="Delete enquiry permanently"
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Delete Enquiry
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* View Dialog */}
      <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
        <DialogContent 
          className="sm:max-w-2xl w-[min(92vw,680px)] max-h-[80vh] overflow-y-auto rounded-2xl
                     border-0 shadow-2xl z-[70] bg-white dark:bg-neutral-900"
          aria-describedby={undefined}
        >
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
        <DialogContent 
          className="sm:max-w-4xl w-[min(92vw,920px)] max-h-[80vh] overflow-y-auto rounded-2xl
                     border-0 shadow-2xl z-[70] bg-white dark:bg-neutral-900"
          aria-describedby={undefined}
        >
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

      {/* Follow-up Dialog */}
      <Dialog open={isFollowUpDialogOpen} onOpenChange={setIsFollowUpDialogOpen}>
        <DialogContent 
          className="sm:max-w-md w-[min(92vw,480px)] max-h-[80vh] overflow-y-auto rounded-2xl
                     border-0 shadow-2xl z-[70] bg-white dark:bg-neutral-900"
          aria-describedby={undefined}
        >
          <DialogHeader>
            <DialogTitle>Schedule Follow-up</DialogTitle>
          </DialogHeader>
          {selectedEnquiry && (
            <div className="space-y-4">
              <div>
                <p className="text-sm text-gray-600 mb-2">
                  Scheduling follow-up for: <strong>{selectedEnquiry.companyName}</strong>
                </p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700">Follow-up Date</label>
                <Input
                  type="date"
                  value={followUpDate}
                  onChange={(e) => setFollowUpDate(e.target.value)}
                  min={new Date().toISOString().split('T')[0]}
                  className="mt-1"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setIsFollowUpDialogOpen(false);
                    setFollowUpDate("");
                    setSelectedEnquiry(null);
                  }}
                >
                  Cancel
                </Button>
                <Button
                  onClick={() => {
                    if (!followUpDate) {
                      toast({
                        title: "Error",
                        description: "Please select a follow-up date",
                        variant: "destructive",
                      });
                      return;
                    }
                    followUpMutation.mutate({ 
                      enquiryId: selectedEnquiry.id, 
                      followUpDate 
                    });
                  }}
                  disabled={followUpMutation.isPending}
                >
                  {followUpMutation.isPending ? "Scheduling..." : "Schedule Follow-up"}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

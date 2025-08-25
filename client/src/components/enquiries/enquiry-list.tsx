import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { formatDate, getStatusColor } from "@/lib/utils";
import { Enquiry } from "@shared/schema";

export default function EnquiryList() {
  const [searchQuery, setSearchQuery] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: enquiries, isLoading } = useQuery<Enquiry[]>({
    queryKey: ["/api/enquiries", searchQuery],
    queryFn: async () => {
      const url = searchQuery ? `/api/enquiries?search=${encodeURIComponent(searchQuery)}` : "/api/enquiries";
      const response = await fetch(url);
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
      };
      await apiRequest("POST", "/api/active-clients", clientData);
      await apiRequest("PUT", `/api/enquiries/${enquiry.id}`, { status: "converted" });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Enquiry converted to active client",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/enquiries"] });
      queryClient.invalidateQueries({ queryKey: ["/api/active-clients"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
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
          <div className="mt-4 sm:mt-0">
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
                    <div className="text-sm text-gray-500">{enquiry.email}</div>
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
                      variant="outline" 
                      className="text-xs px-2" 
                      title="Edit"
                      onClick={() => alert(`Edit functionality for ${enquiry.companyName} will be implemented soon!`)}
                    >
                      <span className="material-icons text-sm">edit</span>
                    </Button>
                    <Button
                      size="sm"
                      className="tat-btn-success text-xs px-2"
                      onClick={() => convertToClientMutation.mutate(enquiry)}
                      disabled={convertToClientMutation.isPending || enquiry.status === "converted"}
                      title="Convert to Client"
                    >
                      <span className="material-icons text-sm">person_add</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => deleteEnquiryMutation.mutate(enquiry.id)}
                      disabled={deleteEnquiryMutation.isPending}
                      className="text-xs px-2"
                      title="Delete"
                    >
                      <span className="material-icons text-sm">delete</span>
                    </Button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

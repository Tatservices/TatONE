import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { vendorAssignmentSchema, type VendorAssignmentData } from "@shared/schema";

interface VendorAssignmentFormProps {
  bookingId: string;
  onSuccess?: () => void;
}

export default function VendorAssignmentForm({ bookingId, onSuccess }: VendorAssignmentFormProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [assignmentType, setAssignmentType] = useState<"vendor" | "driver">("vendor");

  const { data: vendors = [] } = useQuery({
    queryKey: ["/api/service-partners"],
    queryFn: async () => {
      const response = await fetch("/api/service-partners");
      return response.json();
    },
  });

  // Mock driver data - replace with actual API
  const availableDrivers = [
    { id: "1", name: "Ramesh Kumar", phone: "+91 9876543210", vehicle: "Swift (KA-01-AB-1234)" },
    { id: "2", name: "Suresh Sharma", phone: "+91 9876543211", vehicle: "Dzire (KA-02-CD-5678)" },
    { id: "3", name: "Mahesh Gupta", phone: "+91 9876543212", vehicle: "Innova (KA-03-EF-9012)" },
  ];

  const form = useForm<VendorAssignmentData>({
    resolver: zodResolver(vendorAssignmentSchema),
    defaultValues: {
      assignedVendorId: "",
      vendorAssignedBy: "",
      notes: "",
    },
  });

  const assignVendorMutation = useMutation({
    mutationFn: async (data: VendorAssignmentData) => {
      const response = await apiRequest("POST", `/api/car-rentals/${bookingId}/assign-vendor`, data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Vendor assigned successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/car-rentals"] });
      onSuccess?.();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to assign vendor",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: VendorAssignmentData) => {
    assignVendorMutation.mutate(data);
  };

  const activeVendors = vendors.filter((vendor: any) => vendor.status === "active");

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="assignedVendorId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Select Vendor</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a vendor" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {activeVendors.map((vendor: any) => (
                    <SelectItem key={vendor.id} value={vendor.id}>
                      <div className="flex flex-col">
                        <span className="font-medium">{vendor.companyName}</span>
                        <span className="text-sm text-gray-500">
                          {vendor.contactPerson} • {vendor.phoneNumber}
                        </span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="vendorAssignedBy"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Assigned By</FormLabel>
              <FormControl>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select who assigned" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">Admin</SelectItem>
                    <SelectItem value="manager">Manager</SelectItem>
                    <SelectItem value="operator">Operator</SelectItem>
                  </SelectContent>
                </Select>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="notes"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Notes (Optional)</FormLabel>
              <FormControl>
                <Textarea
                  {...field}
                  placeholder="Any special instructions for the vendor..."
                  rows={3}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex gap-2">
          <Button
            type="submit"
            disabled={assignVendorMutation.isPending}
            className="flex-1"
          >
            {assignVendorMutation.isPending ? "Assigning..." : "Assign Vendor"}
          </Button>
        </div>
      </form>
    </Form>
  );
}
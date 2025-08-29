import { useState } from "react";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { SERVICE_CATEGORIES, ServiceCategory } from "@/types";
import { ServicePartner } from "@shared/schema";

const partnerSchema = z.object({
  companyName: z.string().min(1, "Company name is required"),
  contactPerson: z.string().min(1, "Contact person is required"),
  email: z.string().email("Invalid email").optional().or(z.literal("")),
  phone: z.string().min(1, "Phone is required"),
  city: z.string().min(1, "City is required"),
  state: z.string().min(1, "State is required"),
  pinCode: z.string().min(1, "PIN Code is required"),
  serviceCategories: z.array(z.object({
    category: z.string(),
    subCategory: z.string(),
  })).min(1, "At least one service category is required"),
  rateCardReceived: z.boolean().default(false),
  status: z.enum(["active", "inactive", "pending"]).default("active"),
  rating: z.string().optional(),
});

type PartnerFormData = z.infer<typeof partnerSchema>;

interface PartnerFormProps {
  initialData?: ServicePartner;
  onSuccess?: () => void;
}

export default function PartnerForm({ initialData, onSuccess }: PartnerFormProps) {
  // Debug logging
  console.log("🔍 SERVICE_CATEGORIES:", SERVICE_CATEGORIES);
  console.log("🔍 initialData:", initialData);
  console.log("🔍 initialData?.serviceCategories:", initialData?.serviceCategories);
  
  const initialCategories = initialData?.serviceCategories && Array.isArray(initialData.serviceCategories) && initialData.serviceCategories.length > 0 
    ? initialData.serviceCategories as ServiceCategory[]
    : [{ category: "", subCategory: "" }];

  console.log("🔍 initialCategories:", initialCategories);
  const [serviceCategories, setServiceCategories] = useState<ServiceCategory[]>(initialCategories);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<PartnerFormData>({
    resolver: zodResolver(partnerSchema),
    defaultValues: {
      companyName: initialData?.companyName || "",
      contactPerson: initialData?.contactPerson || "",
      email: initialData?.email || "",
      phone: initialData?.phone || "",
      city: initialData?.city || "",
      state: initialData?.state || "",
      pinCode: initialData?.pinCode || "",
      rateCardReceived: initialData?.rateCardReceived || false,
      status: (initialData?.status as "active" | "inactive" | "pending") || "active",
      rating: initialData?.rating?.toString() || "",
      serviceCategories: initialCategories,
    },
  });

  const savePartnerMutation = useMutation({
    mutationFn: async (data: PartnerFormData) => {
      if (initialData?.id) {
        // Update existing partner
        const response = await apiRequest("PUT", `/api/service-partners/${initialData.id}`, data);
        return response.json();
      } else {
        // Create new partner
        const response = await apiRequest("POST", "/api/service-partners", data);
        return response.json();
      }
    },
    onSuccess: () => {
      const isEdit = !!initialData?.id;
      toast({
        title: "Success",
        description: `Service partner ${isEdit ? 'updated' : 'created'} successfully`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/service-partners"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      
      if (!isEdit) {
        form.reset();
        setServiceCategories([{ category: "", subCategory: "" }]);
      }
      
      if (onSuccess) {
        onSuccess();
      }
    },
    onError: (error) => {
      const isEdit = !!initialData?.id;
      toast({
        title: "Error",
        description: `Failed to ${isEdit ? 'update' : 'create'} service partner`,
        variant: "destructive",
      });
      console.error(`Error ${isEdit ? 'updating' : 'creating'} partner:`, error);
    },
  });

  const addServiceCategory = () => {
    const newCategories = [...serviceCategories, { category: "", subCategory: "" }];
    setServiceCategories(newCategories);
    form.setValue("serviceCategories", newCategories);
    // Force re-render to ensure dropdown loads properly
    setTimeout(() => {
      form.trigger("serviceCategories");
    }, 100);
  };

  const removeServiceCategory = (index: number) => {
    if (serviceCategories.length > 1) {
      const newCategories = serviceCategories.filter((_, i) => i !== index);
      setServiceCategories(newCategories);
      form.setValue("serviceCategories", newCategories);
    }
  };

  const updateServiceCategory = (index: number, field: 'category' | 'subCategory', value: string) => {
    const newCategories = [...serviceCategories];
    const updatedCategory = { ...newCategories[index], [field]: value };
    if (field === 'category') {
      updatedCategory.subCategory = "";
    }
    newCategories[index] = updatedCategory as ServiceCategory;
    setServiceCategories(newCategories);
    form.setValue("serviceCategories", newCategories);
  };

  const onSubmit = (data: PartnerFormData) => {
    const validCategories = serviceCategories.filter((sc): sc is ServiceCategory => 
      Boolean(sc.category && sc.subCategory)
    );
    if (validCategories.length === 0) {
      toast({
        title: "Error",
        description: "Please select at least one complete service category",
        variant: "destructive",
      });
      return;
    }
    
    savePartnerMutation.mutate({
      ...data,
      serviceCategories: validCategories,
    });
  };


  return (
    <div className="tat-card p-6 max-w-4xl mx-auto">
      <h3 className="text-lg font-medium text-gray-900 mb-6">
        {initialData ? 'Edit Service Partner' : 'Add New Service Partner'}
      </h3>
      
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <FormField
              control={form.control}
              name="companyName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Company Name *</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter company name" className="tat-form-input" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="contactPerson"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Contact Person *</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter contact person name" className="tat-form-input" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="phone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Phone *</FormLabel>
                  <FormControl>
                    <Input type="tel" placeholder="Enter phone number" className="tat-form-input" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input type="email" placeholder="Enter email address" className="tat-form-input" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="bg-gray-50 rounded-lg p-4">
            <h4 className="text-lg font-medium text-gray-900 mb-4">Location Details</h4>
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="city"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>City *</FormLabel>
                      <FormControl>
                        <Input className="tat-form-input" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="state"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>State *</FormLabel>
                      <FormControl>
                        <Input className="tat-form-input" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="pinCode"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>PIN Code</FormLabel>
                      <FormControl>
                        <Input pattern="[0-9]{6}" className="tat-form-input" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>
          </div>

          {/* Service Categories Section */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h4 className="text-lg font-medium text-gray-900 mb-4">Service Categories</h4>
            <div className="space-y-4">
              {serviceCategories.map((serviceCategory, index) => (
                <div key={index} className="border border-gray-200 rounded-lg p-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <Label className="block text-sm font-medium text-gray-700 mb-2">Service Category</Label>
                      <Select
                        value={serviceCategory.category || ""}
                        onValueChange={(value) => updateServiceCategory(index, 'category', value)}
                        key={`category-${index}`}
                      >
                        <SelectTrigger className="tat-form-input">
                          <SelectValue placeholder="Select Category" />
                        </SelectTrigger>
                        <SelectContent>
                          {SERVICE_CATEGORIES && Object.keys(SERVICE_CATEGORIES).map((category) => (
                            <SelectItem key={category} value={category}>
                              {category}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="block text-sm font-medium text-gray-700 mb-2">Sub Category</Label>
                      <Select
                        value={serviceCategory.subCategory || ""}
                        onValueChange={(value) => updateServiceCategory(index, 'subCategory', value)}
                        disabled={!serviceCategory.category}
                        key={`subcategory-${index}-${serviceCategory.category}`}
                      >
                        <SelectTrigger className="tat-form-input">
                          <SelectValue placeholder="Select Sub Category" />
                        </SelectTrigger>
                        <SelectContent>
                          {serviceCategory.category &&
                            SERVICE_CATEGORIES[serviceCategory.category as keyof typeof SERVICE_CATEGORIES]?.map((subCategory) => (
                              <SelectItem key={subCategory} value={subCategory}>
                                {subCategory}
                              </SelectItem>
                            ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex items-end">
                      <Button
                        type="button"
                        variant="destructive"
                        onClick={() => removeServiceCategory(index)}
                        disabled={serviceCategories.length === 1}
                      >
                        Remove
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <Button
              type="button"
              onClick={addServiceCategory}
              className="mt-4 flex items-center tat-btn-success"
            >
              + Add Service Category
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <FormField
              control={form.control}
              name="rateCardReceived"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base">Rate Card Received</FormLabel>
                    <div className="text-sm text-muted-foreground">
                      Has the vendor provided their rate card?
                    </div>
                  </div>
                  <FormControl>
                    <input
                      type="checkbox"
                      checked={field.value}
                      onChange={(e) => field.onChange(e.target.checked)}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                  </FormControl>
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="status"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Status</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger className="tat-form-input">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                      <SelectItem value="pending">Pending</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="rating"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Rating (1-5)</FormLabel>
                  <FormControl>
                    <Input type="number" min="1" max="5" step="0.1" className="tat-form-input" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>


          <div className="flex justify-end space-x-4">
            <Button type="button" variant="outline" onClick={() => form.reset()}>
              Reset
            </Button>
            <Button 
              type="submit" 
              className="tat-btn-primary"
              disabled={savePartnerMutation.isPending}
            >
              {savePartnerMutation.isPending 
                ? (initialData ? "Updating..." : "Creating...") 
                : (initialData ? "Update Partner" : "Create Partner")}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
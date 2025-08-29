import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Plus, Minus } from "lucide-react";

const SERVICE_CATEGORIES = {
  "Facility Management": ["Housekeeping", "Security", "Maintenance", "Landscaping"],
  "Corporate Transportation Services": ["Car Rental", "Bus Services", "Airport Pickup", "Executive Transport"],
  "Food Services": ["Catering", "Canteen Management", "Event Catering"],
  "IT Services": ["Hardware Support", "Software Support", "Network Management"],
  "Administrative Services": ["Document Management", "Reception Services", "Mail Services"],
};

const tatPartnerSchema = z.object({
  companyName: z.string().min(1, "Company name is required"),
  contactPerson: z.string().min(1, "Contact person is required"),
  email: z.string().email("Invalid email").optional().or(z.literal("")),
  phone: z.string().min(10, "Phone number must be at least 10 digits"),
  city: z.string().min(1, "City is required"),
  state: z.string().min(1, "State is required"),
  pinCode: z.string().min(6, "PIN code must be at least 6 digits"),
  serviceCategories: z.array(z.object({
    category: z.string().min(1, "Category is required"),
    subCategory: z.string().min(1, "Sub-category is required"),
  })).min(1, "At least one service category is required"),
  rateCardReceived: z.boolean().default(false),
  status: z.enum(["active", "inactive", "pending"]).default("active"),
  rating: z.string().optional(),
});

type TatPartnerFormData = z.infer<typeof tatPartnerSchema>;

interface TatPartnerFormProps {
  initialData?: any;
  onSuccess?: () => void;
}

export default function TatPartnerForm({ initialData, onSuccess }: TatPartnerFormProps) {
  const initialCategories = initialData?.serviceCategories && Array.isArray(initialData.serviceCategories) && initialData.serviceCategories.length > 0 
    ? initialData.serviceCategories 
    : [{ category: "", subCategory: "" }];
  
  const [serviceCategories, setServiceCategories] = useState(initialCategories);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<TatPartnerFormData>({
    resolver: zodResolver(tatPartnerSchema),
    defaultValues: {
      companyName: initialData?.companyName || "",
      contactPerson: initialData?.contactPerson || "",
      email: initialData?.email || "",
      phone: initialData?.phone || "",
      city: initialData?.city || "",
      state: initialData?.state || "",
      pinCode: initialData?.pinCode || "",
      rateCardReceived: initialData?.rateCardReceived || false,
      status: initialData?.status || "active",
      rating: initialData?.rating?.toString() || "",
      serviceCategories: initialCategories,
    },
  });

  const savePartnerMutation = useMutation({
    mutationFn: async (data: TatPartnerFormData) => {
      const cleanData = {
        ...data,
        email: data.email || null,
        rating: data.rating ? parseFloat(data.rating) : null,
      };

      if (initialData?.id) {
        const response = await apiRequest("PUT", `/api/service-partners/${initialData.id}`, cleanData);
        return response.json();
      } else {
        const response = await apiRequest("POST", "/api/service-partners", cleanData);
        return response.json();
      }
    },
    onSuccess: () => {
      const isEdit = !!initialData?.id;
      toast({
        title: "Success",
        description: `TAT Partner ${isEdit ? 'updated' : 'created'} successfully`,
      });
      
      // Force cache refresh
      queryClient.invalidateQueries({ queryKey: ["/api/service-partners"] });
      queryClient.refetchQueries({ queryKey: ["/api/service-partners"] });
      queryClient.removeQueries({ queryKey: ["/api/service-partners"] });
      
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
        description: `Failed to ${isEdit ? 'update' : 'create'} TAT Partner`,
        variant: "destructive",
      });
      console.error(`Error ${isEdit ? 'updating' : 'creating'} partner:`, error);
    },
  });

  const addServiceCategory = () => {
    const newCategories = [...serviceCategories, { category: "", subCategory: "" }];
    setServiceCategories(newCategories);
    form.setValue("serviceCategories", newCategories);
  };

  const removeServiceCategory = (index: number) => {
    if (serviceCategories.length > 1) {
      const newCategories = serviceCategories.filter((_: any, i: number) => i !== index);
      setServiceCategories(newCategories);
      form.setValue("serviceCategories", newCategories);
    }
  };

  const updateServiceCategory = (index: number, field: string, value: string) => {
    const newCategories = [...serviceCategories];
    newCategories[index] = { ...newCategories[index], [field]: value };
    
    if (field === "category") {
      newCategories[index].subCategory = "";
    }
    
    setServiceCategories(newCategories);
    form.setValue("serviceCategories", newCategories);
  };

  const onSubmit = (data: TatPartnerFormData) => {
    savePartnerMutation.mutate(data);
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        {/* Company Information */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="companyName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Company Name *</FormLabel>
                <FormControl>
                  <Input {...field} placeholder="Enter company name" />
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
                  <Input {...field} placeholder="Enter contact person name" />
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
                  <Input {...field} placeholder="Enter phone number" />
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
                  <Input {...field} placeholder="Enter email address" type="email" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {/* Location Information */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <FormField
            control={form.control}
            name="city"
            render={({ field }) => (
              <FormItem>
                <FormLabel>City *</FormLabel>
                <FormControl>
                  <Input {...field} placeholder="Enter city" />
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
                  <Input {...field} placeholder="Enter state" />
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
                <FormLabel>PIN Code *</FormLabel>
                <FormControl>
                  <Input {...field} placeholder="Enter PIN code" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {/* Service Categories */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-medium">Service Categories *</h3>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={addServiceCategory}
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Category
            </Button>
          </div>
          
          {serviceCategories.map((serviceCategory: any, index: number) => (
            <div key={index} className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 border rounded-lg">
              <div className="space-y-2">
                <label className="text-sm font-medium">Category</label>
                <Select
                  value={serviceCategory.category}
                  onValueChange={(value) => updateServiceCategory(index, "category", value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.keys(SERVICE_CATEGORIES).map((category) => (
                      <SelectItem key={category} value={category}>
                        {category}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-medium">Sub-Category</label>
                <div className="flex gap-2">
                  <Select
                    value={serviceCategory.subCategory}
                    onValueChange={(value) => updateServiceCategory(index, "subCategory", value)}
                    disabled={!serviceCategory.category}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select sub-category" />
                    </SelectTrigger>
                    <SelectContent>
                      {serviceCategory.category && 
                        SERVICE_CATEGORIES[serviceCategory.category as keyof typeof SERVICE_CATEGORIES]?.map((subCategory) => (
                          <SelectItem key={subCategory} value={subCategory}>
                            {subCategory}
                          </SelectItem>
                        ))
                      }
                    </SelectContent>
                  </Select>
                  
                  {serviceCategories.length > 1 && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => removeServiceCategory(index)}
                    >
                      <Minus className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Additional Information */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <FormField
            control={form.control}
            name="status"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Status</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select status" />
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
                  <Input {...field} placeholder="Enter rating" type="number" min="1" max="5" step="0.1" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          
          <FormField
            control={form.control}
            name="rateCardReceived"
            render={({ field }) => (
              <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                <div className="space-y-0.5">
                  <FormLabel className="text-base">Rate Card Received</FormLabel>
                  <div className="text-sm text-muted-foreground">
                    Has the rate card been received?
                  </div>
                </div>
                <FormControl>
                  <Switch
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                </FormControl>
              </FormItem>
            )}
          />
        </div>

        {/* Submit Button */}
        <div className="flex justify-end space-x-4">
          <Button
            type="submit"
            disabled={savePartnerMutation.isPending}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            {savePartnerMutation.isPending 
              ? "Saving..." 
              : (initialData?.id ? "Update Partner" : "Create Partner")
            }
          </Button>
        </div>
      </form>
    </Form>
  );
}
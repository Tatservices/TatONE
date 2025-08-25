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
  address: z.string().optional(),
  city: z.string().min(1, "City is required"),
  state: z.string().min(1, "State is required"),
  pinCode: z.string().optional(),
  serviceCategories: z.array(z.object({
    category: z.string(),
    subCategory: z.string(),
  })).min(1, "At least one service category is required"),
  status: z.enum(["active", "inactive", "pending"]).default("active"),
  rating: z.string().optional(),
  notes: z.string().optional(),
});

type PartnerFormData = z.infer<typeof partnerSchema>;

export default function PartnerForm() {
  const [serviceCategories, setServiceCategories] = useState<ServiceCategory[]>([
    { category: "", subCategory: "" }
  ]);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch partners data for KPI cards
  const { data: partners, isLoading } = useQuery<ServicePartner[]>({
    queryKey: ["/api/service-partners"],
    queryFn: async () => {
      const response = await fetch("/api/service-partners");
      if (!response.ok) throw new Error("Failed to fetch service partners");
      return response.json();
    },
  });

  const form = useForm<PartnerFormData>({
    resolver: zodResolver(partnerSchema),
    defaultValues: {
      status: "active",
      serviceCategories: [{ category: "", subCategory: "" }],
    },
  });

  const createPartnerMutation = useMutation({
    mutationFn: async (data: PartnerFormData) => {
      const response = await apiRequest("POST", "/api/service-partners", data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Service partner created successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/service-partners"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      form.reset();
      setServiceCategories([{ category: "", subCategory: "" }]);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to create service partner",
        variant: "destructive",
      });
      console.error("Error creating partner:", error);
    },
  });

  const addServiceCategory = () => {
    const newCategories = [...serviceCategories, { category: "", subCategory: "" }];
    setServiceCategories(newCategories);
    form.setValue("serviceCategories", newCategories);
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
    newCategories[index] = { ...newCategories[index], [field]: value };
    if (field === 'category') {
      newCategories[index].subCategory = "";
    }
    setServiceCategories(newCategories);
    form.setValue("serviceCategories", newCategories);
  };

  const onSubmit = (data: PartnerFormData) => {
    const validCategories = serviceCategories.filter(sc => sc.category && sc.subCategory);
    if (validCategories.length === 0) {
      toast({
        title: "Error",
        description: "Please select at least one complete service category",
        variant: "destructive",
      });
      return;
    }
    
    createPartnerMutation.mutate({
      ...data,
      serviceCategories: validCategories,
    });
  };

  // Calculate KPI values
  const activePartners = partners?.filter(p => p.status === 'active')?.length || 0;
  const pendingPartners = partners?.filter(p => p.status === 'pending')?.length || 0;
  const inactivePartners = partners?.filter(p => p.status === 'inactive')?.length || 0;
  const totalPartners = partners?.length || 0;

  return (
    <div className="tat-card p-6 max-w-4xl mx-auto">
      <h3 className="text-lg font-medium text-gray-900 mb-6">Add New Service Partner</h3>
      
      {/* KPI Cards at the top of the form */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8" data-testid="kpi-cards">
        <div className="bg-white rounded-2xl shadow-lg p-4 border-none" data-testid="card-total-partners">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Partners</p>
              <p className="text-2xl font-bold text-gray-900">{totalPartners}</p>
            </div>
            <div className="p-3 bg-blue-100 rounded-full">
              <span className="material-icons text-blue-600">business</span>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-2xl shadow-lg p-4 border-none" data-testid="card-active-partners">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Active</p>
              <p className="text-2xl font-bold text-green-600">{activePartners}</p>
            </div>
            <div className="p-3 bg-green-100 rounded-full">
              <span className="material-icons text-green-600">check_circle</span>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-2xl shadow-lg p-4 border-none" data-testid="card-pending-partners">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Pending</p>
              <p className="text-2xl font-bold text-orange-600">{pendingPartners}</p>
            </div>
            <div className="p-3 bg-orange-100 rounded-full">
              <span className="material-icons text-orange-600">pending</span>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-2xl shadow-lg p-4 border-none" data-testid="card-inactive-partners">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Inactive</p>
              <p className="text-2xl font-bold text-red-600">{inactivePartners}</p>
            </div>
            <div className="p-3 bg-red-100 rounded-full">
              <span className="material-icons text-red-600">cancel</span>
            </div>
          </div>
        </div>
      </div>
      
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
            <h4 className="text-lg font-medium text-gray-900 mb-4">Address Details</h4>
            <div className="space-y-4">
              <FormField
                control={form.control}
                name="address"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Address</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Complete address..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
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
                        value={serviceCategory.category}
                        onValueChange={(value) => updateServiceCategory(index, 'category', value)}
                      >
                        <SelectTrigger className="tat-form-input">
                          <SelectValue placeholder="Select Category" />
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
                    <div>
                      <Label className="block text-sm font-medium text-gray-700 mb-2">Sub Category</Label>
                      <Select
                        value={serviceCategory.subCategory}
                        onValueChange={(value) => updateServiceCategory(index, 'subCategory', value)}
                        disabled={!serviceCategory.category}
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
              Service Category
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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

          <FormField
            control={form.control}
            name="notes"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Notes</FormLabel>
                <FormControl>
                  <Textarea rows={3} placeholder="Additional notes about the partner..." {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="flex justify-end space-x-4">
            <Button type="button" variant="outline" onClick={() => form.reset()}>
              Reset
            </Button>
            <Button 
              type="submit" 
              className="tat-btn-primary"
              disabled={createPartnerMutation.isPending}
            >
              {createPartnerMutation.isPending ? "Creating..." : "Create Partner"}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
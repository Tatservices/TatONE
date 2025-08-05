import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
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
import { SERVICE_CATEGORIES, ENQUIRY_MODES, ENQUIRY_STATUSES, ServiceCategory } from "@/types";

const enquirySchema = z.object({
  clientId: z.string().optional(),
  date: z.string().min(1, "Date is required"),
  companyName: z.string().min(1, "Company name is required"),
  contactPerson: z.string().min(1, "Contact person is required"),
  email: z.string().email("Invalid email").optional().or(z.literal("")),
  phone: z.string().min(1, "Phone is required"),
  enquiryMode: z.enum(ENQUIRY_MODES),
  address: z.string().optional(),
  state: z.string().optional(),
  city: z.string().optional(),
  pinCode: z.string().optional(),
  expectedBudget: z.string().optional(),
  serviceCategories: z.array(z.object({
    category: z.string(),
    subCategory: z.string(),
  })).min(1, "At least one service category is required"),
  requirements: z.string().optional(),
  status: z.enum(ENQUIRY_STATUSES).default("pending"),
  followUpDate: z.string().optional(),
});

type EnquiryFormData = z.infer<typeof enquirySchema>;

export default function EnquiryForm() {
  const [serviceCategories, setServiceCategories] = useState<ServiceCategory[]>([
    { category: "", subCategory: "" }
  ]);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<EnquiryFormData>({
    resolver: zodResolver(enquirySchema),
    defaultValues: {
      clientId: "",
      date: new Date().toISOString().split('T')[0],
      companyName: "",
      contactPerson: "",
      phone: "",
      email: "",
      address: "",
      state: "",
      city: "",
      pinCode: "",
      expectedBudget: "",
      requirements: "",
      status: "pending",
      serviceCategories: [{ category: "", subCategory: "" }],
    },
  });

  const createEnquiryMutation = useMutation({
    mutationFn: async (data: EnquiryFormData) => {
      const response = await apiRequest("POST", "/api/enquiries", data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Enquiry created successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/enquiries"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      form.reset();
      setServiceCategories([{ category: "", subCategory: "" }]);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to create enquiry",
        variant: "destructive",
      });
      console.error("Error creating enquiry:", error);
    },
  });

  const addServiceCategory = () => {
    const updated = [...serviceCategories, { category: "", subCategory: "" }];
    setServiceCategories(updated);
    form.setValue("serviceCategories", updated);
  };

  const removeServiceCategory = (index: number) => {
    if (serviceCategories.length > 1) {
      const updated = serviceCategories.filter((_, i) => i !== index);
      setServiceCategories(updated);
      form.setValue("serviceCategories", updated);
    }
  };

  const updateServiceCategory = (index: number, field: keyof ServiceCategory, value: string) => {
    const updated = [...serviceCategories];
    updated[index] = { ...updated[index], [field]: value };
    setServiceCategories(updated);
    form.setValue("serviceCategories", updated);
  };

  const onSubmit = (data: EnquiryFormData) => {
    const validCategories = serviceCategories.filter(sc => sc.category && sc.subCategory);
    if (validCategories.length === 0) {
      toast({
        title: "Error",
        description: "Please select at least one complete service category",
        variant: "destructive",
      });
      return;
    }
    
    createEnquiryMutation.mutate({
      ...data,
      serviceCategories: validCategories,
      expectedBudget: data.expectedBudget ? parseFloat(data.expectedBudget).toString() : undefined,
    });
  };

  return (
    <div className="tat-card">
      <div className="px-6 py-4 border-b border-gray-200">
        <h3 className="text-lg font-medium text-gray-900">Add New Enquiry</h3>
      </div>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <FormField
              control={form.control}
              name="clientId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Client ID</FormLabel>
                  <FormControl>
                    <div className="flex space-x-2">
                      <Input
                        {...field}
                        placeholder="Auto-generated or enter manually"
                        className="tat-form-input"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        onClick={async () => {
                          try {
                            const response = await fetch('/api/enquiries/generate-client-id');
                            const data = await response.json();
                            form.setValue('clientId', data.clientId);
                          } catch (error) {
                            console.error('Error generating client ID:', error);
                          }
                        }}
                      >
                        Generate
                      </Button>
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="date"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Date</FormLabel>
                  <FormControl>
                    <Input type="date" className="tat-form-input" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="companyName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Company Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter company name" className="tat-form-input" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <FormField
              control={form.control}
              name="contactPerson"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Contact Person</FormLabel>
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
                  <FormLabel>Phone Number</FormLabel>
                  <FormControl>
                    <Input type="tel" placeholder="Enter phone number" className="tat-form-input" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
            <FormField
              control={form.control}
              name="enquiryMode"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Enquiry Mode</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger className="tat-form-input">
                        <SelectValue placeholder="Select Mode" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {ENQUIRY_MODES.map((mode) => (
                        <SelectItem key={mode} value={mode}>
                          {mode}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="bg-gray-50 rounded-lg p-4">
            <h4 className="text-lg font-medium text-gray-900 mb-4">Company Address</h4>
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
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <FormField
                  control={form.control}
                  name="state"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>State</FormLabel>
                      <FormControl>
                        <Input className="tat-form-input" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="city"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>City</FormLabel>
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
                <FormField
                  control={form.control}
                  name="expectedBudget"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Expected Budget</FormLabel>
                      <FormControl>
                        <Input type="number" className="tat-form-input" {...field} />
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
                        <span className="material-icons">delete</span>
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
              <span className="material-icons mr-2">add</span>
              Service Category
            </Button>
          </div>

          <FormField
            control={form.control}
            name="requirements"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Requirements/Notes</FormLabel>
                <FormControl>
                  <Textarea rows={4} placeholder="Enter specific requirements or notes" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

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
                      {ENQUIRY_STATUSES.map((status) => (
                        <SelectItem key={status} value={status}>
                          {status.charAt(0).toUpperCase() + status.slice(1)}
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
              name="followUpDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Follow Up Date</FormLabel>
                  <FormControl>
                    <Input type="date" className="tat-form-input" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="flex justify-end space-x-3">
            <Button type="button" variant="outline" onClick={() => form.reset()}>
              Cancel
            </Button>
            <Button type="submit" className="tat-btn-primary" disabled={createEnquiryMutation.isPending}>
              {createEnquiryMutation.isPending ? "Saving..." : "Save Enquiry"}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}

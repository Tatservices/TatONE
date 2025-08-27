import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Trash2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';

import { SERVICE_CATEGORIES } from '@/types';

const STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat",
  "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh",
  "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab",
  "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh",
  "Uttarakhand", "West Bengal", "Delhi", "Jammu and Kashmir", "Ladakh"
];

const enquirySchema = z.object({
  clientId: z.string().optional(),
  date: z.string().optional(),
  companyName: z.string().min(1, 'Company name is required'),
  contactPerson: z.string().min(1, 'Contact person is required'),
  email: z.string().optional(),
  phone: z.string().min(10, 'Phone number must be at least 10 digits'),
  enquiryMode: z.string().min(1, 'Enquiry mode is required'),
  address: z.string().optional(),
  state: z.string().optional(),
  city: z.string().optional(),
  pinCode: z.string().optional(),
  expectedBudget: z.string().optional(),
  requirements: z.string().optional(),
  status: z.string().optional(),
  followUpDate: z.string().optional(),
  serviceCategories: z.array(z.object({
    category: z.string().min(1, 'Service category is required'),
    subCategory: z.string().min(1, 'Sub category is required'),
  })).min(1, 'At least one service category is required'),
});

type EnquiryFormData = z.infer<typeof enquirySchema>;

interface SimpleEnquiryFormProps {
  enquiry?: any;
  onSuccess?: () => void;
}

export default function SimpleEnquiryForm({ enquiry, onSuccess }: SimpleEnquiryFormProps) {
  const [serviceRows, setServiceRows] = useState(
    enquiry?.serviceCategories || [{ category: '', subCategory: '' }]
  );
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<EnquiryFormData>({
    resolver: zodResolver(enquirySchema),
    defaultValues: enquiry ? {
      clientId: enquiry.clientId || "",
      date: enquiry.date ? new Date(enquiry.date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
      companyName: enquiry.companyName || "",
      contactPerson: enquiry.contactPerson || "",
      phone: enquiry.phone || "",
      email: enquiry.email || "",
      enquiryMode: enquiry.enquiryMode || "Referral",
      address: enquiry.address || "",
      state: enquiry.state || "Karnataka",
      city: enquiry.city || "Bangalore",
      pinCode: enquiry.pinCode || "",
      expectedBudget: enquiry.expectedBudget || "",
      requirements: enquiry.requirements || "",
      status: enquiry.status || "pending",
      followUpDate: enquiry.followUpDate ? new Date(enquiry.followUpDate).toISOString().split('T')[0] : "",
      serviceCategories: enquiry.serviceCategories || [{ category: "", subCategory: "" }],
    } : {
      clientId: "",
      date: new Date().toISOString().split('T')[0],
      companyName: "",
      contactPerson: "",
      phone: "",
      email: "",
      enquiryMode: "Referral",
      address: "",
      state: "Karnataka",
      city: "Bangalore",
      pinCode: "",
      expectedBudget: "",
      requirements: "",
      status: "pending",
      followUpDate: "",
      serviceCategories: [{ category: "", subCategory: "" }],
    },
  });

  const createEnquiryMutation = useMutation({
    mutationFn: async (data: EnquiryFormData) => {
      try {
        console.log("Processing enquiry submission...", data);
        
        // Transform data to ensure proper date handling
        const transformedData = {
          ...data,
          date: data.date ? new Date(data.date) : new Date(),
          followUpDate: data.followUpDate ? new Date(data.followUpDate) : undefined,
        };
        
        console.log("Transformed data:", transformedData);
        
        if (enquiry) {
          const response = await apiRequest("PUT", `/api/enquiries/${enquiry.id}`, transformedData);
          return response.json();
        } else {
          const response = await apiRequest("POST", "/api/enquiries", transformedData);
          return response.json();
        }
      } catch (error) {
        console.error("Enquiry submission error:", error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/enquiries'] });
      queryClient.invalidateQueries({ queryKey: ['/api/dashboard/stats'] });
      toast({
        title: "Success",
        description: enquiry ? "Enquiry updated successfully!" : "Enquiry created successfully!",
      });
      if (!enquiry) {
        form.reset();
        setServiceRows([{ category: '', subCategory: '' }]);
      } else if (onSuccess) {
        onSuccess();
      }
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || (enquiry ? "Failed to update enquiry" : "Failed to create enquiry"),
        variant: "destructive",
      });
    },
  });

  const addServiceRow = () => {
    const newRows = [...serviceRows, { category: '', subCategory: '' }];
    setServiceRows(newRows);
    form.setValue('serviceCategories', newRows);
  };

  const removeServiceRow = (index: number) => {
    const newRows = serviceRows.filter((_: any, i: number) => i !== index);
    setServiceRows(newRows);
    form.setValue('serviceCategories', newRows);
  };

  const updateServiceRow = (index: number, field: 'category' | 'subCategory', value: string) => {
    const newRows = [...serviceRows];
    newRows[index][field] = value;
    if (field === 'category') {
      newRows[index].subCategory = ''; // Reset subcategory when category changes
    }
    setServiceRows(newRows);
    form.setValue('serviceCategories', newRows);
  };

  const onSubmit = (data: EnquiryFormData) => {
    // Sync service rows with form data before submission
    const finalData = {
      ...data,
      serviceCategories: serviceRows.filter(row => row.category && row.subCategory)
    };
    
    // Validate that we have at least one complete service category
    if (finalData.serviceCategories.length === 0) {
      toast({
        title: "Validation Error",
        description: "Please complete at least one service category",
        variant: "destructive",
      });
      return;
    }
    
    console.log("Submitting enquiry data:", finalData);
    createEnquiryMutation.mutate(finalData);
  };

  return (
    <div className="p-8 bg-gradient-to-br from-blue-50 to-blue-100 min-h-screen">
      <Card className="shadow-2xl rounded-3xl bg-white max-w-4xl mx-auto">
        <CardHeader className="text-center bg-gradient-to-r from-blue-600 to-blue-800 text-white rounded-t-3xl">
          <CardTitle className="text-2xl font-bold">New Client Enquiry</CardTitle>
        </CardHeader>
        <CardContent className="p-8">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              
              {/* Client Details */}
              <div className="grid md:grid-cols-2 gap-6">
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
              </div>

              <div className="grid md:grid-cols-3 gap-6">
                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Phone Number *</FormLabel>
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
                        <Input {...field} placeholder="Enter email address" />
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
                      <FormLabel>Enquiry Mode *</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select mode" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="phone">Phone</SelectItem>
                          <SelectItem value="email">Email</SelectItem>
                          <SelectItem value="website">Website</SelectItem>
                          <SelectItem value="referral">Referral</SelectItem>
                          <SelectItem value="walk-in">Walk-in</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Address Details */}
              <div className="grid md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="address"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Address</FormLabel>
                      <FormControl>
                        <Textarea {...field} placeholder="Enter full address" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="space-y-4">
                  <FormField
                    control={form.control}
                    name="state"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>State</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value || ""}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select state" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {STATES.map((state) => (
                              <SelectItem key={state} value={state}>{state}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="city"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>City</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="Enter city" />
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
                            <Input {...field} placeholder="Enter PIN code" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>
              </div>

              {/* Service Categories */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <FormLabel className="text-lg font-semibold">Service Categories *</FormLabel>
                  <Button type="button" onClick={addServiceRow} size="sm" variant="outline">
                    <Plus className="h-4 w-4 mr-2" />
                    Add Service
                  </Button>
                </div>
                
                {serviceRows.map((row: any, index: number) => (
                  <div key={index} className="grid md:grid-cols-3 gap-4 items-end">
                    <div>
                      <FormLabel>Service Category</FormLabel>
                      <Select 
                        value={row.category} 
                        onValueChange={(value) => updateServiceRow(index, 'category', value)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                        <SelectContent>
                          {Object.keys(SERVICE_CATEGORIES).map((category) => (
                            <SelectItem key={category} value={category}>{category}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div>
                      <FormLabel>Sub Category</FormLabel>
                      <Select 
                        value={row.subCategory} 
                        onValueChange={(value) => updateServiceRow(index, 'subCategory', value)}
                        disabled={!row.category}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select sub category" />
                        </SelectTrigger>
                        <SelectContent>
                          {row.category && SERVICE_CATEGORIES[row.category as keyof typeof SERVICE_CATEGORIES]?.map((subCat) => (
                            <SelectItem key={subCat} value={subCat}>{subCat}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => removeServiceRow(index)}
                      disabled={serviceRows.length === 1}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
                {(form.formState.errors.serviceCategories || serviceRows.filter((row: any) => row.category && row.subCategory).length === 0) && (
                  <p className="text-sm text-red-500">
                    At least one complete service category is required. Please select both category and sub-category.
                  </p>
                )}
              </div>

              {/* Additional Fields */}
              <div className="grid md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="expectedBudget"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Expected Budget (₹)</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="Enter expected budget" type="number" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="requirements"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Requirements</FormLabel>
                      <FormControl>
                        <Textarea {...field} placeholder="Enter specific requirements" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Submit Button */}
              <div className="flex justify-end space-x-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    form.reset();
                    setServiceRows([{ category: '', subCategory: '' }]);
                  }}
                >
                  Clear Form
                </Button>
                <Button
                  type="submit"
                  className="bg-green-700 hover:bg-green-800"
                  disabled={createEnquiryMutation.isPending || serviceRows.filter((row: any) => row.category && row.subCategory).length === 0}
                >
                  {createEnquiryMutation.isPending ? 
                    (enquiry ? "Updating..." : "Creating...") : 
                    (enquiry ? "Update Enquiry" : "Create Enquiry")
                  }
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
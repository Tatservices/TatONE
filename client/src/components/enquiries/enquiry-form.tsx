import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { motion } from "framer-motion";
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

const steps = ["Client Details", "Address", "Services", "Notes & Status"];

export default function EnquiryForm() {
  const [step, setStep] = useState(0);
  // Remove separate state - use form field directly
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
      enquiryMode: "Referral",
      address: "",
      state: "Karnataka",
      city: "Bangalore",
      pinCode: "",
      expectedBudget: "",
      requirements: "",
      status: "pending",
      serviceCategories: [{ category: "", subCategory: "" }],
    },
  });

  const createEnquiryMutation = useMutation({
    mutationFn: async (data: EnquiryFormData) => {
      // Transform data to ensure proper date handling
      const transformedData = {
        ...data,
        date: data.date ? new Date(data.date) : new Date(),
        followUpDate: data.followUpDate ? new Date(data.followUpDate) : undefined,
      };
      
      const response = await apiRequest("POST", "/api/enquiries", transformedData);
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
    const current = form.getValues("serviceCategories") || [];
    const updated = [...current, { category: "", subCategory: "" }];
    form.setValue("serviceCategories", updated);
  };

  const removeServiceCategory = (index: number) => {
    const current = form.getValues("serviceCategories") || [];
    if (current.length > 1) {
      const updated = current.filter((_, i) => i !== index);
      form.setValue("serviceCategories", updated);
    }
  };

  const updateServiceCategory = (index: number, field: keyof ServiceCategory, value: string) => {
    const current = form.getValues("serviceCategories") || [];
    const updated = [...current];
    updated[index] = { ...updated[index], [field]: value };
    // Clear subcategory when category changes
    if (field === 'category') {
      updated[index].subCategory = '';
    }
    form.setValue("serviceCategories", updated);
    // Clear form errors when user makes a selection
    form.clearErrors("serviceCategories");
  };

  // field-level validator (used onChange + before step change)
  const validateField = (field: string, value: string) => {
    switch (field) {
      case "phone":
        return /^\d{10}$/.test(value) ? "" : "Enter a valid 10-digit mobile number.";
      case "email":
        return value === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? "" : "Enter a valid email address.";
      case "pinCode":
        return value === "" || /^\d+$/.test(value) ? "" : "PIN Code must be numeric.";
      case "expectedBudget":
        return value === "" || /^\d+$/.test(value) ? "" : "Budget must be numeric.";
      default:
        return "";
    }
  };

  // Validate current step before moving forward - simplified
  const validateCurrentStepFields = () => {
    const stepFields: Record<number, string[]> = {
      0: ["companyName", "contactPerson", "phone"], // client details - required fields only
      1: [], // address - optional fields
      2: [], // services - skip validation here, only validate on submit
      3: [], // notes & status
    };

    const fields = stepFields[step] || [];
    let isValid = true;
    
    fields.forEach((fieldName) => {
      const value = form.getValues(fieldName as keyof EnquiryFormData) as string || "";
      if (!value.trim()) {
        form.setError(fieldName as keyof EnquiryFormData, { 
          message: `${fieldName.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())} is required` 
        });
        isValid = false;
      }
    });

    return isValid;
  };

  const nextStep = () => {
    // Only validate required fields for current step
    if (!validateCurrentStepFields()) return;
    setStep((s) => Math.min(s + 1, steps.length - 1));
  };

  const prevStep = () => setStep((s) => Math.max(s - 1, 0));

  const onSubmit = (data: EnquiryFormData) => {
    // Final validation only - don't show service category error if we're not on services step
    const validCategories = data.serviceCategories.filter(sc => sc.category && sc.subCategory);
    if (validCategories.length === 0) {
      toast({
        title: "Error",
        description: "Please select at least one complete service category",
        variant: "destructive",
      });
      setStep(2); // Go to services step
      return;
    }
    
    // Basic data validation to ensure required fields
    if (!data.companyName || !data.contactPerson || !data.phone) {
      toast({
        title: "Error", 
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      setStep(0); // Go to client details step
      return;
    }
    
    createEnquiryMutation.mutate({
      ...data,
      serviceCategories: validCategories,
    });
  };

  return (
    <div className="p-8 bg-gradient-to-br from-blue-50 to-blue-100 min-h-screen flex items-center justify-center">
      <Card className="shadow-2xl rounded-3xl bg-white w-full max-w-4xl">
        <CardContent className="p-8 space-y-8">
          {/* Stepper */}
          <div className="flex items-center justify-between mb-6">
            {steps.map((label, i) => (
              <div key={i} className="flex-1 flex flex-col items-center relative">
                <div className={`w-10 h-10 flex items-center justify-center rounded-full border-2 font-semibold transition-all
                  ${i <= step ? "bg-blue-700 text-white border-blue-700" : "bg-gray-100 text-gray-400 border-gray-300"}`}>
                  {i + 1}
                </div>
                <span className={`text-xs mt-2 ${i <= step ? "text-blue-700" : "text-gray-400"}`}>{label}</span>
                {i < steps.length - 1 && (
                  <div className={`absolute top-5 left-1/2 w-full h-0.5 ${i < step ? "bg-blue-700" : "bg-gray-300"}`} />
                )}
              </div>
            ))}
          </div>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8"
                  data-testid="enquiry-form">
              {/* Step 1 — Client Details */}
              {step === 0 && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="lg:col-span-2">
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
                                className="mt-1"
                                data-testid="input-client-id"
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
                                data-testid="button-generate-client-id"
                              >
                                Generate
                              </Button>
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div>
                    <FormField
                      control={form.control}
                      name="date"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Date</FormLabel>
                          <FormControl>
                            <Input type="date" className="mt-1" {...field} data-testid="input-date" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div>
                    <FormField
                      control={form.control}
                      name="companyName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Company Name</FormLabel>
                          <FormControl>
                            <Input placeholder="Enter company name" className="mt-1" {...field} data-testid="input-company-name" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div>
                    <FormField
                      control={form.control}
                      name="contactPerson"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Contact Person</FormLabel>
                          <FormControl>
                            <Input placeholder="Enter contact person" className="mt-1" {...field} data-testid="input-contact-person" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div>
                    <FormField
                      control={form.control}
                      name="phone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Phone Number</FormLabel>
                          <FormControl>
                            <Input
                              value={field.value}
                              onChange={(e) => {
                                const value = e.target.value.replace(/\D/g, "");
                                field.onChange(value);
                              }}
                              placeholder="Enter 10-digit mobile number"
                              className="mt-1"
                              maxLength={10}
                              data-testid="input-phone"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div>
                    <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Email</FormLabel>
                          <FormControl>
                            <Input type="email" placeholder="Enter email address" className="mt-1" {...field} data-testid="input-email" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className="lg:col-span-2">
                    <FormField
                      control={form.control}
                      name="enquiryMode"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Enquiry Mode</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger className="mt-1" data-testid="select-enquiry-mode">
                                <SelectValue placeholder="Select mode" />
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
                </motion.div>
              )}

              {/* Step 2 — Address */}
              {step === 1 && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="lg:col-span-2">
                    <FormField
                      control={form.control}
                      name="address"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Address</FormLabel>
                          <FormControl>
                            <Textarea placeholder="Enter company address" className="mt-1" {...field} data-testid="textarea-address" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div>
                    <FormField
                      control={form.control}
                      name="state"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>State</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="Karnataka" 
                              className="mt-1" 
                              {...field} 
                              data-testid="input-state"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div>
                    <FormField
                      control={form.control}
                      name="city"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>City</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="Bangalore" 
                              className="mt-1" 
                              {...field} 
                              data-testid="input-city"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div>
                    <FormField
                      control={form.control}
                      name="pinCode"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>PIN Code</FormLabel>
                          <FormControl>
                            <Input
                              value={field.value}
                              onChange={(e) => {
                                const value = e.target.value.replace(/\D/g, "");
                                field.onChange(value);
                              }}
                              placeholder="Enter numeric PIN code"
                              className="mt-1"
                              maxLength={6}
                              data-testid="input-pincode"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div>
                    <FormField
                      control={form.control}
                      name="expectedBudget"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Expected Budget</FormLabel>
                          <FormControl>
                            <Input
                              value={field.value}
                              onChange={(e) => {
                                const value = e.target.value.replace(/\D/g, "");
                                field.onChange(value);
                              }}
                              placeholder="Enter numeric budget"
                              className="mt-1"
                              data-testid="input-budget"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </motion.div>
              )}

              {/* Step 3 — Services */}
              {step === 2 && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
                  <div className="space-y-4">
                    {(form.watch("serviceCategories") || []).map((serviceCategory, index) => (
                      <div key={index} className="border border-gray-200 rounded-lg p-4">
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                          <div>
                            <Label>Service Category</Label>
                            <Select
                              value={serviceCategory.category}
                              onValueChange={(value) => updateServiceCategory(index, 'category', value)}
                            >
                              <SelectTrigger className="mt-1" data-testid={`select-category-${index}`}>
                                <SelectValue placeholder="Select category" />
                              </SelectTrigger>
                              <SelectContent className="z-[9999] max-h-[200px] overflow-y-auto">
                                {Object.keys(SERVICE_CATEGORIES).map((category) => (
                                  <SelectItem key={category} value={category}>
                                    {category}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <Label>Sub Category</Label>
                            <Select
                              value={serviceCategory.subCategory}
                              onValueChange={(value) => updateServiceCategory(index, 'subCategory', value)}
                              disabled={!serviceCategory.category}
                            >
                              <SelectTrigger className="mt-1" data-testid={`select-subcategory-${index}`}>
                                <SelectValue placeholder="Select sub category" />
                              </SelectTrigger>
                              <SelectContent className="z-[9999] max-h-[200px] overflow-y-auto">
                                {serviceCategory.category &&
                                  SERVICE_CATEGORIES[serviceCategory.category as keyof typeof SERVICE_CATEGORIES]?.map((subCategory) => (
                                    <SelectItem key={subCategory} value={subCategory}>
                                      {subCategory}
                                    </SelectItem>
                                  ))}
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                        {(form.watch("serviceCategories") || []).length > 1 && (
                          <div className="mt-4 flex justify-end">
                            <Button
                              type="button"
                              variant="destructive"
                              size="sm"
                              onClick={() => removeServiceCategory(index)}
                              data-testid={`button-remove-category-${index}`}
                            >
                              <span className="material-icons mr-2">delete</span>
                              Remove
                            </Button>
                          </div>
                        )}
                      </div>
                    ))}
                    <Button
                      type="button"
                      onClick={addServiceCategory}
                      variant="outline"
                      className="w-full"
                      data-testid="button-add-category"
                    >
                      <span className="material-icons mr-2">add</span>
                      Add Service Category
                    </Button>
                  </div>
                </motion.div>
              )}

              {/* Step 4 — Notes & Status */}
              {step === 3 && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
                  <div>
                    <FormField
                      control={form.control}
                      name="requirements"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Requirement / Notes</FormLabel>
                          <FormControl>
                            <Textarea 
                              placeholder="Enter detailed requirement" 
                              className="mt-1" 
                              rows={4} 
                              {...field} 
                              data-testid="textarea-requirements"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div>
                      <FormField
                        control={form.control}
                        name="status"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Status</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value}>
                              <FormControl>
                                <SelectTrigger className="mt-1" data-testid="select-status">
                                  <SelectValue placeholder="Select status" />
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
                    </div>
                    <div>
                      <FormField
                        control={form.control}
                        name="followUpDate"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Follow Up Date</FormLabel>
                            <FormControl>
                              <Input 
                                type="date" 
                                className="mt-1" 
                                {...field} 
                                data-testid="input-followup-date"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Nav Buttons */}
              <div className="flex justify-between pt-6">
                {step > 0 ? (
                  <Button variant="outline" onClick={prevStep} data-testid="button-back">
                    Back
                  </Button>
                ) : <span />}
                {step < steps.length - 1 ? (
                  <Button 
                    className="bg-blue-700 hover:bg-blue-800 text-white" 
                    onClick={() => setStep((s) => Math.min(s + 1, steps.length - 1))}
                    data-testid="button-next"
                  >
                    Next
                  </Button>
                ) : (
                  <Button 
                    type="submit" 
                    className="bg-green-700 hover:bg-green-800 text-white" 
                    disabled={createEnquiryMutation.isPending}
                    data-testid="button-save-enquiry"
                  >
                    {createEnquiryMutation.isPending ? "Saving..." : "Save Enquiry"}
                  </Button>
                )}
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}

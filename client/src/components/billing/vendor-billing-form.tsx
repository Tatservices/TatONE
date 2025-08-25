import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { SERVICE_CATEGORIES } from '@/types';
import { useQuery } from '@tanstack/react-query';

const vendorBillingSchema = z.object({
  vendorId: z.string().optional(),
  invoiceNumber: z.string().min(1, 'Invoice number is required'),
  amount: z.string().min(1, 'Amount is required').refine((val) => !isNaN(Number(val)) && Number(val) > 0, {
    message: 'Amount must be a valid positive number',
  }),
  invoiceDate: z.string().min(1, 'Invoice date is required'),
  paymentDue: z.string().min(1, 'Payment due date is required'),
  serviceType: z.string().min(1, 'Service category is required'),
  serviceSubCategory: z.string().optional(),
  billingPeriod: z.string().min(1, 'Billing period is required'),
  description: z.string().optional(),
  status: z.string().default('pending'),
});

type VendorBillingFormData = z.infer<typeof vendorBillingSchema>;

interface VendorBillingFormProps {
  vendorBilling?: any;
  onSuccess?: () => void;
}

export default function VendorBillingForm({ vendorBilling, onSuccess }: VendorBillingFormProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<VendorBillingFormData>({
    resolver: zodResolver(vendorBillingSchema),
    defaultValues: vendorBilling ? {
      vendorId: vendorBilling.vendorId || "",
      invoiceNumber: vendorBilling.invoiceNumber || "",
      amount: vendorBilling.amount?.toString() || "",
      invoiceDate: vendorBilling.invoiceDate ? new Date(vendorBilling.invoiceDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
      serviceType: vendorBilling.serviceType || "",
      serviceSubCategory: vendorBilling.serviceSubCategory || "",
      billingPeriod: vendorBilling.billingPeriod || "",
      paymentDue: vendorBilling.paymentDue ? new Date(vendorBilling.paymentDue).toISOString().split('T')[0] : "",
      status: vendorBilling.status || "pending",
      description: vendorBilling.description || "",
    } : {
      vendorId: "",
      invoiceNumber: "",
      amount: "",
      invoiceDate: new Date().toISOString().split('T')[0],
      serviceType: "",
      serviceSubCategory: "",
      billingPeriod: "",
      paymentDue: "",
      status: "pending",
      description: "",
    },
  });

  const createVendorBillingMutation = useMutation({
    mutationFn: async (data: VendorBillingFormData) => {
      const payload = {
        ...data,
        amount: data.amount,
      };
      
      if (vendorBilling) {
        const response = await apiRequest("PUT", `/api/vendor-billing/${vendorBilling.id}`, payload);
        return response.json();
      } else {
        const response = await apiRequest("POST", "/api/vendor-billing", payload);
        return response.json();
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/vendor-billing'] });
      toast({
        title: "Success",
        description: vendorBilling ? "Vendor billing updated successfully!" : "Vendor billing created successfully!",
      });
      if (!vendorBilling) {
        form.reset();
      } else if (onSuccess) {
        onSuccess();
      }
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || (vendorBilling ? "Failed to update vendor billing" : "Failed to create vendor billing"),
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: VendorBillingFormData) => {
    createVendorBillingMutation.mutate(data);
  };

  // Get all service categories as a flat array
  const serviceTypes = Object.keys(SERVICE_CATEGORIES);

  // Service Partner Options Component
  function ServicePartnerOptions() {
    const { data: partners = [] } = useQuery<any[]>({
      queryKey: ['/api/service-partners'],
    });
    
    return (
      <>
        {partners.map((partner: any) => (
          <SelectItem key={partner.id} value={partner.id}>
            {partner.companyName}
          </SelectItem>
        ))}
      </>
    );
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="vendorId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Service Partner *</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select service partner" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <ServicePartnerOptions />
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="invoiceNumber"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Invoice Number *</FormLabel>
                <FormControl>
                  <Input placeholder="Enter invoice number" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="amount"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Amount (₹) *</FormLabel>
                <FormControl>
                  <Input type="number" placeholder="Enter amount" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="serviceType"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Service Type *</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select service type" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {serviceTypes.map((service) => (
                      <SelectItem key={service} value={service}>
                        {service}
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
            name="serviceSubCategory"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Service Sub-Category</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select service sub-category" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {form.watch('serviceType') && SERVICE_CATEGORIES[form.watch('serviceType') as keyof typeof SERVICE_CATEGORIES]?.map((subCategory) => (
                      <SelectItem key={subCategory} value={subCategory}>
                        {subCategory}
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
            name="invoiceDate"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Invoice Date *</FormLabel>
                <FormControl>
                  <Input type="date" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="paymentDue"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Payment Due Date *</FormLabel>
                <FormControl>
                  <Input type="date" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="billingPeriod"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Billing Period *</FormLabel>
                <FormControl>
                  <Input placeholder="e.g., January 2025" {...field} />
                </FormControl>
                <FormMessage />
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
                    <SelectTrigger>
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="approved">Approved</SelectItem>
                    <SelectItem value="paid">Paid</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

        </div>

        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Description</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Enter billing description or notes"
                  rows={3}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex justify-end space-x-2">
          <Button
            type="submit"
            className="tat-btn-primary"
            disabled={createVendorBillingMutation.isPending}
          >
            {createVendorBillingMutation.isPending 
              ? (vendorBilling ? "Updating..." : "Creating...") 
              : (vendorBilling ? "Update Billing" : "Create Billing")
            }
          </Button>
        </div>
      </form>
    </Form>
  );
}
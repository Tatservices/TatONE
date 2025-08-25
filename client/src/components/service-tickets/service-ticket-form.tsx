import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { SERVICE_CATEGORIES } from '@/types';

const serviceTicketFormSchema = z.object({
  clientId: z.string().min(1, 'Client is required'),
  serviceType: z.string().min(1, 'Service type is required'),
  serviceCategory: z.string().min(1, 'Service category is required'),
  serviceSubCategory: z.string().optional(),
  clientCustomerStatement: z.string().min(1, 'Customer statement is required'),
  priority: z.enum(['low', 'medium', 'high', 'critical']),
  status: z.enum(['open', 'in-progress', 'resolved', 'closed']).default('open'),
  description: z.string().min(10, 'Description must be at least 10 characters'),
  assignedPartnerId: z.string().optional(),
  partnerSpocName: z.string().optional(),
  slaDays: z.number().min(1).max(30).default(2),
  slaHours: z.number().min(1).max(48).default(24),
});

type ServiceTicketFormData = z.infer<typeof serviceTicketFormSchema>;

interface ServiceTicketFormProps {
  ticket?: any;
  onSuccess?: () => void;
  onCancel?: () => void;
}

export default function ServiceTicketForm({ ticket, onSuccess, onCancel }: ServiceTicketFormProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch clients and service partners
  const { data: clients = [] } = useQuery({
    queryKey: ['/api/active-clients'],
    queryFn: async () => {
      const response = await fetch('/api/active-clients');
      return response.json();
    },
  });

  const { data: servicePartners = [] } = useQuery({
    queryKey: ['/api/service-partners'],
    queryFn: async () => {
      const response = await fetch('/api/service-partners');
      return response.json();
    },
  });

  const form = useForm<ServiceTicketFormData>({
    resolver: zodResolver(serviceTicketFormSchema),
    defaultValues: {
      clientId: '',
      serviceType: '',
      serviceCategory: '',
      serviceSubCategory: '',
      clientCustomerStatement: '',
      priority: 'medium',
      status: 'open',
      description: '',
      assignedPartnerId: 'unassigned',
      partnerSpocName: '',
      slaDays: 2,
      slaHours: 24,
    },
  });

  // Populate form when editing
  useEffect(() => {
    if (ticket) {
      form.reset({
        clientId: ticket.clientId || '',
        serviceType: ticket.serviceType || '',
        serviceCategory: ticket.serviceCategory || '',
        serviceSubCategory: ticket.serviceSubCategory || '',
        clientCustomerStatement: ticket.clientCustomerStatement || '',
        priority: ticket.priority || 'medium',
        status: ticket.status || 'open',
        description: ticket.description || '',
        assignedPartnerId: ticket.assignedPartnerId || 'unassigned',
        partnerSpocName: ticket.partnerSpocName || '',
        slaDays: ticket.slaDays || 2,
        slaHours: ticket.slaHours || 24,
      });
    }
  }, [ticket, form]);

  const createOrUpdateMutation = useMutation({
    mutationFn: async (data: ServiceTicketFormData) => {
      const url = ticket ? `/api/service-tickets/${ticket.id}` : '/api/service-tickets';
      const method = ticket ? 'PUT' : 'POST';
      const response = await apiRequest(method, url, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/service-tickets'] });
      toast({
        title: 'Success',
        description: ticket ? 'Service ticket updated successfully!' : 'Service ticket created successfully!',
      });
      form.reset();
      onSuccess?.();
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || `Failed to ${ticket ? 'update' : 'create'} service ticket`,
        variant: 'destructive',
      });
    },
  });

  const onSubmit = (data: ServiceTicketFormData) => {
    createOrUpdateMutation.mutate(data);
  };

  // Get service categories
  const serviceTypes = Object.keys(SERVICE_CATEGORIES);
  const selectedServiceType = form.watch('serviceType');
  const availableCategories = selectedServiceType ? SERVICE_CATEGORIES[selectedServiceType as keyof typeof SERVICE_CATEGORIES] || [] : [];

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="clientId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Client *</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger data-testid="select-client">
                      <SelectValue placeholder="Select client" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {clients.map((client: any) => (
                      <SelectItem key={client.id} value={client.id}>
                        {client.companyName} ({client.clientId})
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
            name="priority"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Priority *</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger data-testid="select-priority">
                      <SelectValue placeholder="Select priority" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="critical">Critical</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="serviceType"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Service Type *</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger data-testid="select-service-type">
                      <SelectValue placeholder="Select service type" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {serviceTypes.map((serviceType) => (
                      <SelectItem key={serviceType} value={serviceType}>
                        {serviceType}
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
            name="serviceCategory"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Service Category *</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger data-testid="select-service-category">
                      <SelectValue placeholder="Select service category" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {availableCategories.map((category) => (
                      <SelectItem key={category} value={category}>
                        {category}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="serviceSubCategory"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Service Sub-Category</FormLabel>
                <FormControl>
                  <Input placeholder="Enter sub-category (optional)" {...field} data-testid="input-service-subcategory" />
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
                <FormLabel>Status *</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger data-testid="select-status">
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="open">Open</SelectItem>
                    <SelectItem value="in-progress">In Progress</SelectItem>
                    <SelectItem value="resolved">Resolved</SelectItem>
                    <SelectItem value="closed">Closed</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="clientCustomerStatement"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Customer Statement *</FormLabel>
              <FormControl>
                <Textarea 
                  placeholder="Enter customer's issue description or statement..." 
                  {...field} 
                  data-testid="textarea-customer-statement"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Internal Description *</FormLabel>
              <FormControl>
                <Textarea 
                  placeholder="Enter internal description and notes..." 
                  {...field} 
                  data-testid="textarea-description"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="assignedPartnerId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Assigned Service Partner</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger data-testid="select-assigned-partner">
                      <SelectValue placeholder="Select service partner (optional)" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="unassigned">No Assignment</SelectItem>
                    {servicePartners.map((partner: any) => (
                      <SelectItem key={partner.id} value={partner.id}>
                        {partner.companyName} - {partner.contactPerson}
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
            name="partnerSpocName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Partner SPOC Name</FormLabel>
                <FormControl>
                  <Input placeholder="Enter partner contact person name" {...field} data-testid="input-partner-spoc" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="slaDays"
            render={({ field }) => (
              <FormItem>
                <FormLabel>SLA Days *</FormLabel>
                <FormControl>
                  <Input 
                    type="number" 
                    min="1" 
                    max="30" 
                    {...field} 
                    onChange={(e) => field.onChange(Number(e.target.value))}
                    data-testid="input-sla-days"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="slaHours"
            render={({ field }) => (
              <FormItem>
                <FormLabel>SLA Hours *</FormLabel>
                <FormControl>
                  <Input 
                    type="number" 
                    min="1" 
                    max="48" 
                    {...field} 
                    onChange={(e) => field.onChange(Number(e.target.value))}
                    data-testid="input-sla-hours"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="flex justify-end gap-4 pt-6 border-t">
          <Button 
            type="button" 
            variant="outline" 
            onClick={onCancel}
            data-testid="button-cancel"
          >
            Cancel
          </Button>
          <Button 
            type="submit" 
            disabled={createOrUpdateMutation.isPending}
            data-testid="button-submit"
          >
            {createOrUpdateMutation.isPending ? 'Saving...' : ticket ? 'Update Ticket' : 'Create Ticket'}
          </Button>
        </div>
      </form>
    </Form>
  );
}
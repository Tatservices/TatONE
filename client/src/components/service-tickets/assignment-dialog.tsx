import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';

const assignmentSchema = z.object({
  assignedPartnerId: z.string().min(1, 'Service partner is required'),
  partnerSpocName: z.string().min(1, 'Partner SPOC name is required'),
});

type AssignmentFormData = z.infer<typeof assignmentSchema>;

interface AssignmentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ticket: any;
}

export default function AssignmentDialog({ open, onOpenChange, ticket }: AssignmentDialogProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: servicePartners = [] } = useQuery({
    queryKey: ['/api/service-partners'],
    queryFn: async () => {
      const response = await fetch('/api/service-partners');
      return response.json();
    },
  });

  const form = useForm<AssignmentFormData>({
    resolver: zodResolver(assignmentSchema),
    defaultValues: {
      assignedPartnerId: ticket?.assignedPartnerId || '',
      partnerSpocName: ticket?.partnerSpocName || '',
    },
  });

  const assignMutation = useMutation({
    mutationFn: async (data: AssignmentFormData) => {
      const response = await apiRequest('PUT', `/api/service-tickets/${ticket.id}`, {
        ...data,
        status: 'in-progress', // Auto-change status when assigning
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/service-tickets'] });
      toast({
        title: 'Success',
        description: 'Service ticket assigned successfully!',
      });
      onOpenChange(false);
      form.reset();
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to assign service ticket',
        variant: 'destructive',
      });
    },
  });

  const onSubmit = (data: AssignmentFormData) => {
    assignMutation.mutate(data);
  };

  // Auto-fill SPOC name when partner is selected
  const selectedPartnerId = form.watch('assignedPartnerId');
  React.useEffect(() => {
    if (selectedPartnerId) {
      const selectedPartner = servicePartners.find((p: any) => p.id === selectedPartnerId);
      if (selectedPartner && !form.getValues('partnerSpocName')) {
        form.setValue('partnerSpocName', selectedPartner.contactPerson || '');
      }
    }
  }, [selectedPartnerId, servicePartners, form]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Assign Service Ticket</DialogTitle>
        </DialogHeader>
        
        <div className="mb-4 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
          <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
            Ticket: {ticket?.ticketId || ticket?.id}
          </p>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            {ticket?.clientCustomerStatement?.substring(0, 100)}...
          </p>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="assignedPartnerId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Service Partner *</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger data-testid="select-partner-assignment">
                        <SelectValue placeholder="Select service partner" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {servicePartners.map((partner: any) => (
                        <SelectItem key={partner.id} value={partner.id}>
                          <div className="flex flex-col">
                            <span className="font-medium">{partner.companyName}</span>
                            <span className="text-sm text-gray-500">
                              Contact: {partner.contactPerson} • {partner.phone}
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
              name="partnerSpocName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Partner SPOC Name *</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="Enter partner contact person name" 
                      {...field} 
                      data-testid="input-partner-spoc-assignment"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end gap-3 pt-4">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => onOpenChange(false)}
                data-testid="button-cancel-assignment"
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={assignMutation.isPending}
                data-testid="button-confirm-assignment"
              >
                {assignMutation.isPending ? 'Assigning...' : 'Assign Ticket'}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
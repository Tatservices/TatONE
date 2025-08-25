import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Save } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import type { ActiveClient } from '@shared/schema';

const VEHICLE_TYPES = ['Sedan', 'Hatchback', 'SUV', 'MUV', 'Premium Sedan', 'Luxury Car', 'Tempo Traveller', 'Bus'];
const SERVICE_TYPES = ['Local', 'Outstation', 'Airport Transfer', 'Custom Trip'];

const rateCardSchema = z.object({
  clientId: z.string().min(1, 'Client is required'),
  effectiveDate: z.string().min(1, 'Effective date is required'),
  serviceType: z.string().min(1, 'Service type is required'),
  vehicleType: z.string().min(1, 'Vehicle type is required'),
  baseRate: z.string().min(1, 'Base rate is required'),
  extraKmsRate: z.string().optional(),
  extraHourRate: z.string().optional(),
  dayAllowanceRate: z.string().optional(),
  nightAllowanceRate: z.string().optional(),
  tollFees: z.string().optional(),
  parkingFees: z.string().optional(),
  gstPercentage: z.string().default('18.00'),
  isActive: z.boolean().default(true),
  notes: z.string().optional(),
});

type RateCardFormData = z.infer<typeof rateCardSchema>;

export default function SimpleRateCard() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<RateCardFormData>({
    resolver: zodResolver(rateCardSchema),
    defaultValues: {
      clientId: '',
      effectiveDate: new Date().toISOString().split('T')[0],
      serviceType: '',
      vehicleType: '',
      baseRate: '',
      extraKmsRate: '',
      extraHourRate: '',
      dayAllowanceRate: '',
      nightAllowanceRate: '',
      tollFees: '',
      parkingFees: '',
      gstPercentage: '18.00',
      isActive: true,
      notes: '',
    },
  });

  // Fetch active clients
  const { data: clients = [] } = useQuery<ActiveClient[]>({
    queryKey: ['/api/active-clients'],
  });

  // Fetch existing rates
  const { data: rates = [] } = useQuery<any[]>({
    queryKey: ['/api/client-rates'],
  });

  const createRateMutation = useMutation({
    mutationFn: async (data: RateCardFormData) => {
      const response = await fetch('/api/client-rates', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('auth-token')}`,
        },
        body: JSON.stringify({
          clientId: data.clientId,
          serviceType: data.serviceType,
          vehicleType: data.vehicleType,
          baseRate: parseFloat(data.baseRate),
          extraKmsRate: data.extraKmsRate ? parseFloat(data.extraKmsRate) : null,
          extraHourRate: data.extraHourRate ? parseFloat(data.extraHourRate) : null,
          dayAllowanceRate: data.dayAllowanceRate ? parseFloat(data.dayAllowanceRate) : null,
          nightAllowanceRate: data.nightAllowanceRate ? parseFloat(data.nightAllowanceRate) : null,
          tollFees: data.tollFees ? parseFloat(data.tollFees) : null,
          parkingFees: data.parkingFees ? parseFloat(data.parkingFees) : null,
          gstPercentage: parseFloat(data.gstPercentage),
          effectiveDate: new Date(data.effectiveDate).toISOString(),
          lastModified: new Date().toISOString(),
          isActive: data.isActive,
          notes: data.notes || null,
        }),
      });
      if (!response.ok) throw new Error('Failed to create rate card');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/client-rates'] });
      toast({
        title: "Success",
        description: "Rate card created successfully!",
      });
      setIsDialogOpen(false);
      form.reset();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create rate card",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: RateCardFormData) => {
    createRateMutation.mutate(data);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Rate Management</h2>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-blue-600 hover:bg-blue-700">
              <Plus className="h-4 w-4 mr-2" />
              Add Rate Card
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create Rate Card</DialogTitle>
              <DialogDescription>
                Set up pricing for different vehicle types and service categories.
              </DialogDescription>
            </DialogHeader>

            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                
                {/* Client and Date Selection */}
                <div className="grid md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="clientId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Client *</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select client" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {clients.map((client) => (
                              <SelectItem key={client.id} value={client.id}>
                                {client.companyName}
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
                    name="effectiveDate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Effective Date *</FormLabel>
                        <FormControl>
                          <Input {...field} type="date" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                {/* Service and Vehicle Type */}
                <div className="grid md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="serviceType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Service Type *</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select service type" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {SERVICE_TYPES.map((type) => (
                              <SelectItem key={type} value={type}>{type}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="vehicleType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Vehicle Type *</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select vehicle type" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {VEHICLE_TYPES.map((type) => (
                              <SelectItem key={type} value={type}>{type}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                {/* Rate Structure Grid */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Rate Structure</h3>
                  <div className="grid grid-cols-3 md:grid-cols-4 gap-4">
                    <FormField
                      control={form.control}
                      name="baseRate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm">Base Rate *</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="₹" type="number" step="0.01" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="extraKmsRate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm">Extra Kms Rate</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="₹/km" type="number" step="0.01" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="extraHourRate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm">Extra Hour Rate</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="₹/hr" type="number" step="0.01" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="dayAllowanceRate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm">Day Allowance</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="₹" type="number" step="0.01" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="nightAllowanceRate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm">Night Allowance</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="₹" type="number" step="0.01" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="tollFees"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm">Toll Fees</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="₹" type="number" step="0.01" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="parkingFees"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm">Parking Fees</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="₹" type="number" step="0.01" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="gstPercentage"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm">GST %</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="18.00" type="number" step="0.01" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                {/* Additional Options */}
                <div className="space-y-4">
                  <FormField
                    control={form.control}
                    name="isActive"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base">Active Status</FormLabel>
                          <div className="text-sm text-muted-foreground">
                            Enable this rate card for bookings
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
                  
                  <FormField
                    control={form.control}
                    name="notes"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Additional Notes</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Additional notes..." />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                {/* Action Buttons */}
                <div className="flex justify-end space-x-4">
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button 
                    type="submit" 
                    className="bg-blue-600 hover:bg-blue-700"
                    disabled={createRateMutation.isPending}
                  >
                    <Save className="h-4 w-4 mr-2" />
                    {createRateMutation.isPending ? "Saving..." : "Save Rate Card"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Existing Rates Display */}
      <Card>
        <CardHeader>
          <CardTitle>Existing Rate Cards</CardTitle>
        </CardHeader>
        <CardContent>
          {rates.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">
              No rate cards found. Create your first rate card using the button above.
            </p>
          ) : (
            <div className="space-y-4">
              {rates.map((rate: any) => (
                <div key={rate.id} className="border rounded-lg p-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-semibold">{rate.serviceType} - {rate.vehicleType}</h4>
                      <p className="text-sm text-muted-foreground">
                        Base Rate: ₹{rate.baseRate} | Client: {rate.clientId}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${rate.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                        {rate.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
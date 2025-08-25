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
import { Plus, Save, Trash2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { ActiveClient } from '@shared/schema';

const VEHICLE_TYPES = ['Sedan', 'Hatchback', 'SUV', 'MUV', 'Premium Sedan', 'Luxury Car', 'Tempo Traveller', 'Bus'];
const SERVICE_TYPES = ['Local', 'Outstation', 'Airport Transfer', 'Custom Trip'];

const rateCardSchema = z.object({
  clientId: z.string().min(1, 'Client is required'),
  effectiveDate: z.string().min(1, 'Effective date is required'),
  rates: z.array(z.object({
    serviceType: z.string().min(1, 'Service type is required'),
    vehicleType: z.string().min(1, 'Vehicle type is required'),
    baseRate: z.string().min(1, 'Base rate is required'),
    extraKmsRate: z.string().optional(),
    extraHourRate: z.string().optional(),
    dayAllowanceRate: z.string().optional(),
    nightAllowanceRate: z.string().optional(),
    tollFees: z.string().optional(),
    parkingFees: z.string().optional(),
  })).min(1, 'At least one rate entry is required'),
  gstPercentage: z.string().default('18.00'),
  isActive: z.boolean().default(true),
  notes: z.string().optional(),
});

type RateCardFormData = z.infer<typeof rateCardSchema>;

interface RateRow {
  id: string;
  serviceType: string;
  vehicleType: string;
  baseRate: string;
  extraKmsRate: string;
  extraHourRate: string;
  dayAllowanceRate: string;
  nightAllowanceRate: string;
  tollFees: string;
  parkingFees: string;
}

export default function TatgoStyleRateCard() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [rateRows, setRateRows] = useState<RateRow[]>([{
    id: '1',
    serviceType: 'Local',
    vehicleType: 'Sedan',
    baseRate: '',
    extraKmsRate: '',
    extraHourRate: '',
    dayAllowanceRate: '',
    nightAllowanceRate: '',
    tollFees: '',
    parkingFees: '',
  }]);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<RateCardFormData>({
    resolver: zodResolver(rateCardSchema),
    defaultValues: {
      clientId: '',
      effectiveDate: new Date().toISOString().split('T')[0],
      rates: [{
        serviceType: 'Local',
        vehicleType: 'Sedan',
        baseRate: '',
        extraKmsRate: '',
        extraHourRate: '',
        dayAllowanceRate: '',
        nightAllowanceRate: '',
        tollFees: '',
        parkingFees: '',
      }],
      gstPercentage: '18.00',
      isActive: true,
      notes: '',
    },
  });

  // Fetch active clients
  const { data: clients = [] } = useQuery<ActiveClient[]>({
    queryKey: ['/api/active-clients'],
  });

  const createRatesMutation = useMutation({
    mutationFn: async (data: RateCardFormData) => {
      const promises = data.rates.map(row => 
        fetch('/api/client-rates', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('auth-token')}`,
          },
          body: JSON.stringify({
            clientId: data.clientId,
            serviceType: row.serviceType,
            vehicleType: row.vehicleType,
            baseRate: parseFloat(row.baseRate),
            extraKmsRate: row.extraKmsRate ? parseFloat(row.extraKmsRate) : null,
            extraHourRate: row.extraHourRate ? parseFloat(row.extraHourRate) : null,
            dayAllowanceRate: row.dayAllowanceRate ? parseFloat(row.dayAllowanceRate) : null,
            nightAllowanceRate: row.nightAllowanceRate ? parseFloat(row.nightAllowanceRate) : null,
            tollFees: row.tollFees ? parseFloat(row.tollFees) : null,
            parkingFees: row.parkingFees ? parseFloat(row.parkingFees) : null,
            gstPercentage: parseFloat(data.gstPercentage),
            effectiveDate: new Date(data.effectiveDate).toISOString(),
            lastModified: new Date().toISOString(),
            isActive: data.isActive,
            notes: data.notes || null,
          }),
        }).then(response => {
          if (!response.ok) throw new Error('Failed to create rate card');
          return response.json();
        })
      );
      return Promise.all(promises);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/client-rates'] });
      setIsDialogOpen(false);
      setRateRows([{
        id: '1',
        serviceType: 'Local',
        vehicleType: 'Sedan',
        baseRate: '',
        extraKmsRate: '',
        extraHourRate: '',
        dayAllowanceRate: '',
        nightAllowanceRate: '',
        tollFees: '',
        parkingFees: '',
      }]);
      form.reset();
      toast({
        title: "Success",
        description: "Rate cards created successfully!",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create rate cards",
        variant: "destructive",
      });
    },
  });

  const addServiceRow = () => {
    const newRow: RateRow = {
      id: Date.now().toString(),
      serviceType: 'Local',
      vehicleType: 'Sedan',
      baseRate: '',
      extraKmsRate: '',
      extraHourRate: '',
      dayAllowanceRate: '',
      nightAllowanceRate: '',
      tollFees: '',
      parkingFees: '',
    };
    const newRows = [...rateRows, newRow];
    setRateRows(newRows);
    form.setValue('rates', newRows);
  };

  const removeServiceRow = (index: number) => {
    if (rateRows.length > 1) {
      const newRows = rateRows.filter((_, i) => i !== index);
      setRateRows(newRows);
      form.setValue('rates', newRows);
    }
  };

  const updateRateRow = (index: number, field: keyof RateRow, value: string) => {
    const newRows = [...rateRows];
    newRows[index][field] = value;
    setRateRows(newRows);
    form.setValue('rates', newRows);
  };

  const onSubmit = (data: RateCardFormData) => {
    const formattedData = {
      ...data,
      rates: rateRows.filter(row => row.serviceType && row.vehicleType && row.baseRate)
    };
    
    if (formattedData.rates.length === 0) {
      toast({
        title: "Error",
        description: "Please fill at least one complete rate row",
        variant: "destructive",
      });
      return;
    }
    
    createRatesMutation.mutate(formattedData);
  };

  return (
    <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
      <DialogTrigger asChild>
        <Button className="bg-blue-600 hover:bg-blue-700">
          <Plus className="h-4 w-4 mr-2" />
          Add Rate Card
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-7xl max-h-[95vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>TatGO Style Rate Card</DialogTitle>
          <DialogDescription>
            Create rate cards with TatGO's tabular format for different vehicle types and services.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            
            {/* Header Section */}
            <div className="grid md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="clientId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Company Name *</FormLabel>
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

            {/* TatGO Style Rate Structure */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">Rate Structure</h3>
                <Button type="button" onClick={addServiceRow} size="sm" variant="outline">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Service Row
                </Button>
              </div>

              {/* TatGO Table Header */}
              <div className="grid grid-cols-9 gap-2 text-sm font-medium">
                <div className="bg-blue-600 text-white p-3 text-center rounded">
                  SERVICE TYPE
                </div>
                <div className="bg-blue-500 text-white p-3 text-center rounded">
                  CAR TYPE
                </div>
                <div className="bg-green-600 text-white p-3 text-center rounded">
                  BASE RATE
                </div>
                <div className="bg-blue-400 text-white p-3 text-center rounded">
                  EXTRA KMS
                </div>
                <div className="bg-green-500 text-white p-3 text-center rounded">
                  EXTRA HRS
                </div>
                <div className="bg-orange-500 text-white p-3 text-center rounded">
                  DA - DAY
                </div>
                <div className="bg-purple-500 text-white p-3 text-center rounded">
                  DA - NIGHT
                </div>
                <div className="bg-orange-600 text-white p-3 text-center rounded">
                  TOLL FEES
                </div>
                <div className="bg-red-600 text-white p-3 text-center rounded">
                  PARKING
                </div>
              </div>

              {/* Rate Rows */}
              {rateRows.map((row, index) => (
                <div key={row.id} className="grid grid-cols-9 gap-2 items-center">
                  <Select 
                    value={row.serviceType} 
                    onValueChange={(value) => updateRateRow(index, 'serviceType', value)}
                  >
                    <SelectTrigger className="h-12">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {SERVICE_TYPES.map((type) => (
                        <SelectItem key={type} value={type}>{type}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  
                  <Select 
                    value={row.vehicleType} 
                    onValueChange={(value) => updateRateRow(index, 'vehicleType', value)}
                  >
                    <SelectTrigger className="h-12">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {VEHICLE_TYPES.map((type) => (
                        <SelectItem key={type} value={type}>{type}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  
                  <Input
                    value={row.baseRate}
                    onChange={(e) => updateRateRow(index, 'baseRate', e.target.value)}
                    placeholder="0"
                    type="number"
                    className="h-12 text-center"
                  />
                  
                  <Input
                    value={row.extraKmsRate}
                    onChange={(e) => updateRateRow(index, 'extraKmsRate', e.target.value)}
                    placeholder="0"
                    type="number"
                    className="h-12 text-center"
                  />
                  
                  <Input
                    value={row.extraHourRate}
                    onChange={(e) => updateRateRow(index, 'extraHourRate', e.target.value)}
                    placeholder="0"
                    type="number"
                    className="h-12 text-center"
                  />
                  
                  <Input
                    value={row.dayAllowanceRate}
                    onChange={(e) => updateRateRow(index, 'dayAllowanceRate', e.target.value)}
                    placeholder="0"
                    type="number"
                    className="h-12 text-center"
                  />
                  
                  <Input
                    value={row.nightAllowanceRate}
                    onChange={(e) => updateRateRow(index, 'nightAllowanceRate', e.target.value)}
                    placeholder="0"
                    type="number"
                    className="h-12 text-center"
                  />
                  
                  <Input
                    value={row.tollFees}
                    onChange={(e) => updateRateRow(index, 'tollFees', e.target.value)}
                    placeholder="0"
                    type="number"
                    className="h-12 text-center"
                  />
                  
                  <div className="flex items-center gap-2">
                    <Input
                      value={row.parkingFees}
                      onChange={(e) => updateRateRow(index, 'parkingFees', e.target.value)}
                      placeholder="0"
                      type="number"
                      className="h-12 text-center"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => removeServiceRow(index)}
                      disabled={rateRows.length === 1}
                      className="h-8 w-8 p-0"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            {/* Footer Options */}
            <div className="grid md:grid-cols-3 gap-4">
              <FormField
                control={form.control}
                name="gstPercentage"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>GST Percentage</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="18.00" type="number" step="0.01" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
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
                disabled={createRatesMutation.isPending}
              >
                <Save className="h-4 w-4 mr-2" />
                {createRatesMutation.isPending ? "Saving..." : "Save Rate Cards"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
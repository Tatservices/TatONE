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
import { Plus, Edit, Trash2, Save, X } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import type { ActiveClient, ClientRate, InsertClientRate } from '@shared/schema';
import { VEHICLE_TYPES, CAR_RENTAL_SERVICE_TYPES } from '@/types';

// TatGO Style Rate Form Schema
const tatgoRateSchema = z.object({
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

type TatgoRateFormData = z.infer<typeof tatgoRateSchema>;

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

export default function TatgoRateCard() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [rateRows, setRateRows] = useState<RateRow[]>([
    {
      id: '1',
      serviceType: 'Custom Entry',
      vehicleType: 'Sedan',
      baseRate: '',
      extraKmsRate: '',
      extraHourRate: '',
      dayAllowanceRate: '',
      nightAllowanceRate: '',
      tollFees: '',
      parkingFees: '',
    }
  ]);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<TatgoRateFormData>({
    resolver: zodResolver(tatgoRateSchema),
    defaultValues: {
      clientId: '',
      effectiveDate: new Date().toISOString().split('T')[0],
      rates: [],
      gstPercentage: '18.00',
      isActive: true,
      notes: '',
    },
  });

  // Fetch active clients
  const { data: activeClients } = useQuery<ActiveClient[]>({
    queryKey: ['/api/active-clients'],
  });

  // Create multiple rates mutation
  const createRatesMutation = useMutation({
    mutationFn: async (data: TatgoRateFormData) => {
      const promises = data.rates.map(rate => 
        apiRequest('POST', '/api/client-rates', {
          clientId: data.clientId,
          serviceType: rate.serviceType,
          vehicleType: rate.vehicleType,
          baseRate: rate.baseRate,
          extraKmsRate: rate.extraKmsRate || null,
          extraHourRate: rate.extraHourRate || null,
          dayAllowanceRate: rate.dayAllowanceRate || null,
          nightAllowanceRate: rate.nightAllowanceRate || null,
          tollFees: rate.tollFees || null,
          parkingFees: rate.parkingFees || null,
          gstPercentage: data.gstPercentage,
          effectiveDate: new Date(data.effectiveDate).toISOString(),
          isActive: data.isActive,
          notes: data.notes || null,
        })
      );
      return Promise.all(promises);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/client-rates'] });
      setIsDialogOpen(false);
      setRateRows([{
        id: '1',
        serviceType: 'Custom Entry',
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
      toast({ title: 'Success', description: 'Rate cards created successfully' });
    },
    onError: () => {
      toast({ title: 'Error', description: 'Failed to create rate cards', variant: 'destructive' });
    },
  });

  const addRateRow = () => {
    const newRow: RateRow = {
      id: Date.now().toString(),
      serviceType: 'Custom Entry',
      vehicleType: 'Sedan',
      baseRate: '',
      extraKmsRate: '',
      extraHourRate: '',
      dayAllowanceRate: '',
      nightAllowanceRate: '',
      tollFees: '',
      parkingFees: '',
    };
    setRateRows([...rateRows, newRow]);
  };

  const removeRateRow = (id: string) => {
    if (rateRows.length > 1) {
      setRateRows(rateRows.filter(row => row.id !== id));
    }
  };

  const updateRateRow = (id: string, field: keyof RateRow, value: string) => {
    setRateRows(rateRows.map(row => 
      row.id === id ? { ...row, [field]: value } : row
    ));
  };

  const onSubmit = (data: TatgoRateFormData) => {
    // Convert rateRows to the format expected by the form
    const formattedData = {
      ...data,
      rates: rateRows.map(row => ({
        serviceType: row.serviceType,
        vehicleType: row.vehicleType,
        baseRate: row.baseRate,
        extraKmsRate: row.extraKmsRate || undefined,
        extraHourRate: row.extraHourRate || undefined,
        dayAllowanceRate: row.dayAllowanceRate || undefined,
        nightAllowanceRate: row.nightAllowanceRate || undefined,
        tollFees: row.tollFees || undefined,
        parkingFees: row.parkingFees || undefined,
      }))
    };
    
    createRatesMutation.mutate(formattedData);
  };

  return (
    <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
      <DialogTrigger asChild>
        <Button className="bg-blue-600 hover:bg-blue-700 text-white">
          <Plus className="h-4 w-4 mr-2" />
          Add New Service Rate Card
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold text-blue-800">
            Add New Service Rate Card
          </DialogTitle>
          <DialogDescription>
            Fill in the rate structure with base rates, extra charges, and allowances. All values are in INR.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* Client and Date Selection */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="clientId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Company Name *</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select company..." />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {activeClients?.map(client => (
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
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* TatGO Style Rate Table */}
            <div className="bg-white border-2 border-blue-200 rounded-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-blue-800">Rate Structure</h3>
                <Button type="button" onClick={addRateRow} size="sm" className="bg-green-600 hover:bg-green-700">
                  <Plus className="h-4 w-4 mr-1" />
                  Add Service Row
                </Button>
              </div>

              {/* Table Header */}
              <div className="grid grid-cols-9 gap-2 mb-4">
                <div className="bg-blue-600 text-white p-3 rounded text-center font-bold text-sm">SERVICE</div>
                <div className="bg-blue-600 text-white p-3 rounded text-center font-bold text-sm">CAR TYPE</div>
                <div className="bg-blue-600 text-white p-3 rounded text-center font-bold text-sm">BASE RATE</div>
                <div className="bg-cyan-600 text-white p-3 rounded text-center font-bold text-sm">EXTRA KMS</div>
                <div className="bg-green-600 text-white p-3 rounded text-center font-bold text-sm">EXTRA HRS</div>
                <div className="bg-yellow-600 text-white p-3 rounded text-center font-bold text-sm">DA - DAY</div>
                <div className="bg-purple-600 text-white p-3 rounded text-center font-bold text-sm">DA - NIGHT</div>
                <div className="bg-orange-600 text-white p-3 rounded text-center font-bold text-sm">TOLL FEES</div>
                <div className="bg-red-600 text-white p-3 rounded text-center font-bold text-sm">PARKING</div>
              </div>

              {/* Rate Rows */}
              {rateRows.map((row, index) => (
                <div key={row.id} className="grid grid-cols-9 gap-2 mb-2 p-2 bg-gray-50 rounded-lg border relative">
                  {rateRows.length > 1 && (
                    <Button
                      type="button"
                      onClick={() => removeRateRow(row.id)}
                      size="sm"
                      variant="destructive"
                      className="absolute -top-2 -right-2 h-6 w-6 rounded-full p-0"
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  )}
                  
                  <Select value={row.serviceType} onValueChange={(value) => updateRateRow(row.id, 'serviceType', value)}>
                    <SelectTrigger className="h-10">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CAR_RENTAL_SERVICE_TYPES.filter(type => type !== "Select Service").map((serviceType) => (
                        <SelectItem key={serviceType} value={serviceType}>
                          {serviceType}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Select value={row.vehicleType} onValueChange={(value) => updateRateRow(row.id, 'vehicleType', value)}>
                    <SelectTrigger className="h-10">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {VEHICLE_TYPES.map((vehicleType) => (
                        <SelectItem key={vehicleType} value={vehicleType}>
                          {vehicleType}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Input
                    placeholder="₹ Amount"
                    value={row.baseRate}
                    onChange={(e) => updateRateRow(row.id, 'baseRate', e.target.value)}
                    className="h-10 text-center"
                  />

                  <Input
                    placeholder="₹ Per Km"
                    value={row.extraKmsRate}
                    onChange={(e) => updateRateRow(row.id, 'extraKmsRate', e.target.value)}
                    className="h-10 text-center"
                  />

                  <Input
                    placeholder="₹ Per Hr"
                    value={row.extraHourRate}
                    onChange={(e) => updateRateRow(row.id, 'extraHourRate', e.target.value)}
                    className="h-10 text-center"
                  />

                  <Input
                    placeholder="₹ Per Day"
                    value={row.dayAllowanceRate}
                    onChange={(e) => updateRateRow(row.id, 'dayAllowanceRate', e.target.value)}
                    className="h-10 text-center"
                  />

                  <Input
                    placeholder="₹ Per Night"
                    value={row.nightAllowanceRate}
                    onChange={(e) => updateRateRow(row.id, 'nightAllowanceRate', e.target.value)}
                    className="h-10 text-center"
                  />

                  <Input
                    placeholder="₹ Amount"
                    value={row.tollFees}
                    onChange={(e) => updateRateRow(row.id, 'tollFees', e.target.value)}
                    className="h-10 text-center"
                  />

                  <Input
                    placeholder="₹ Amount"
                    value={row.parkingFees}
                    onChange={(e) => updateRateRow(row.id, 'parkingFees', e.target.value)}
                    className="h-10 text-center"
                  />
                </div>
              ))}
            </div>

            {/* GST and Notes */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="gstPercentage"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>GST Percentage</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="18.00" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="isActive"
                render={({ field }) => (
                  <FormItem className="flex items-center space-x-2">
                    <FormLabel>Active Status</FormLabel>
                    <FormControl>
                      <Switch checked={field.value} onCheckedChange={field.onChange} />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>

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
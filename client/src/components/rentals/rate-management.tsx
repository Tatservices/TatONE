import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Edit, Trash2, CalendarDays, User, Star } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import type { ActiveClient, ClientRate, InsertClientRate } from '@shared/schema';
import { VEHICLE_TYPES, CAR_RENTAL_SERVICE_TYPES } from '@/types';

const rateFormSchema = z.object({
  clientId: z.string().min(1, 'Client is required'),
  serviceType: z.string().min(1, 'Service type is required'),
  vehicleType: z.string().min(1, 'Vehicle type is required'),
  baseRate: z.string().min(1, 'Base rate is required'),
  extraHourRate: z.string().optional(),
  dayAllowanceRate: z.string().optional(),
  nightAllowanceRate: z.string().optional(),
  tollFees: z.string().optional(),
  parkingFees: z.string().optional(),
  gstPercentage: z.string().default('18.00'),
  effectiveDate: z.string().min(1, 'Effective date is required'),
  isActive: z.boolean().default(true),
  notes: z.string().optional(),
});

type RateFormData = z.infer<typeof rateFormSchema>;

export default function RateManagement() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingRate, setEditingRate] = useState<ClientRate | null>(null);
  const [filterServiceType, setFilterServiceType] = useState<string>('All');
  const [filterVehicleType, setFilterVehicleType] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<RateFormData>({
    resolver: zodResolver(rateFormSchema),
    defaultValues: {
      serviceType: 'Custom Entry',
      vehicleType: 'Sedan',
      gstPercentage: '18.00',
      effectiveDate: new Date().toISOString().split('T')[0],
      isActive: true,
    },
  });

  // Fetch active clients
  const { data: activeClients } = useQuery<ActiveClient[]>({
    queryKey: ['/api/active-clients'],
  });

  // Fetch client rates
  const { data: clientRates, isLoading } = useQuery<ClientRate[]>({
    queryKey: ['/api/client-rates'],
  });

  // Create rate mutation
  const createRateMutation = useMutation({
    mutationFn: (data: InsertClientRate) => apiRequest('POST', '/api/client-rates', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/client-rates'] });
      setIsDialogOpen(false);
      form.reset({
        serviceType: 'Car Rental',
        gstPercentage: '18.00',
        effectiveDate: new Date().toISOString().split('T')[0],
        isActive: true,
      });
      toast({ title: 'Success', description: 'Rate card created successfully' });
    },
    onError: () => {
      toast({ title: 'Error', description: 'Failed to create rate card', variant: 'destructive' });
    },
  });

  // Update rate mutation
  const updateRateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<InsertClientRate> }) => 
      apiRequest('PUT', `/api/client-rates/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/client-rates'] });
      setIsDialogOpen(false);
      setEditingRate(null);
      form.reset({
        serviceType: 'Car Rental',
        gstPercentage: '18.00',
        effectiveDate: new Date().toISOString().split('T')[0],
        isActive: true,
      });
      toast({ title: 'Success', description: 'Rate card updated successfully' });
    },
    onError: () => {
      toast({ title: 'Error', description: 'Failed to update rate card', variant: 'destructive' });
    },
  });

  // Delete rate mutation
  const deleteRateMutation = useMutation({
    mutationFn: (id: string) => apiRequest('DELETE', `/api/client-rates/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/client-rates'] });
      toast({ title: 'Success', description: 'Rate card deleted successfully' });
    },
    onError: () => {
      toast({ title: 'Error', description: 'Failed to delete rate card', variant: 'destructive' });
    },
  });

  const onSubmit = (data: RateFormData) => {
    const rateData: InsertClientRate = {
      clientId: data.clientId,
      serviceType: data.serviceType,
      vehicleType: data.vehicleType || null,
      baseRate: data.baseRate,
      extraHourRate: data.extraHourRate || null,
      dayAllowanceRate: data.dayAllowanceRate || null,
      nightAllowanceRate: data.nightAllowanceRate || null,
      tollFees: data.tollFees || null,
      parkingFees: data.parkingFees || null,
      gstPercentage: data.gstPercentage,
      effectiveDate: new Date(data.effectiveDate),
      isActive: data.isActive,
      notes: data.notes || null,
    };

    if (editingRate) {
      updateRateMutation.mutate({ id: editingRate.id, data: rateData });
    } else {
      createRateMutation.mutate(rateData);
    }
  };

  const handleEdit = (rate: ClientRate) => {
    setEditingRate(rate);
    form.reset({
      clientId: rate.clientId || '',
      serviceType: rate.serviceType,
      vehicleType: rate.vehicleType || '',
      baseRate: rate.baseRate || '',
      extraHourRate: rate.extraHourRate || '',
      dayAllowanceRate: rate.dayAllowanceRate || '',
      nightAllowanceRate: rate.nightAllowanceRate || '',
      tollFees: rate.tollFees || '',
      parkingFees: rate.parkingFees || '',
      gstPercentage: rate.gstPercentage || '18.00',
      effectiveDate: rate.effectiveDate ? new Date(rate.effectiveDate).toISOString().split('T')[0] : '',
      isActive: rate.isActive || true,
      notes: rate.notes || '',
    });
    setIsDialogOpen(true);
  };

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this rate card?')) {
      deleteRateMutation.mutate(id);
    }
  };

  const getClientName = (clientId: string) => {
    const client = activeClients?.find(c => c.id === clientId);
    return client?.companyName || 'Unknown Client';
  };

  const formatCurrency = (amount: string | null) => {
    if (!amount) return '₹0.00';
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(parseFloat(amount));
  };

  return (
    <div className="space-y-6">
      {/* Header with Enhanced Title */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-500 text-white p-6 rounded-2xl shadow-lg">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold">Multi-Vehicle Rate Management</h1>
            <p className="text-sm opacity-90">Comprehensive rate cards for all vehicle types and service categories</p>
            <div className="mt-2 flex items-center gap-4 text-xs">
              <span className="bg-white/20 px-2 py-1 rounded">📊 {clientRates?.length || 0} Rate Cards</span>
              <span className="bg-white/20 px-2 py-1 rounded">🚗 {VEHICLE_TYPES.length} Vehicle Types</span>
              <span className="bg-white/20 px-2 py-1 rounded">🏢 {activeClients?.length || 0} Active Clients</span>
            </div>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button 
                className="bg-white text-blue-600 hover:bg-blue-50"
                onClick={() => {
                  setEditingRate(null);
                  form.reset({
                    serviceType: 'Car Rental',
                    gstPercentage: '18.00',
                    effectiveDate: new Date().toISOString().split('T')[0],
                    isActive: true,
                  });
                }}
                data-testid="button-add-rate"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add New Service Rate Card
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>
                  {editingRate ? 'Edit Service Rate Card' : 'Add New Service Rate Card'}
                </DialogTitle>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Client Selection */}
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

                    {/* Effective Date */}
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

                  {/* Service Type Grid - TatGO Style */}
                  <div className="bg-blue-50 border border-blue-200 p-6 rounded-xl">
                    <h3 className="font-bold mb-6 flex items-center gap-3 text-blue-900">
                      <span className="bg-blue-600 text-white px-3 py-1.5 rounded-lg text-sm font-medium">SERVICE TYPE</span>
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="serviceType"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Service Type *</FormLabel>
                            <Select value={field.value} onValueChange={field.onChange}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {CAR_RENTAL_SERVICE_TYPES.filter(type => type !== "Select Service").map((serviceType) => (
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
                        name="vehicleType"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Vehicle Type</FormLabel>
                            <Select value={field.value} onValueChange={field.onChange}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select vehicle type..." />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {VEHICLE_TYPES.map((vehicleType) => (
                                  <SelectItem key={vehicleType} value={vehicleType}>
                                    {vehicleType}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>

                  {/* Rates Grid - Matching TATGO style */}
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 text-center">
                      <div className="bg-blue-600 text-white p-2 rounded font-semibold text-xs">EXTRA HRS</div>
                      <div className="bg-blue-600 text-white p-2 rounded font-semibold text-xs">DA - DAY</div>
                      <div className="bg-blue-600 text-white p-2 rounded font-semibold text-xs">DA - NIGHT</div>
                      <div className="bg-blue-600 text-white p-2 rounded font-semibold text-xs">TOLL FEES</div>
                      <div className="bg-blue-600 text-white p-2 rounded font-semibold text-xs">PARKING FEES</div>
                      <div className="bg-blue-600 text-white p-2 rounded font-semibold text-xs">GST %</div>

                      <FormField
                        control={form.control}
                        name="extraHourRate"
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Input {...field} placeholder="₹ Per Hr" className="text-center" />
                            </FormControl>
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="dayAllowanceRate"
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Input {...field} placeholder="₹ Per Day" className="text-center" />
                            </FormControl>
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="nightAllowanceRate"
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Input {...field} placeholder="₹ Per Night" className="text-center" />
                            </FormControl>
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="tollFees"
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Input {...field} placeholder="₹ Amount" className="text-center" />
                            </FormControl>
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="parkingFees"
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Input {...field} placeholder="₹ Amount" className="text-center" />
                            </FormControl>
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="gstPercentage"
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Input {...field} placeholder="18%" className="text-center" />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>

                  {/* Base Rate */}
                  <FormField
                    control={form.control}
                    name="baseRate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Base Rate *</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Enter base rate" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Notes and Active Status */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="notes"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Notes</FormLabel>
                          <FormControl>
                            <Textarea {...field} placeholder="Additional notes..." rows={3} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="isActive"
                      render={({ field }) => (
                        <FormItem className="flex flex-col justify-center">
                          <FormLabel>Active Status</FormLabel>
                          <FormControl>
                            <div className="flex items-center space-x-2">
                              <Switch
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                              <span className="text-sm text-gray-600">
                                {field.value ? 'Active' : 'Inactive'}
                              </span>
                            </div>
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </div>

                  {/* Form Actions */}
                  <div className="flex gap-4 justify-end pt-4 border-t">
                    <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button 
                      type="submit" 
                      className="bg-blue-600 hover:bg-blue-700"
                      disabled={createRateMutation.isPending || updateRateMutation.isPending}
                    >
                      {editingRate ? 'Update Rate Card' : 'Save Rate Card'}
                    </Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Filters and Search */}
      <div className="bg-white p-4 rounded-lg shadow-sm border">
        <div className="flex flex-wrap gap-4 items-center">
          <div className="flex-1 min-w-64">
            <Input
              placeholder="Search by client name, service type, or vehicle..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="max-w-md"
            />
          </div>
          <Select value={filterServiceType} onValueChange={setFilterServiceType}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Filter by service" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="All">All Services</SelectItem>
              <SelectItem value="Car Rental">Car Rental</SelectItem>
              <SelectItem value="Housekeeping">Housekeeping</SelectItem>
              <SelectItem value="Security">Security</SelectItem>
              <SelectItem value="Maintenance">Maintenance</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filterVehicleType} onValueChange={setFilterVehicleType}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Filter by vehicle" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="All">All Vehicles</SelectItem>
              {VEHICLE_TYPES.map((vehicleType) => (
                <SelectItem key={vehicleType} value={vehicleType}>
                  {vehicleType}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Rate Cards List */}
      <div className="space-y-4">
        {isLoading ? (
          <div className="text-center py-8">Loading rate cards...</div>
        ) : clientRates && clientRates.length > 0 ? (
          clientRates
            .filter(rate => {
              const matchesSearch = searchQuery === '' || 
                getClientName(rate.clientId!).toLowerCase().includes(searchQuery.toLowerCase()) ||
                rate.serviceType.toLowerCase().includes(searchQuery.toLowerCase()) ||
                (rate.vehicleType && rate.vehicleType.toLowerCase().includes(searchQuery.toLowerCase()));
              
              const matchesServiceType = filterServiceType === 'All' || rate.serviceType === filterServiceType;
              const matchesVehicleType = filterVehicleType === 'All' || rate.vehicleType === filterVehicleType;
              
              return matchesSearch && matchesServiceType && matchesVehicleType;
            })
            .map((rate) => (
            <Card key={rate.id} className="shadow-md hover:shadow-lg transition-shadow">
              <CardHeader className="bg-gradient-to-r from-gray-50 to-gray-100 border-b">
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-lg font-semibold text-blue-900 flex items-center gap-2">
                      <Star className="h-5 w-5 text-blue-600" />
                      {getClientName(rate.clientId!)} - {rate.serviceType}
                      {rate.vehicleType && ` (${rate.vehicleType})`}
                    </CardTitle>
                    <div className="flex items-center gap-4 text-sm text-gray-600 mt-2">
                      <span className="flex items-center gap-1">
                        <CalendarDays className="h-4 w-4" />
                        Effective: {new Date(rate.effectiveDate!).toLocaleDateString()}
                      </span>
                      {rate.lastModified && (
                        <span className="flex items-center gap-1">
                          <CalendarDays className="h-4 w-4" />
                          Modified: {new Date(rate.lastModified).toLocaleDateString()}
                        </span>
                      )}
                      {rate.modifiedBy && (
                        <span className="flex items-center gap-1">
                          <User className="h-4 w-4" />
                          By: {rate.modifiedBy}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                      rate.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {rate.isActive ? 'Active' : 'Inactive'}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleEdit(rate)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDelete(rate.id)}
                      className="text-red-600 hover:text-red-800"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-4">
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 text-sm">
                  <div className="bg-blue-50 p-3 rounded border border-blue-200">
                    <div className="font-medium text-blue-900 text-xs mb-1">BASE RATE</div>
                    <div className="text-lg font-bold text-blue-600">
                      {formatCurrency(rate.baseRate)}
                    </div>
                  </div>
                  <div className="bg-orange-50 p-3 rounded border border-orange-200">
                    <div className="font-medium text-orange-900 text-xs mb-1">EXTRA HR</div>
                    <div className="font-semibold text-orange-600">
                      {formatCurrency(rate.extraHourRate)}
                    </div>
                  </div>
                  <div className="bg-green-50 p-3 rounded border border-green-200">
                    <div className="font-medium text-green-900 text-xs mb-1">DA - DAY</div>
                    <div className="font-semibold text-green-600">
                      {formatCurrency(rate.dayAllowanceRate)}
                    </div>
                  </div>
                  <div className="bg-purple-50 p-3 rounded border border-purple-200">
                    <div className="font-medium text-purple-900 text-xs mb-1">DA - NIGHT</div>
                    <div className="font-semibold text-purple-600">
                      {formatCurrency(rate.nightAllowanceRate)}
                    </div>
                  </div>
                  <div className="bg-red-50 p-3 rounded border border-red-200">
                    <div className="font-medium text-red-900 text-xs mb-1">TOLL FEES</div>
                    <div className="font-semibold text-red-600">
                      {formatCurrency(rate.tollFees)}
                    </div>
                  </div>
                  <div className="bg-indigo-50 p-3 rounded border border-indigo-200">
                    <div className="font-medium text-indigo-900 text-xs mb-1">GST ({rate.gstPercentage}%)</div>
                    <div className="font-semibold text-indigo-600">
                      {rate.baseRate ? formatCurrency((parseFloat(rate.baseRate) * parseFloat(rate.gstPercentage || '18') / 100).toString()) : '₹0.00'}
                    </div>
                  </div>
                  <div className="bg-gray-50 p-3 rounded">
                    <div className="font-medium text-gray-700">DA Day</div>
                    <div className="font-semibold">
                      {formatCurrency(rate.dayAllowanceRate)}
                    </div>
                  </div>
                  <div className="bg-gray-50 p-3 rounded">
                    <div className="font-medium text-gray-700">DA Night</div>
                    <div className="font-semibold">
                      {formatCurrency(rate.nightAllowanceRate)}
                    </div>
                  </div>
                  <div className="bg-gray-50 p-3 rounded">
                    <div className="font-medium text-gray-700">Toll</div>
                    <div className="font-semibold">
                      {formatCurrency(rate.tollFees)}
                    </div>
                  </div>
                  <div className="bg-gray-50 p-3 rounded">
                    <div className="font-medium text-gray-700">GST</div>
                    <div className="font-semibold">
                      {rate.gstPercentage}%
                    </div>
                  </div>
                </div>
                {rate.notes && (
                  <div className="mt-4 p-3 bg-yellow-50 border-l-4 border-yellow-200">
                    <div className="text-sm text-yellow-800">{rate.notes}</div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))
        ) : (
          <Card className="p-8">
            <div className="text-center text-gray-500">
              <div className="text-4xl mb-4">📋</div>
              <div className="text-lg font-medium mb-2">No rate cards found</div>
              <div className="text-sm">Click "Add New Service Rate Card" to create your first rate card</div>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
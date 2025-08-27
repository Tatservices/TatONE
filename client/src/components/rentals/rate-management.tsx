import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import type { ActiveClient, ClientRate } from '@shared/schema';
import { VEHICLE_TYPES } from '@/types';
import { Plus, CreditCard, Edit, Trash2, Grid3X3, FileSpreadsheet } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import MultiCategoryRateCard from './multi-category-rate-card';
import RateCardExcelImport from './rate-card-excel-import';

const SERVICE_TYPES = ['Local', 'Outstation', 'Airport Transfer', 'Custom Trip'];

const rateFormSchema = z.object({
  clientId: z.string().min(1, 'Client is required'),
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
  effectiveDate: z.string().min(1, 'Effective date is required'),
  isActive: z.boolean().default(true),
  notes: z.string().optional(),
});

type RateFormData = z.infer<typeof rateFormSchema>;

export default function RateManagement() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isMultiCategoryOpen, setIsMultiCategoryOpen] = useState(false);
  const [isExcelImportOpen, setIsExcelImportOpen] = useState(false);
  const [selectedRate, setSelectedRate] = useState<ClientRate | null>(null);

  // Fetch active clients
  const { data: activeClients } = useQuery<ActiveClient[]>({
    queryKey: ['/api/active-clients'],
  });

  // Fetch client rates
  const { data: clientRates } = useQuery<ClientRate[]>({
    queryKey: ['/api/client-rates'],
  });

  const getClientName = (clientId: string) => {
    const client = activeClients?.find(c => c.id === clientId);
    return client?.companyName || 'Unknown Client';
  };

  const formatCurrency = (amount: string | null) => {
    if (!amount) return '₹0.00';
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(parseFloat(amount));
  };

  // Create rate mutation
  const createRateMutation = useMutation({
    mutationFn: async (data: RateFormData) => {
      return await apiRequest('POST', '/api/client-rates', data);
    },
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Rate card created successfully',
      });
      queryClient.invalidateQueries({ queryKey: ['/api/client-rates'] });
      setIsCreateDialogOpen(false);
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to create rate card',
        variant: 'destructive',
      });
    },
  });

  // Update rate mutation
  const updateRateMutation = useMutation({
    mutationFn: async (data: { id: string; rate: Partial<RateFormData> }) => {
      return await apiRequest('PUT', `/api/client-rates/${data.id}`, data.rate);
    },
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Rate card updated successfully',
      });
      queryClient.invalidateQueries({ queryKey: ['/api/client-rates'] });
      setIsEditDialogOpen(false);
      setSelectedRate(null);
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to update rate card',
        variant: 'destructive',
      });
    },
  });

  // Delete rate mutation
  const deleteRateMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest('DELETE', `/api/client-rates/${id}`);
    },
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Rate card deleted successfully',
      });
      queryClient.invalidateQueries({ queryKey: ['/api/client-rates'] });
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to delete rate card',
        variant: 'destructive',
      });
    },
  });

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
          <div>
            <div className="flex gap-3">
              <Button 
                className="bg-white text-blue-600 hover:bg-blue-50 font-semibold px-6 py-3 shadow-lg"
                onClick={() => setIsExcelImportOpen(true)}
              >
                <FileSpreadsheet className="w-5 h-5 mr-2" />
                Excel Import
              </Button>
              
              <Button 
                variant="outline"
                className="bg-white text-gray-700 hover:bg-gray-50 font-semibold px-6 py-3 shadow-lg"
                onClick={() => setIsMultiCategoryOpen(true)}
              >
                <Grid3X3 className="w-5 h-5 mr-2" />
                Multi-Category
              </Button>
              
              <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" className="bg-white text-gray-700 hover:bg-gray-50 font-semibold px-4 py-3 shadow-lg">
                    <Plus className="w-5 h-5 mr-2" />
                    Single Rate
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Create Single Rate Card</DialogTitle>
                  </DialogHeader>
                  <RateCardForm
                    onSubmit={createRateMutation.mutate}
                    isLoading={createRateMutation.isPending}
                    clients={activeClients || []}
                    onCancel={() => setIsCreateDialogOpen(false)}
                  />
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </div>
      </div>
      
      {/* Rate Cards Display - Table Format */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        {clientRates && clientRates.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Client</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Service Type</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Vehicle</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Base Rate</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Extra Hr</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">DA Day</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">DA Night</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">GST</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {clientRates.map((rate) => (
                  <tr key={rate.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">{getClientName(rate.clientId || '')}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                        {rate.serviceType}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        {rate.vehicleType}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-semibold">
                      {formatCurrency(rate.baseRate)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {formatCurrency(rate.extraHourRate)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {formatCurrency(rate.dayAllowanceRate)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {formatCurrency(rate.nightAllowanceRate)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {rate.gstPercentage}%
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <Switch checked={rate.isActive || false} disabled />
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                      <Button 
                        size="sm" 
                        variant="outline" 
                        className="text-xs px-2" 
                        title="Edit"
                        onClick={() => {
                          setSelectedRate(rate);
                          setIsEditDialogOpen(true);
                        }}
                      >
                        <Edit className="h-3 w-3" />
                      </Button>
                      <Button 
                        size="sm" 
                        variant="destructive" 
                        className="text-xs px-2" 
                        title="Delete"
                        onClick={() => {
                          if (window.confirm('Are you sure you want to delete this rate card?')) {
                            deleteRateMutation.mutate(rate.id);
                          }
                        }}
                        disabled={deleteRateMutation.isPending}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Card className="p-8 col-span-full">
            <div className="text-center text-gray-500">
              <div className="text-4xl mb-4">📋</div>
              <div className="text-lg font-medium mb-2">No rate cards found</div>
              <div className="text-sm">Use the TatGO Rate Card button above to create your first rate card</div>
            </div>
          </Card>
        )}
      </div>
      
      {/* Edit Rate Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Rate Card</DialogTitle>
          </DialogHeader>
          {selectedRate && (
            <RateCardForm
              initialData={selectedRate}
              onSubmit={(data) => updateRateMutation.mutate({ id: selectedRate.id, rate: data })}
              isLoading={updateRateMutation.isPending}
              clients={activeClients || []}
              onCancel={() => {
                setIsEditDialogOpen(false);
                setSelectedRate(null);
              }}
            />
          )}
        </DialogContent>
      </Dialog>
      
      {/* Multi-Category Rate Card Dialog */}
      <MultiCategoryRateCard 
        isOpen={isMultiCategoryOpen} 
        onClose={() => setIsMultiCategoryOpen(false)} 
      />
      
      {/* Excel Import Dialog */}
      <RateCardExcelImport 
        isOpen={isExcelImportOpen} 
        onClose={() => setIsExcelImportOpen(false)} 
      />
    </div>
  );
}

// Rate Card Form Component
interface RateCardFormProps {
  initialData?: ClientRate;
  onSubmit: (data: RateFormData) => void;
  isLoading: boolean;
  clients: ActiveClient[];
  onCancel: () => void;
}

function RateCardForm({ initialData, onSubmit, isLoading, clients, onCancel }: RateCardFormProps) {
  const form = useForm<RateFormData>({
    resolver: zodResolver(rateFormSchema),
    defaultValues: {
      clientId: initialData?.clientId || '',
      serviceType: initialData?.serviceType || '',
      vehicleType: initialData?.vehicleType || '',
      baseRate: initialData?.baseRate || '',
      extraKmsRate: initialData?.extraKmsRate || '',
      extraHourRate: initialData?.extraHourRate || '',
      dayAllowanceRate: initialData?.dayAllowanceRate || '',
      nightAllowanceRate: initialData?.nightAllowanceRate || '',
      tollFees: initialData?.tollFees || '',
      parkingFees: initialData?.parkingFees || '',
      gstPercentage: initialData?.gstPercentage || '18.00',
      effectiveDate: initialData?.effectiveDate 
        ? new Date(initialData.effectiveDate).toISOString().split('T')[0] 
        : new Date().toISOString().split('T')[0],
      isActive: initialData?.isActive ?? true,
      notes: initialData?.notes || '',
    },
  });

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                  <Input type="date" {...field} />
                </FormControl>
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
                    <SelectTrigger>
                      <SelectValue placeholder="Select service type" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {SERVICE_TYPES.map((type) => (
                      <SelectItem key={type} value={type}>
                        {type}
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
                <FormLabel>Vehicle Type *</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select vehicle type" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {VEHICLE_TYPES.map((type) => (
                      <SelectItem key={type} value={type}>
                        {type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <FormField
            control={form.control}
            name="baseRate"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Base Rate (₹) *</FormLabel>
                <FormControl>
                  <Input type="number" placeholder="1000" {...field} />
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
                <FormLabel>Extra Km Rate (₹)</FormLabel>
                <FormControl>
                  <Input type="number" placeholder="10" {...field} />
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
                <FormLabel>Extra Hour Rate (₹)</FormLabel>
                <FormControl>
                  <Input type="number" placeholder="50" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <FormField
            control={form.control}
            name="dayAllowanceRate"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Day Allowance (₹)</FormLabel>
                <FormControl>
                  <Input type="number" placeholder="300" {...field} />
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
                <FormLabel>Night Allowance (₹)</FormLabel>
                <FormControl>
                  <Input type="number" placeholder="400" {...field} />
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
                <FormLabel>GST Percentage (%)</FormLabel>
                <FormControl>
                  <Input type="number" placeholder="18.00" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="tollFees"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Toll Fees (₹)</FormLabel>
                <FormControl>
                  <Input type="number" placeholder="0" {...field} />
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
                <FormLabel>Parking Fees (₹)</FormLabel>
                <FormControl>
                  <Input type="number" placeholder="0" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="notes"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Notes</FormLabel>
              <FormControl>
                <Input placeholder="Additional notes..." {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex justify-end gap-2 pt-4">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" disabled={isLoading}>
            {isLoading ? 'Saving...' : initialData ? 'Update Rate Card' : 'Create Rate Card'}
          </Button>
        </div>
      </form>
    </Form>
  );
}
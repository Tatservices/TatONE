import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import type { ActiveClient } from '@shared/schema';
import { VEHICLE_TYPES } from '@/types';
import { Plus, Save, Trash2, Copy } from 'lucide-react';

const SERVICE_TYPES = ['Local', 'Outstation', 'Airport Transfer', 'Custom Trip'];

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
  gstPercentage: string;
  notes: string;
}

interface MultiCategoryRateCardProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function MultiCategoryRateCard({ isOpen, onClose }: MultiCategoryRateCardProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedClientId, setSelectedClientId] = useState<string>('');
  const [effectiveDate, setEffectiveDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [rateRows, setRateRows] = useState<RateRow[]>([
    {
      id: '1',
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
      notes: ''
    }
  ]);

  // Fetch active clients
  const { data: activeClients } = useQuery<ActiveClient[]>({
    queryKey: ['/api/active-clients'],
  });

  // Create rates mutation
  const createRatesMutation = useMutation({
    mutationFn: async (data: { clientId: string; rates: RateRow[]; effectiveDate: string }) => {
      const promises = data.rates
        .filter(rate => rate.serviceType && rate.vehicleType && rate.baseRate) // Only submit complete rows
        .map(rate => 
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
            gstPercentage: rate.gstPercentage || '18.00',
            effectiveDate: data.effectiveDate,
            isActive: true,
            notes: rate.notes || null,
          })
        );
      return Promise.all(promises);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/client-rates'] });
      toast({
        title: 'Success',
        description: 'Rate cards created successfully',
      });
      onClose();
      resetForm();
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to create rate cards',
        variant: 'destructive',
      });
    },
  });

  const resetForm = () => {
    setSelectedClientId('');
    setEffectiveDate(new Date().toISOString().split('T')[0]);
    setRateRows([{
      id: '1',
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
      notes: ''
    }]);
  };

  const addNewRow = () => {
    const newRow: RateRow = {
      id: Date.now().toString(),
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
      notes: ''
    };
    setRateRows([...rateRows, newRow]);
  };

  const removeRow = (id: string) => {
    if (rateRows.length > 1) {
      setRateRows(rateRows.filter(row => row.id !== id));
    }
  };

  const updateRow = (id: string, field: keyof RateRow, value: string) => {
    setRateRows(rateRows.map(row => 
      row.id === id ? { ...row, [field]: value } : row
    ));
  };

  const duplicateRow = (id: string) => {
    const rowToDuplicate = rateRows.find(row => row.id === id);
    if (rowToDuplicate) {
      const newRow = { ...rowToDuplicate, id: Date.now().toString() };
      const rowIndex = rateRows.findIndex(row => row.id === id);
      const newRows = [...rateRows];
      newRows.splice(rowIndex + 1, 0, newRow);
      setRateRows(newRows);
    }
  };

  const handleSubmit = () => {
    if (!selectedClientId) {
      toast({
        title: 'Error',
        description: 'Please select a client',
        variant: 'destructive',
      });
      return;
    }

    const validRows = rateRows.filter(row => row.serviceType && row.vehicleType && row.baseRate);
    if (validRows.length === 0) {
      toast({
        title: 'Error',
        description: 'Please fill at least one complete rate row',
        variant: 'destructive',
      });
      return;
    }

    createRatesMutation.mutate({
      clientId: selectedClientId,
      rates: validRows,
      effectiveDate
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-7xl max-h-[95vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Multi-Category Rate Card Creation</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Header Configuration */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-gray-50 rounded-lg">
            <div className="space-y-2">
              <Label htmlFor="client">Client *</Label>
              <Select value={selectedClientId} onValueChange={setSelectedClientId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select client" />
                </SelectTrigger>
                <SelectContent>
                  {activeClients?.map((client) => (
                    <SelectItem key={client.id} value={client.id}>
                      {client.companyName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="effectiveDate">Effective Date *</Label>
              <Input
                type="date"
                value={effectiveDate}
                onChange={(e) => setEffectiveDate(e.target.value)}
              />
            </div>
          </div>

          {/* Rate Table */}
          <div className="border rounded-lg overflow-hidden">
            <div className="bg-gray-100 p-3 font-semibold">
              Rate Configuration ({rateRows.length} rows)
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="border p-2 text-xs font-medium">Service Type *</th>
                    <th className="border p-2 text-xs font-medium">Vehicle Type *</th>
                    <th className="border p-2 text-xs font-medium">Base Rate (₹) *</th>
                    <th className="border p-2 text-xs font-medium">Extra KM (₹)</th>
                    <th className="border p-2 text-xs font-medium">Extra Hr (₹)</th>
                    <th className="border p-2 text-xs font-medium">Day Allow (₹)</th>
                    <th className="border p-2 text-xs font-medium">Night Allow (₹)</th>
                    <th className="border p-2 text-xs font-medium">Toll (₹)</th>
                    <th className="border p-2 text-xs font-medium">Parking (₹)</th>
                    <th className="border p-2 text-xs font-medium">GST (%)</th>
                    <th className="border p-2 text-xs font-medium">Notes</th>
                    <th className="border p-2 text-xs font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {rateRows.map((row, index) => (
                    <tr key={row.id} className={`${index % 2 === 0 ? 'bg-white' : 'bg-gray-25'}`}>
                      <td className="border p-1">
                        <Select value={row.serviceType} onValueChange={(value) => updateRow(row.id, 'serviceType', value)}>
                          <SelectTrigger className="h-8 text-xs">
                            <SelectValue placeholder="Select" />
                          </SelectTrigger>
                          <SelectContent>
                            {SERVICE_TYPES.map((type) => (
                              <SelectItem key={type} value={type}>{type}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </td>
                      <td className="border p-1">
                        <Select value={row.vehicleType} onValueChange={(value) => updateRow(row.id, 'vehicleType', value)}>
                          <SelectTrigger className="h-8 text-xs">
                            <SelectValue placeholder="Select" />
                          </SelectTrigger>
                          <SelectContent>
                            {VEHICLE_TYPES.map((type) => (
                              <SelectItem key={type} value={type}>{type}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </td>
                      <td className="border p-1">
                        <Input
                          type="number"
                          placeholder="1000"
                          className="h-8 text-xs"
                          value={row.baseRate}
                          onChange={(e) => updateRow(row.id, 'baseRate', e.target.value)}
                        />
                      </td>
                      <td className="border p-1">
                        <Input
                          type="number"
                          placeholder="10"
                          className="h-8 text-xs"
                          value={row.extraKmsRate}
                          onChange={(e) => updateRow(row.id, 'extraKmsRate', e.target.value)}
                        />
                      </td>
                      <td className="border p-1">
                        <Input
                          type="number"
                          placeholder="50"
                          className="h-8 text-xs"
                          value={row.extraHourRate}
                          onChange={(e) => updateRow(row.id, 'extraHourRate', e.target.value)}
                        />
                      </td>
                      <td className="border p-1">
                        <Input
                          type="number"
                          placeholder="300"
                          className="h-8 text-xs"
                          value={row.dayAllowanceRate}
                          onChange={(e) => updateRow(row.id, 'dayAllowanceRate', e.target.value)}
                        />
                      </td>
                      <td className="border p-1">
                        <Input
                          type="number"
                          placeholder="400"
                          className="h-8 text-xs"
                          value={row.nightAllowanceRate}
                          onChange={(e) => updateRow(row.id, 'nightAllowanceRate', e.target.value)}
                        />
                      </td>
                      <td className="border p-1">
                        <Input
                          type="number"
                          placeholder="0"
                          className="h-8 text-xs"
                          value={row.tollFees}
                          onChange={(e) => updateRow(row.id, 'tollFees', e.target.value)}
                        />
                      </td>
                      <td className="border p-1">
                        <Input
                          type="number"
                          placeholder="0"
                          className="h-8 text-xs"
                          value={row.parkingFees}
                          onChange={(e) => updateRow(row.id, 'parkingFees', e.target.value)}
                        />
                      </td>
                      <td className="border p-1">
                        <Input
                          type="number"
                          placeholder="18.00"
                          className="h-8 text-xs"
                          value={row.gstPercentage}
                          onChange={(e) => updateRow(row.id, 'gstPercentage', e.target.value)}
                        />
                      </td>
                      <td className="border p-1">
                        <Input
                          placeholder="Notes..."
                          className="h-8 text-xs"
                          value={row.notes}
                          onChange={(e) => updateRow(row.id, 'notes', e.target.value)}
                        />
                      </td>
                      <td className="border p-1">
                        <div className="flex gap-1">
                          <Button size="sm" variant="outline" className="h-6 w-6 p-0" onClick={() => duplicateRow(row.id)} title="Duplicate row">
                            <Copy className="h-3 w-3" />
                          </Button>
                          {rateRows.length > 1 && (
                            <Button size="sm" variant="destructive" className="h-6 w-6 p-0" onClick={() => removeRow(row.id)} title="Remove row">
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-between items-center pt-4">
            <Button type="button" variant="outline" onClick={addNewRow}>
              <Plus className="h-4 w-4 mr-2" />
              Add Row
            </Button>
            
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button 
                type="button" 
                onClick={handleSubmit}
                disabled={createRatesMutation.isPending}
                className="bg-blue-600 hover:bg-blue-700"
              >
                <Save className="h-4 w-4 mr-2" />
                {createRatesMutation.isPending ? 'Saving...' : `Save ${rateRows.filter(r => r.serviceType && r.vehicleType && r.baseRate).length} Rate Cards`}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
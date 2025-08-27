import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import type { ActiveClient, ClientRate } from '@shared/schema';
import { VEHICLE_TYPES } from '@/types';
import { Plus, CreditCard } from 'lucide-react';
import TatgoStyleRateCard from './tatgo-style-rate-card';

export default function RateManagement() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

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
            <Dialog>
              <DialogTrigger asChild>
                <Button 
                  className="bg-white text-blue-600 hover:bg-blue-50 font-semibold px-6 py-3 shadow-lg"
                  data-testid="button-tatgo-rate-card"
                >
                  <CreditCard className="w-5 h-5 mr-2" />
                  TatGO Rate Card
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-7xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Create TatGO Style Rate Card</DialogTitle>
                </DialogHeader>
                <TatgoStyleRateCard />
              </DialogContent>
            </Dialog>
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
                      <Button size="sm" variant="outline" className="text-xs px-2" title="Edit">
                        <span className="material-icons text-sm">edit</span>
                      </Button>
                      <Button size="sm" variant="destructive" className="text-xs px-2" title="Delete">
                        <span className="material-icons text-sm">delete</span>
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
    </div>
  );
}
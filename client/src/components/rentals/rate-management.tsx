import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import type { ActiveClient, ClientRate } from '@shared/schema';
import { VEHICLE_TYPES } from '@/types';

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
        </div>
      </div>
      
      {/* Rate Cards Display */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {clientRates && clientRates.length > 0 ? (
          clientRates.map((rate) => (
            <Card key={rate.id} className="hover:shadow-lg transition-shadow duration-200 border-l-4 border-l-blue-500">
              <CardHeader className="pb-3">
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-lg text-blue-900">{getClientName(rate.clientId)}</CardTitle>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-sm bg-blue-100 text-blue-800 px-2 py-1 rounded">{rate.serviceType}</span>
                      <span className="text-sm bg-green-100 text-green-800 px-2 py-1 rounded">{rate.vehicleType}</span>
                    </div>
                  </div>
                  <Switch checked={rate.isActive || false} disabled />
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="bg-blue-50 p-3 rounded">
                    <div className="font-medium text-gray-700">Base Rate</div>
                    <div className="text-lg font-bold text-blue-600">
                      {formatCurrency(rate.baseRate)}
                    </div>
                  </div>
                  <div className="bg-green-50 p-3 rounded">
                    <div className="font-medium text-gray-700">Extra Hr</div>
                    <div className="font-semibold">
                      {formatCurrency(rate.extraHourRate)}
                    </div>
                  </div>
                  <div className="bg-yellow-50 p-3 rounded">
                    <div className="font-medium text-gray-700">DA Day</div>
                    <div className="font-semibold">
                      {formatCurrency(rate.dayAllowanceRate)}
                    </div>
                  </div>
                  <div className="bg-purple-50 p-3 rounded">
                    <div className="font-medium text-gray-700">DA Night</div>
                    <div className="font-semibold">
                      {formatCurrency(rate.nightAllowanceRate)}
                    </div>
                  </div>
                  <div className="bg-orange-50 p-3 rounded">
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
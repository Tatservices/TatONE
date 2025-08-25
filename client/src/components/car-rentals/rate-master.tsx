import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Plus, Trash2, Save, Eye, Edit, Clock } from 'lucide-react';
import { formatINR } from '@/lib/format';

interface RateRow {
  id?: string;
  serviceType: string;
  carType: string;
  baseRate: string;
  daDay: string;
  daNight: string;
  extraKmRate: string;
  description?: string;
}

interface RateVersion {
  id: string;
  version: number;
  effectiveFrom: string;
  effectiveTo?: string;
  status: 'draft' | 'active' | 'archived';
  rates: RateRow[];
  createdBy: string;
  createdAt: string;
  notes?: string;
}

const SERVICE_TYPES = [
  "4 Hours 40 KMs",
  "8 Hours 80 KMs", 
  "12 Hours 120 KMs",
  "Outstation Per Day",
  "Airport Transfer",
  "One Way Drop",
  "Monthly Contract",
  "Custom Package"
];

const CAR_TYPES = [
  "Hatchback",
  "Sedan", 
  "SUV",
  "Premium Sedan",
  "Luxury SUV",
  "Tempo Traveller",
  "Bus"
];

export default function RateMaster() {
  const [versions, setVersions] = useState<RateVersion[]>([
    {
      id: '1',
      version: 1,
      effectiveFrom: '2025-01-01',
      status: 'active',
      rates: [
        {
          id: '1',
          serviceType: '4 Hours 40 KMs',
          carType: 'Sedan',
          baseRate: '1800',
          daDay: '300',
          daNight: '400',
          extraKmRate: '15',
          description: 'Standard city package'
        },
        {
          id: '2',
          serviceType: '8 Hours 80 KMs',
          carType: 'SUV',
          baseRate: '3200',
          daDay: '400',
          daNight: '500',
          extraKmRate: '18',
          description: 'Full day city tour'
        }
      ],
      createdBy: 'Admin',
      createdAt: '2025-01-01T10:00:00Z',
      notes: 'Initial rate card for 2025'
    }
  ]);

  const [currentVersion, setCurrentVersion] = useState<RateVersion>({
    id: '',
    version: versions.length + 1,
    effectiveFrom: new Date().toISOString().split('T')[0],
    status: 'draft',
    rates: [
      {
        serviceType: '',
        carType: '',
        baseRate: '',
        daDay: '',
        daNight: '',
        extraKmRate: '',
        description: ''
      }
    ],
    createdBy: 'Admin',
    createdAt: new Date().toISOString(),
    notes: ''
  });

  const [isEditing, setIsEditing] = useState(false);
  const [selectedVersion, setSelectedVersion] = useState<RateVersion | null>(null);
  const { toast } = useToast();

  const addRateRow = () => {
    setCurrentVersion(prev => ({
      ...prev,
      rates: [
        ...prev.rates,
        {
          serviceType: '',
          carType: '',
          baseRate: '',
          daDay: '',
          daNight: '',
          extraKmRate: '',
          description: ''
        }
      ]
    }));
  };

  const removeRateRow = (index: number) => {
    setCurrentVersion(prev => ({
      ...prev,
      rates: prev.rates.filter((_, i) => i !== index)
    }));
  };

  const updateRateRow = (index: number, field: keyof RateRow, value: string) => {
    setCurrentVersion(prev => ({
      ...prev,
      rates: prev.rates.map((rate, i) => 
        i === index ? { ...rate, [field]: value } : rate
      )
    }));
  };

  const saveVersion = () => {
    if (!currentVersion.effectiveFrom) {
      toast({
        title: "Error",
        description: "Please set an effective date",
        variant: "destructive"
      });
      return;
    }

    const hasValidRates = currentVersion.rates.some(rate => 
      rate.serviceType && rate.carType && rate.baseRate
    );

    if (!hasValidRates) {
      toast({
        title: "Error", 
        description: "Please add at least one complete rate",
        variant: "destructive"
      });
      return;
    }

    const newVersion: RateVersion = {
      ...currentVersion,
      id: Date.now().toString(),
      createdAt: new Date().toISOString()
    };

    setVersions(prev => [newVersion, ...prev]);
    
    // Reset form
    setCurrentVersion({
      id: '',
      version: versions.length + 2,
      effectiveFrom: new Date().toISOString().split('T')[0],
      status: 'draft',
      rates: [{
        serviceType: '',
        carType: '',
        baseRate: '',
        daDay: '',
        daNight: '',
        extraKmRate: '',
        description: ''
      }],
      createdBy: 'Admin',
      createdAt: new Date().toISOString(),
      notes: ''
    });

    toast({
      title: "Success",
      description: "Rate version saved successfully",
    });
  };

  const activateVersion = (versionId: string) => {
    setVersions(prev => prev.map(v => ({
      ...v,
      status: v.id === versionId ? 'active' : (v.status === 'active' ? 'archived' : v.status)
    })));
    
    toast({
      title: "Success",
      description: "Rate version activated successfully",
    });
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return <Badge className="bg-green-100 text-green-800">Active</Badge>;
      case 'draft':
        return <Badge className="bg-blue-100 text-blue-800">Draft</Badge>;
      case 'archived':
        return <Badge className="bg-gray-100 text-gray-800">Archived</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Rate Master</h1>
            <p className="text-gray-600 dark:text-gray-400 mt-1">
              Manage versioned rate cards for car rental services
            </p>
          </div>
        </div>

        {/* New Version Creator */}
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5" />
              Create New Rate Version
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Version Info */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="version">Version Number</Label>
                <Input 
                  id="version"
                  value={`V${currentVersion.version}`} 
                  disabled 
                  className="bg-gray-50"
                />
              </div>
              <div>
                <Label htmlFor="effectiveFrom">Effective From *</Label>
                <Input
                  id="effectiveFrom"
                  type="date"
                  value={currentVersion.effectiveFrom}
                  onChange={(e) => setCurrentVersion(prev => ({ 
                    ...prev, 
                    effectiveFrom: e.target.value 
                  }))}
                />
              </div>
              <div>
                <Label htmlFor="status">Status</Label>
                <Select 
                  value={currentVersion.status} 
                  onValueChange={(value: 'draft' | 'active' | 'archived') => 
                    setCurrentVersion(prev => ({ ...prev, status: value }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Rate Rows */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label className="text-lg font-medium">Rate Configuration</Label>
                <Button onClick={addRateRow} variant="outline" size="sm">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Rate
                </Button>
              </div>

              {currentVersion.rates.map((rate, index) => (
                <Card key={index} className="border-l-4 border-l-blue-500">
                  <CardContent className="pt-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                      <div>
                        <Label>Service Type *</Label>
                        <Select 
                          value={rate.serviceType}
                          onValueChange={(value) => updateRateRow(index, 'serviceType', value)}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select service" />
                          </SelectTrigger>
                          <SelectContent>
                            {SERVICE_TYPES.map(service => (
                              <SelectItem key={service} value={service}>{service}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <Label>Car Type *</Label>
                        <Select 
                          value={rate.carType}
                          onValueChange={(value) => updateRateRow(index, 'carType', value)}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select car type" />
                          </SelectTrigger>
                          <SelectContent>
                            {CAR_TYPES.map(car => (
                              <SelectItem key={car} value={car}>{car}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <Label>Base Rate (₹) *</Label>
                        <Input
                          value={rate.baseRate}
                          onChange={(e) => updateRateRow(index, 'baseRate', e.target.value.replace(/[^0-9]/g, ''))}
                          placeholder="Enter base rate"
                        />
                      </div>

                      <div>
                        <Label>Extra KM Rate (₹)</Label>
                        <Input
                          value={rate.extraKmRate}
                          onChange={(e) => updateRateRow(index, 'extraKmRate', e.target.value.replace(/[^0-9]/g, ''))}
                          placeholder="Per km rate"
                        />
                      </div>

                      <div>
                        <Label>DA Day (₹)</Label>
                        <Input
                          value={rate.daDay}
                          onChange={(e) => updateRateRow(index, 'daDay', e.target.value.replace(/[^0-9]/g, ''))}
                          placeholder="Day allowance"
                        />
                      </div>

                      <div>
                        <Label>DA Night (₹)</Label>
                        <Input
                          value={rate.daNight}
                          onChange={(e) => updateRateRow(index, 'daNight', e.target.value.replace(/[^0-9]/g, ''))}
                          placeholder="Night allowance"
                        />
                      </div>

                      <div className="md:col-span-2">
                        <Label>Description</Label>
                        <Input
                          value={rate.description || ''}
                          onChange={(e) => updateRateRow(index, 'description', e.target.value)}
                          placeholder="Rate description"
                        />
                      </div>

                      {currentVersion.rates.length > 1 && (
                        <div className="lg:col-span-4 flex justify-end">
                          <Button 
                            onClick={() => removeRateRow(index)}
                            variant="destructive"
                            size="sm"
                          >
                            <Trash2 className="h-4 w-4 mr-2" />
                            Remove
                          </Button>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Notes */}
            <div>
              <Label htmlFor="notes">Version Notes</Label>
              <Textarea
                id="notes"
                value={currentVersion.notes || ''}
                onChange={(e) => setCurrentVersion(prev => ({ ...prev, notes: e.target.value }))}
                placeholder="Enter notes about this version"
                rows={3}
              />
            </div>

            {/* Save Button */}
            <div className="flex justify-end">
              <Button onClick={saveVersion} className="bg-green-600 hover:bg-green-700">
                <Save className="h-4 w-4 mr-2" />
                Save Version
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Version History */}
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Version History
            </CardTitle>
          </CardHeader>
          <CardContent>
            {versions.length === 0 ? (
              <p className="text-center text-gray-500 py-8">No rate versions created yet</p>
            ) : (
              <div className="space-y-4">
                {versions.map((version) => (
                  <Card key={version.id} className="border">
                    <CardContent className="pt-6">
                      <div className="flex items-center justify-between">
                        <div className="space-y-2">
                          <div className="flex items-center gap-3">
                            <h4 className="font-semibold">Version {version.version}</h4>
                            {getStatusBadge(version.status)}
                          </div>
                          <div className="text-sm text-gray-600 space-y-1">
                            <p>Effective from: {new Date(version.effectiveFrom).toLocaleDateString()}</p>
                            <p>Created by: {version.createdBy} on {new Date(version.createdAt).toLocaleDateString()}</p>
                            <p>Rates configured: {version.rates.length}</p>
                            {version.notes && <p>Notes: {version.notes}</p>}
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          <Button
                            onClick={() => setSelectedVersion(version)}
                            variant="outline"
                            size="sm"
                          >
                            <Eye className="h-4 w-4 mr-2" />
                            View Rates
                          </Button>
                          
                          {version.status !== 'active' && (
                            <Button
                              onClick={() => activateVersion(version.id)}
                              size="sm"
                              className="bg-green-600 hover:bg-green-700"
                            >
                              Activate
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Rate Details Modal */}
        {selectedVersion && (
          <Card className="shadow-lg border-2 border-blue-500">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>
                  Version {selectedVersion.version} Rate Details
                </CardTitle>
                <Button 
                  onClick={() => setSelectedVersion(null)}
                  variant="outline"
                  size="sm"
                >
                  Close
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 dark:bg-gray-800">
                      <th className="text-left p-3 font-medium">Service Type</th>
                      <th className="text-left p-3 font-medium">Car Type</th>
                      <th className="text-left p-3 font-medium">Base Rate</th>
                      <th className="text-left p-3 font-medium">Extra KM</th>
                      <th className="text-left p-3 font-medium">DA Day</th>
                      <th className="text-left p-3 font-medium">DA Night</th>
                      <th className="text-left p-3 font-medium">Description</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                    {selectedVersion.rates.map((rate, index) => (
                      <tr key={index}>
                        <td className="p-3">{rate.serviceType}</td>
                        <td className="p-3">{rate.carType}</td>
                        <td className="p-3 font-medium">{formatINR(Number(rate.baseRate) || 0)}</td>
                        <td className="p-3">{rate.extraKmRate ? formatINR(Number(rate.extraKmRate)) : '-'}</td>
                        <td className="p-3">{rate.daDay ? formatINR(Number(rate.daDay)) : '-'}</td>
                        <td className="p-3">{rate.daNight ? formatINR(Number(rate.daNight)) : '-'}</td>
                        <td className="p-3 text-gray-600">{rate.description || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
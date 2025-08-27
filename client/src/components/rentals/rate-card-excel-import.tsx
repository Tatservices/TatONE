import React, { useState, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import type { ActiveClient } from '@shared/schema';
import { Upload, Download, FileSpreadsheet, CheckCircle } from 'lucide-react';
import * as XLSX from 'xlsx';

interface RateCardExcelImportProps {
  isOpen: boolean;
  onClose: () => void;
}

interface ExcelRateRow {
  'Service Type': string;
  'Vehicle Type': string;
  'Base Rate': number;
  'Extra KM Rate': number;
  'Extra Hour Rate': number;
  'Day Allowance': number;
  'Night Allowance': number;
  'Toll Fees': number;
  'Parking Fees': number;
  'GST %': number;
  'Notes': string;
}

export default function RateCardExcelImport({ isOpen, onClose }: RateCardExcelImportProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedClientId, setSelectedClientId] = useState<string>('');
  const [effectiveDate, setEffectiveDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [excelData, setExcelData] = useState<ExcelRateRow[]>([]);
  const [previewData, setPreviewData] = useState<any[]>([]);

  // Fetch active clients
  const { data: activeClients } = useQuery<ActiveClient[]>({
    queryKey: ['/api/active-clients'],
  });

  // Download template
  const downloadTemplate = () => {
    const templateData = [
      {
        'Service Type': 'Local',
        'Vehicle Type': 'Sedan',
        'Base Rate': 1000,
        'Extra KM Rate': 10,
        'Extra Hour Rate': 50,
        'Day Allowance': 300,
        'Night Allowance': 400,
        'Toll Fees': 0,
        'Parking Fees': 0,
        'GST %': 18,
        'Notes': 'Sample rate card'
      },
      {
        'Service Type': 'Outstation',
        'Vehicle Type': 'SUV',
        'Base Rate': 2000,
        'Extra KM Rate': 15,
        'Extra Hour Rate': 75,
        'Day Allowance': 500,
        'Night Allowance': 600,
        'Toll Fees': 0,
        'Parking Fees': 0,
        'GST %': 18,
        'Notes': 'Another sample'
      }
    ];

    const worksheet = XLSX.utils.json_to_sheet(templateData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Rate Cards');
    
    // Set column widths
    const colWidths = [
      { wch: 15 }, // Service Type
      { wch: 15 }, // Vehicle Type
      { wch: 12 }, // Base Rate
      { wch: 12 }, // Extra KM Rate
      { wch: 12 }, // Extra Hour Rate
      { wch: 12 }, // Day Allowance
      { wch: 12 }, // Night Allowance
      { wch: 10 }, // Toll Fees
      { wch: 12 }, // Parking Fees
      { wch: 8 },  // GST %
      { wch: 20 }  // Notes
    ];
    worksheet['!cols'] = colWidths;

    XLSX.writeFile(workbook, 'rate-card-template.xlsx');
    
    toast({
      title: 'Template Downloaded',
      description: 'Rate card template has been downloaded successfully',
    });
  };

  // Handle file upload
  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet) as ExcelRateRow[];
        
        setExcelData(jsonData);
        
        // Create preview data
        const preview = jsonData.map((row, index) => ({
          id: index + 1,
          serviceType: row['Service Type'] || '',
          vehicleType: row['Vehicle Type'] || '',
          baseRate: row['Base Rate'] || 0,
          extraKmsRate: row['Extra KM Rate'] || 0,
          extraHourRate: row['Extra Hour Rate'] || 0,
          dayAllowanceRate: row['Day Allowance'] || 0,
          nightAllowanceRate: row['Night Allowance'] || 0,
          tollFees: row['Toll Fees'] || 0,
          parkingFees: row['Parking Fees'] || 0,
          gstPercentage: row['GST %'] || 18,
          notes: row['Notes'] || '',
          isValid: !!(row['Service Type'] && row['Vehicle Type'] && row['Base Rate'])
        }));
        
        setPreviewData(preview);
        
        toast({
          title: 'File Uploaded',
          description: `Successfully loaded ${jsonData.length} rate card entries`,
        });
      } catch (error) {
        toast({
          title: 'Error',
          description: 'Failed to read Excel file. Please check the format.',
          variant: 'destructive',
        });
      }
    };
    reader.readAsArrayBuffer(file);
  };

  // Import rates mutation
  const importRatesMutation = useMutation({
    mutationFn: async (data: { clientId: string; rates: any[]; effectiveDate: string }) => {
      const promises = data.rates
        .filter(rate => rate.isValid)
        .map(rate => 
          apiRequest('POST', '/api/client-rates', {
            clientId: data.clientId,
            serviceType: rate.serviceType,
            vehicleType: rate.vehicleType,
            baseRate: rate.baseRate.toString(),
            extraKmsRate: rate.extraKmsRate ? rate.extraKmsRate.toString() : undefined,
            extraHourRate: rate.extraHourRate ? rate.extraHourRate.toString() : undefined,
            dayAllowanceRate: rate.dayAllowanceRate ? rate.dayAllowanceRate.toString() : undefined,
            nightAllowanceRate: rate.nightAllowanceRate ? rate.nightAllowanceRate.toString() : undefined,
            tollFees: rate.tollFees ? rate.tollFees.toString() : undefined,
            parkingFees: rate.parkingFees ? rate.parkingFees.toString() : undefined,
            gstPercentage: rate.gstPercentage ? rate.gstPercentage.toString() : '18.00',
            effectiveDate: data.effectiveDate,
            isActive: true,
            notes: rate.notes || undefined,
          })
        );
      return Promise.all(promises);
    },
    onSuccess: (results) => {
      queryClient.invalidateQueries({ queryKey: ['/api/client-rates'] });
      toast({
        title: 'Success',
        description: `Successfully imported ${results.length} rate cards`,
      });
      onClose();
      resetForm();
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to import rate cards',
        variant: 'destructive',
      });
    },
  });

  const resetForm = () => {
    setSelectedClientId('');
    setEffectiveDate(new Date().toISOString().split('T')[0]);
    setExcelData([]);
    setPreviewData([]);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleImport = () => {
    if (!selectedClientId) {
      toast({
        title: 'Error',
        description: 'Please select a client',
        variant: 'destructive',
      });
      return;
    }

    const validRates = previewData.filter(rate => rate.isValid);
    if (validRates.length === 0) {
      toast({
        title: 'Error',
        description: 'No valid rate cards found in the uploaded file',
        variant: 'destructive',
      });
      return;
    }

    importRatesMutation.mutate({
      clientId: selectedClientId,
      rates: validRates,
      effectiveDate
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-6xl max-h-[95vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Excel Import - Client Rate Cards</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Step 1: Download Template */}
          <div className="p-4 bg-blue-50 rounded-lg">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-blue-900">Step 1: Download Template</h3>
                <p className="text-sm text-blue-700">Download the Excel template and fill it with your rate card data</p>
              </div>
              <Button onClick={downloadTemplate} variant="outline" className="bg-white">
                <Download className="h-4 w-4 mr-2" />
                Download Template
              </Button>
            </div>
          </div>

          {/* Step 2: Configure Import */}
          <div className="p-4 bg-gray-50 rounded-lg">
            <h3 className="font-semibold text-gray-900 mb-4">Step 2: Configure Import</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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

              <div className="space-y-2">
                <Label htmlFor="file">Upload Excel File *</Label>
                <div className="flex gap-2">
                  <Input
                    ref={fileInputRef}
                    type="file"
                    accept=".xlsx,.xls"
                    onChange={handleFileUpload}
                    className="flex-1"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          </div>

          {/* Step 3: Preview Data */}
          {previewData.length > 0 && (
            <div className="p-4 bg-green-50 rounded-lg">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-semibold text-green-900">Step 3: Preview & Import</h3>
                  <p className="text-sm text-green-700">
                    {previewData.filter(r => r.isValid).length} valid rate cards found out of {previewData.length} total
                  </p>
                </div>
                <Button
                  onClick={handleImport}
                  disabled={importRatesMutation.isPending || !selectedClientId}
                  className="bg-green-600 hover:bg-green-700"
                >
                  <FileSpreadsheet className="h-4 w-4 mr-2" />
                  {importRatesMutation.isPending ? 'Importing...' : `Import ${previewData.filter(r => r.isValid).length} Rate Cards`}
                </Button>
              </div>

              <div className="overflow-x-auto max-h-96">
                <table className="w-full border-collapse border border-gray-200 text-sm">
                  <thead className="bg-gray-100">
                    <tr>
                      <th className="border border-gray-200 p-2">Status</th>
                      <th className="border border-gray-200 p-2">Service Type</th>
                      <th className="border border-gray-200 p-2">Vehicle Type</th>
                      <th className="border border-gray-200 p-2">Base Rate</th>
                      <th className="border border-gray-200 p-2">Extra KM</th>
                      <th className="border border-gray-200 p-2">Extra Hr</th>
                      <th className="border border-gray-200 p-2">Day Allow</th>
                      <th className="border border-gray-200 p-2">Night Allow</th>
                      <th className="border border-gray-200 p-2">GST %</th>
                      <th className="border border-gray-200 p-2">Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {previewData.map((row, index) => (
                      <tr key={index} className={row.isValid ? 'bg-green-25' : 'bg-red-25'}>
                        <td className="border border-gray-200 p-2 text-center">
                          {row.isValid ? (
                            <CheckCircle className="h-4 w-4 text-green-600 mx-auto" />
                          ) : (
                            <span className="text-red-600 text-xs">Invalid</span>
                          )}
                        </td>
                        <td className="border border-gray-200 p-2">{row.serviceType}</td>
                        <td className="border border-gray-200 p-2">{row.vehicleType}</td>
                        <td className="border border-gray-200 p-2">₹{row.baseRate}</td>
                        <td className="border border-gray-200 p-2">₹{row.extraKmsRate}</td>
                        <td className="border border-gray-200 p-2">₹{row.extraHourRate}</td>
                        <td className="border border-gray-200 p-2">₹{row.dayAllowanceRate}</td>
                        <td className="border border-gray-200 p-2">₹{row.nightAllowanceRate}</td>
                        <td className="border border-gray-200 p-2">{row.gstPercentage}%</td>
                        <td className="border border-gray-200 p-2">{row.notes}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
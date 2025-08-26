import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Download, Upload } from "lucide-react";

interface VehicleData {
  registrationNumber: string;
  ownerName: string;
  ownerContactNumber: string;
  vehicleClass: string;
  fuelType: string;
  make: string;
  model: string;
  dateOfInduction: string;
  rcExpiryDate: string;
  fitnessExpiryDate: string;
  permitExpiryDate: string;
  insuranceExpiryDate: string;
  pucExpiryDate: string;
  roadTaxExpiryDate: string;
  vendorId: string;
  status: string;
  totalKms: number;
}

interface CSVImportExportProps {
  data: VehicleData[];
  onImport: (data: VehicleData[]) => void;
  entityType: "vehicles" | "drivers";
}

export function CSVImportExport({ data, onImport, entityType }: CSVImportExportProps) {
  const [isImportOpen, setIsImportOpen] = useState(false);
  const { toast } = useToast();

  const handleExport = () => {
    // Convert data to CSV format
    const headers = [
      "Registration Number",
      "Owner Name", 
      "Owner Contact Number",
      "Vehicle Class",
      "Fuel Type",
      "Make",
      "Model",
      "Date of Induction (DOI)",
      "RC Expiry",
      "Fitness Expiry",
      "Permit Expiry",
      "Insurance Expiry",
      "PUC Expiry",
      "Road Tax Expiry",
      "Vendor ID",
      "Status",
      "Total KMs"
    ];

    const csvRows = [headers.join(",")];
    
    data.forEach(item => {
      const row = [
        item.registrationNumber,
        item.ownerName,
        item.ownerContactNumber,
        item.vehicleClass,
        item.fuelType,
        item.make,
        item.model,
        item.dateOfInduction,
        item.rcExpiryDate,
        item.fitnessExpiryDate,
        item.permitExpiryDate,
        item.insuranceExpiryDate,
        item.pucExpiryDate,
        item.roadTaxExpiryDate,
        item.vendorId,
        item.status,
        item.totalKms.toString()
      ];
      csvRows.push(row.map(field => `"${field}"`).join(","));
    });

    const csvContent = csvRows.join("\n");
    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    
    const link = document.createElement("a");
    link.href = url;
    link.download = `${entityType}-export-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);

    toast({
      title: "Export Completed",
      description: `Exported ${data.length} ${entityType} records to CSV`,
    });
  };

  const handleImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const csv = e.target?.result as string;
        const lines = csv.split("\n");
        const headers = lines[0].split(",").map(h => h.replace(/"/g, "").trim());
        
        const importedData: VehicleData[] = [];
        
        for (let i = 1; i < lines.length; i++) {
          const line = lines[i].trim();
          if (!line) continue;
          
          const values = line.split(",").map(v => v.replace(/"/g, "").trim());
          
          if (values.length >= headers.length) {
            const vehicle: VehicleData = {
              registrationNumber: values[0] || "",
              ownerName: values[1] || "",
              ownerContactNumber: values[2] || "",
              vehicleClass: values[3] || "",
              fuelType: values[4] || "",
              make: values[5] || "",
              model: values[6] || "",
              dateOfInduction: values[7] || "",
              rcExpiryDate: values[8] || "",
              fitnessExpiryDate: values[9] || "",
              permitExpiryDate: values[10] || "",
              insuranceExpiryDate: values[11] || "",
              pucExpiryDate: values[12] || "",
              roadTaxExpiryDate: values[13] || "",
              vendorId: values[14] || "",
              status: values[15] || "available",
              totalKms: parseInt(values[16]) || 0
            };
            importedData.push(vehicle);
          }
        }

        onImport(importedData);
        toast({
          title: "Import Successful",
          description: `Imported ${importedData.length} ${entityType} records`,
        });
        setIsImportOpen(false);
      } catch (error) {
        toast({
          title: "Import Failed",
          description: "Failed to parse CSV file. Please check the format.",
          variant: "destructive",
        });
      }
    };
    
    reader.readAsText(file);
    event.target.value = ""; // Reset input
  };

  const downloadTemplate = () => {
    const templateHeaders = [
      "Registration Number",
      "Owner Name",
      "Owner Contact Number", 
      "Vehicle Class",
      "Fuel Type",
      "Make",
      "Model",
      "Date of Induction (DOI)",
      "RC Expiry",
      "Fitness Expiry",
      "Permit Expiry",
      "Insurance Expiry",
      "PUC Expiry",
      "Road Tax Expiry",
      "Vendor ID",
      "Status",
      "Total KMs"
    ];

    const sampleData = [
      "KA-01-AB-1234",
      "Ramesh Transport Services",
      "9876543210",
      "Sedan",
      "Diesel",
      "Maruti",
      "Swift",
      "2023-03-15",
      "2025-06-15",
      "2025-12-20",
      "2025-08-10",
      "2025-03-15",
      "2025-09-10",
      "2025-01-15",
      "VEN-001",
      "available",
      "45000"
    ];

    const csvContent = [
      templateHeaders.join(","),
      sampleData.map(field => `"${field}"`).join(",")
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    
    const link = document.createElement("a");
    link.href = url;
    link.download = `${entityType}-template.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);

    toast({
      title: "Template Downloaded",
      description: `Downloaded ${entityType} CSV template with sample data`,
    });
  };

  return (
    <>
      <div className="flex gap-2">
        <Button onClick={handleExport} variant="outline" size="sm">
          <Download className="h-4 w-4 mr-2" />
          Export CSV
        </Button>
        <Button onClick={() => setIsImportOpen(true)} variant="outline" size="sm">
          <Upload className="h-4 w-4 mr-2" />
          Import CSV
        </Button>
        <Button onClick={downloadTemplate} variant="outline" size="sm" className="text-xs">
          Download Template
        </Button>
      </div>

      <Dialog open={isImportOpen} onOpenChange={setIsImportOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Import {entityType} from CSV</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="text-sm text-gray-600">
              Select a CSV file to import {entityType}. Make sure the file follows the correct format.
            </div>
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
              <input
                type="file"
                accept=".csv"
                onChange={handleImport}
                className="hidden"
                id="csv-upload"
              />
              <label htmlFor="csv-upload" className="cursor-pointer">
                <Upload className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                <div className="text-sm font-medium">Click to select CSV file</div>
                <div className="text-xs text-gray-500">or drag and drop</div>
              </label>
            </div>
            <div className="text-xs text-gray-500">
              Need help? <Button variant="link" onClick={downloadTemplate} className="p-0 h-auto text-xs">Download the template</Button> to see the expected format.
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
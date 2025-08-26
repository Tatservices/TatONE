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

  // Comprehensive validation functions
  const validateNumericField = (value: string, fieldName: string): string | null => {
    if (!value.trim()) return `${fieldName} is required`;
    if (!/^\d+(\.\d+)?$/.test(value)) return `${fieldName} must be a valid number`;
    return null;
  };

  const validateNameField = (value: string, fieldName: string): string | null => {
    if (!value.trim()) return `${fieldName} is required`;
    if (!/^[a-zA-Z\s\-\.]+$/.test(value)) return `${fieldName} can only contain letters, spaces, hyphens, and periods`;
    return null;
  };

  const validateMobileNumber = (value: string): string | null => {
    if (!value.trim()) return "Mobile number is required";
    const cleanNumber = value.replace(/\D/g, '');
    if (cleanNumber.length !== 10) return "Mobile number must be exactly 10 digits";
    if (!/^[6-9]/.test(cleanNumber)) return "Mobile number must start with 6, 7, 8, or 9";
    return null;
  };

  const validateRegistrationNumber = (value: string): string | null => {
    if (!value.trim()) return "Registration number is required";
    // Indian vehicle registration pattern: XX##XX#### or XX##X####
    if (!/^[A-Z]{2}\d{2}[A-Z]{1,2}\d{4}$/.test(value.toUpperCase().replace(/\s/g, ''))) {
      return "Invalid registration number format (e.g., KA01AB1234)";
    }
    return null;
  };

  const validateDateField = (value: string, fieldName: string): string | null => {
    if (!value.trim()) return `${fieldName} is required`;
    const date = new Date(value);
    if (isNaN(date.getTime())) return `${fieldName} must be a valid date`;
    return null;
  };

  const handleImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const csv = e.target?.result as string;
        const lines = csv.split("\n");
        const headers = lines[0]?.split(",").map(h => h.replace(/"/g, "").trim()) || [];
        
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

        // Comprehensive validation and duplicate detection
        const validationErrors: { row: number; errors: string[] }[] = [];
        const duplicateRegistrations = new Set<string>();
        const registrationNumbers = new Set<string>();
        const validData: VehicleData[] = [];

        importedData.forEach((vehicle, index) => {
          const rowErrors: string[] = [];
          const rowNum = index + 2; // +2 because index starts at 0 and we skip header row
          
          // Validate registration number
          const regError = validateRegistrationNumber(vehicle.registrationNumber);
          if (regError) rowErrors.push(`Row ${rowNum}: Registration Number - ${regError}`);
          
          // Check for duplicates
          const regNum = vehicle.registrationNumber.toUpperCase().replace(/\s/g, '');
          if (registrationNumbers.has(regNum)) {
            duplicateRegistrations.add(regNum);
            rowErrors.push(`Row ${rowNum}: Duplicate registration number ${vehicle.registrationNumber}`);
          } else {
            registrationNumbers.add(regNum);
          }
          
          // Validate owner name
          const ownerError = validateNameField(vehicle.ownerName, "Owner Name");
          if (ownerError) rowErrors.push(`Row ${rowNum}: ${ownerError}`);
          
          // Validate contact number
          const phoneError = validateMobileNumber(vehicle.ownerContactNumber);
          if (phoneError) rowErrors.push(`Row ${rowNum}: Contact Number - ${phoneError}`);
          
          // Validate total KMs
          const kmsError = validateNumericField(vehicle.totalKms.toString(), "Total KMs");
          if (kmsError) rowErrors.push(`Row ${rowNum}: ${kmsError}`);
          
          if (rowErrors.length > 0) {
            validationErrors.push({ row: rowNum, errors: rowErrors });
          } else {
            validData.push(vehicle);
          }
        });

        // Use server-side validation for production-ready validation
        if (validData.length > 0) {
          try {
            const response = await fetch(`/api/${entityType}/import`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                rows: validData.map(vehicle => ({
                  registrationNumber: vehicle.registrationNumber,
                  ownerName: vehicle.ownerName,
                  ownerContactNumber: vehicle.ownerContactNumber,
                  vehicleClass: vehicle.vehicleClass,
                  fuelType: vehicle.fuelType,
                  make: vehicle.make,
                  model: vehicle.model,
                  dateOfInduction: vehicle.dateOfInduction,
                  rcExpiryDate: vehicle.rcExpiryDate,
                  fitnessExpiryDate: vehicle.fitnessExpiryDate,
                  permitExpiryDate: vehicle.permitExpiryDate,
                  insuranceExpiryDate: vehicle.insuranceExpiryDate,
                  pucExpiryDate: vehicle.pucExpiryDate,
                  roadTaxExpiryDate: vehicle.roadTaxExpiryDate,
                  vendorId: vehicle.vendorId,
                  status: vehicle.status,
                  totalKms: vehicle.totalKms
                }))
              })
            });

            const result = await response.json();
            
            if (result.ok && result.imported > 0) {
              // Success - show success confirmation 
              toast({
                title: "Import Successful",
                description: `Successfully imported ${result.imported} ${entityType} records`,
              });
              onImport([]); // Trigger refresh
              setIsImportOpen(false);
              return;
            } else if (result.errors && result.errors.length > 0) {
              // Server found additional validation errors
              validationErrors.push(...result.errors.map((error: any) => ({
                row: error.index,
                errors: [`Row ${error.index}: ${error.field} - ${error.message}`]
              })));
            }
          } catch (serverError) {
            console.error('Server validation failed:', serverError);
            toast({
              title: "Server Validation Failed",
              description: "Using client-side validation as fallback",
              variant: "destructive",
            });
          }
        }

        // Show partial import results with smart handling
        if (validationErrors.length > 0) {
          const errorMessages = validationErrors.flatMap(ve => ve.errors);
          const validCount = validData.length;
          const totalCount = importedData.length;
          const errorCount = validationErrors.length;
          
          // Create partial import confirmation dialog using reusable component
          const { showSmartImportDialog } = await import('@/components/common/smart-import-dialog');
          showSmartImportDialog(entityType, validCount, errorCount, totalCount, validData, errorMessages, (data: any[]) => {
            // Call the onImport callback with valid data
            if (onImport) {
              onImport(data);
            }
          });
          return;
        }

        // If client-side validation passed but server validation wasn't used, proceed with client import
        if (validData.length > 0) {
          // Call the onImport callback with valid data
          if (onImport) {
            onImport(validData);
          } else {
            showSuccessConfirmation(validData.length, importedData.length, validData);
          }
        }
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

  const showSuccessConfirmation = (validCount: number, totalCount: number, validData: any[]) => {
    // Show confirmation dialog with proper event handling
    const confirmPopup = document.createElement('div');
        confirmPopup.style.cssText = 'position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.5); z-index: 9999; display: flex; align-items: center; justify-content: center;';
        confirmPopup.innerHTML = `
          <div style="background: white; padding: 24px; border-radius: 8px; max-width: 500px; position: relative;">
            <h3 style="margin: 0 0 16px 0; color: #059669;">Import Confirmation</h3>
            <div style="margin-bottom: 16px; padding: 12px; background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 4px;">
              <strong>✓ Validation Complete!</strong><br>
              Ready to import <strong>${validCount}</strong> valid ${entityType} records.
            </div>
            <p style="margin-bottom: 16px; color: #374151;">All data has been validated successfully. Click "Import" to proceed.</p>
            <div style="display: flex; justify-content: space-between; align-items: center;">
              <small style="color: #6b7280;">Press ESC to cancel</small>
              <div style="display: flex; gap: 8px;">
                <button id="cancelConfirmPopup" style="padding: 8px 16px; background: #6b7280; color: white; border: none; border-radius: 4px; cursor: pointer;">Cancel</button>
                <button id="confirmImport" style="padding: 8px 16px; background: #059669; color: white; border: none; border-radius: 4px; cursor: pointer;">Import ${validCount} Records</button>
              </div>
            </div>
          </div>
        `;

        // Add event listeners for proper closing
        const closeConfirmPopup = () => {
          if (document.body.contains(confirmPopup)) {
            document.body.removeChild(confirmPopup);
          }
          document.removeEventListener('keydown', handleConfirmEscKey);
        };

        const handleConfirmEscKey = (e: KeyboardEvent) => {
          if (e.key === 'Escape') {
            closeConfirmPopup();
          }
        };

        // Backdrop click to close
        confirmPopup.addEventListener('click', (e) => {
          if (e.target === confirmPopup) {
            closeConfirmPopup();
          }
        });

        // Cancel button
        confirmPopup.querySelector('#cancelConfirmPopup')?.addEventListener('click', closeConfirmPopup);
        
        // Confirm button
        const confirmButton = confirmPopup.querySelector('#confirmImport') as HTMLButtonElement;
        confirmButton.onclick = () => {
          closeConfirmPopup();
          
          // Actually perform the import using the validated data
          onImport(validData);
          
          toast({
            title: "Import Successful",
            description: `Successfully imported ${validCount} ${entityType} records`,
          });
          
          setIsImportOpen(false);
        };

        // ESC key handler
        document.addEventListener('keydown', handleConfirmEscKey);
        
        document.body.appendChild(confirmPopup);
  };

  const showPartialImportDialog = (validCount: number, errorCount: number, totalCount: number, validData: any[], errorMessages: string[]) => {
    const partialPopup = document.createElement('div');
    partialPopup.style.cssText = 'position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.5); z-index: 9999; display: flex; align-items: center; justify-content: center;';
    
    const hasValidData = validCount > 0;
    const summaryColor = hasValidData ? '#059669' : '#dc2626';
    const summaryIcon = hasValidData ? '⚠️' : '❌';
    
    partialPopup.innerHTML = `
      <div style="background: white; padding: 24px; border-radius: 8px; max-width: 700px; max-height: 85vh; overflow-y: auto; position: relative;">
        <h3 style="margin: 0 0 16px 0; color: ${summaryColor};">${summaryIcon} Import Summary</h3>
        
        <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 12px; margin-bottom: 20px;">
          <div style="text-align: center; padding: 12px; border: 2px solid #059669; border-radius: 6px; background: #f0fdf4;">
            <div style="font-size: 24px; font-weight: bold; color: #059669;">${validCount}</div>
            <div style="font-size: 12px; color: #065f46;">Valid Records</div>
          </div>
          <div style="text-align: center; padding: 12px; border: 2px solid #dc2626; border-radius: 6px; background: #fef2f2;">
            <div style="font-size: 24px; font-weight: bold; color: #dc2626;">${errorCount}</div>
            <div style="font-size: 12px; color: #7f1d1d;">Invalid Records</div>
          </div>
          <div style="text-align: center; padding: 12px; border: 2px solid #6b7280; border-radius: 6px; background: #f9fafb;">
            <div style="font-size: 24px; font-weight: bold; color: #6b7280;">${totalCount}</div>
            <div style="font-size: 12px; color: #374151;">Total Records</div>
          </div>
        </div>

        ${hasValidData ? `
        <div style="margin-bottom: 16px; padding: 12px; background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 4px;">
          <strong>✅ ${validCount} records are ready to import!</strong><br>
          <span style="color: #065f46;">These records passed all validation checks and will be added to the system.</span>
        </div>
        ` : `
        <div style="margin-bottom: 16px; padding: 12px; background: #fef2f2; border: 1px solid #fecaca; border-radius: 4px;">
          <strong>❌ No valid records found</strong><br>
          <span style="color: #7f1d1d;">All ${totalCount} records have validation errors that need to be fixed.</span>
        </div>
        `}

        <div style="margin-bottom: 16px;">
          <h4 style="margin: 0 0 8px 0; color: #dc2626;">Validation Errors (${errorMessages.length} issues):</h4>
          <div style="background: #f9fafb; padding: 12px; border-radius: 4px; max-height: 200px; overflow-y: auto; font-family: monospace; font-size: 12px; white-space: pre-wrap; border: 1px solid #e5e7eb;">${errorMessages.slice(0, 20).join('\n')}${errorMessages.length > 20 ? `\n\n...and ${errorMessages.length - 20} more errors` : ''}</div>
        </div>

        <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 20px;">
          <small style="color: #6b7280;">Press ESC to cancel</small>
          <div style="display: flex; gap: 8px;">
            <button id="downloadErrors" style="padding: 8px 16px; background: #6366f1; color: white; border: none; border-radius: 4px; cursor: pointer;">📄 Download Error Report</button>
            <button id="cancelPartial" style="padding: 8px 16px; background: #6b7280; color: white; border: none; border-radius: 4px; cursor: pointer;">Cancel</button>
            ${hasValidData ? `
            <button id="importValid" style="padding: 8px 16px; background: #059669; color: white; border: none; border-radius: 4px; cursor: pointer;">✅ Import ${validCount} Valid Records</button>
            ` : `
            <button id="closePartial" style="padding: 8px 16px; background: #dc2626; color: white; border: none; border-radius: 4px; cursor: pointer;">Close</button>
            `}
          </div>
        </div>
      </div>
    `;

    // Close handler
    const closePartialPopup = () => {
      if (document.body.contains(partialPopup)) {
        document.body.removeChild(partialPopup);
      }
      document.removeEventListener('keydown', handlePartialEscKey);
    };

    const handlePartialEscKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closePartialPopup();
      }
    };

    // Event listeners
    partialPopup.addEventListener('click', (e) => {
      if (e.target === partialPopup) closePartialPopup();
    });

    partialPopup.querySelector('#cancelPartial')?.addEventListener('click', closePartialPopup);
    partialPopup.querySelector('#closePartial')?.addEventListener('click', closePartialPopup);

    // Download error report
    partialPopup.querySelector('#downloadErrors')?.addEventListener('click', () => {
      downloadErrorReport(errorMessages, totalCount, validCount, errorCount);
    });

    // Import valid records
    if (hasValidData) {
      partialPopup.querySelector('#importValid')?.addEventListener('click', () => {
        closePartialPopup();
        
        // Import the valid data
        onImport(validData);
        
        toast({
          title: "Partial Import Successful!",
          description: `✅ Imported ${validCount} valid records. ${errorCount} records had errors.`,
        });
        
        setIsImportOpen(false);
      });
    }

    document.addEventListener('keydown', handlePartialEscKey);
    document.body.appendChild(partialPopup);
  };

  const downloadErrorReport = (errorMessages: string[], totalCount: number, validCount: number, errorCount: number) => {
    const timestamp = new Date().toISOString().slice(0, 19).replace(/[:-]/g, '');
    const reportContent = [
      "=== TAT FACILITY MANAGEMENT - IMPORT ERROR REPORT ===",
      `Generated: ${new Date().toLocaleString()}`,
      `Entity Type: ${entityType.toUpperCase()}`,
      "",
      "=== SUMMARY ===",
      `Total Records: ${totalCount}`,
      `Valid Records: ${validCount}`,
      `Invalid Records: ${errorCount}`,
      `Success Rate: ${Math.round((validCount / totalCount) * 100)}%`,
      "",
      "=== DETAILED ERRORS ===",
      ...errorMessages,
      "",
      "=== INSTRUCTIONS ===",
      "1. Fix the validation errors listed above",
      "2. Re-upload the corrected CSV file", 
      "3. Only records that pass validation will be imported",
      "",
      "For support, contact TAT Services at tatifmservices@gmail.com"
    ].join("\n");

    const blob = new Blob([reportContent], { type: "text/plain" });
    const url = window.URL.createObjectURL(blob);
    
    const link = document.createElement("a");
    link.href = url;
    link.download = `${entityType}-import-errors-${timestamp}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);

    toast({
      title: "Error Report Downloaded",
      description: `Downloaded detailed error report for ${errorCount} invalid records`,
    });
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
        <Button data-testid={`${entityType}-export-btn`} onClick={handleExport} variant="outline" size="sm">
          <Download className="h-4 w-4 mr-2" />
          Export CSV
        </Button>
        <Button data-testid={`${entityType}-import-btn`} onClick={() => setIsImportOpen(true)} variant="outline" size="sm">
          <Upload className="h-4 w-4 mr-2" />
          Import CSV
        </Button>
        <Button data-testid={`${entityType}-template-btn`} onClick={downloadTemplate} variant="outline" size="sm" className="text-xs">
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
                data-testid={`${entityType}-import-input`}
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
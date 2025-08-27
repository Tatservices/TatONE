import { useState } from "react";
import { Upload, Download, FileSpreadsheet, AlertCircle, CheckCircle2, FolderOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { ObjectUploader } from "../ObjectUploader";
import type { UploadResult } from "@uppy/core";
import VendorBillingDirectory from "./vendor-billing-directory";

interface ImportResult {
  success: number;
  errors: string[];
  warnings: string[];
}

interface BillingImportProps {
  type: "client" | "vendor";
}

export default function BillingImport({ type }: BillingImportProps) {
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showDirectory, setShowDirectory] = useState(false);
  const { toast } = useToast();

  const handleGetUploadParameters = async () => {
    const token = localStorage.getItem('tat_access_token');
    const response = await fetch('/api/objects/upload', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      }
    });
    
    if (!response.ok) {
      throw new Error('Failed to get upload URL');
    }
    
    const { uploadURL } = await response.json();
    return {
      method: 'PUT' as const,
      url: uploadURL,
    };
  };

  const handleImportComplete = async (result: UploadResult<Record<string, unknown>, Record<string, unknown>>) => {
    if (result.successful && result.successful.length > 0) {
      setIsProcessing(true);
      const uploadedFile = result.successful[0];
      
      if (!uploadedFile || !uploadedFile.uploadURL || !uploadedFile.name) {
        toast({
          title: "Upload Error",
          description: "Invalid file upload result",
          variant: "destructive",
        });
        setIsProcessing(false);
        return;
      }
      
      try {
        // Process the uploaded Excel file
        const token = localStorage.getItem('tat_access_token');
        const response = await fetch(`/api/${type}-billing/import`, {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ 
            fileUrl: uploadedFile.uploadURL,
            fileName: uploadedFile.name 
          }),
        });

        const importResult = await response.json();
        
        if (response.ok) {
          setImportResult(importResult);
          
          // Check for partial import results with errors
          if (importResult.errors && importResult.errors.length > 0) {
            // Show smart import dialog for partial results
            const { showSmartImportDialog } = await import('@/components/common/smart-import-dialog');
            const validCount = importResult.success || 0;
            const errorCount = importResult.errors.length;
            const totalCount = validCount + errorCount;
            const errorMessages = importResult.errors;
            
            showSmartImportDialog(
              `${type} billing`,
              validCount,
              errorCount,
              totalCount,
              [], // No additional import needed as server already processed valid data
              errorMessages,
              () => {
                // Already imported by server, just show directory if needed
                if (type === 'vendor' && validCount > 0) {
                  setShowDirectory(true);
                }
              }
            );
          } else {
            // Full success
            toast({
              title: "Import Successful",
              description: `Successfully imported ${importResult.success} ${type} billing records`,
            });
            
            // Show directory view for vendor billing after successful import
            if (type === 'vendor' && importResult.success > 0) {
              setShowDirectory(true);
            }
          }
        } else {
          throw new Error(importResult.error || 'Import failed');
        }
      } catch (error) {
        toast({
          title: "Import Failed",
          description: error instanceof Error ? error.message : "Unknown error occurred",
          variant: "destructive",
        });
      } finally {
        setIsProcessing(false);
      }
    }
  };

  const downloadTemplate = async () => {
    try {
      const token = localStorage.getItem('tat_access_token');
      const response = await fetch(`/api/${type}-billing/template`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (!response.ok) {
        throw new Error(`Failed to download template: ${response.status}`);
      }
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${type}-billing-template.xlsx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      toast({
        title: "Template Downloaded",
        description: `${type.charAt(0).toUpperCase() + type.slice(1)} billing template downloaded successfully`,
      });
    } catch (error) {
      toast({
        title: "Download Failed",
        description: error instanceof Error ? error.message : "Failed to download template",
        variant: "destructive",
      });
    }
  };

  // If showing directory view for vendor billing, display it
  if (showDirectory && type === 'vendor') {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FolderOpen className="h-5 w-5" />
            <h3 className="text-lg font-semibold">Vendor Billing Directory</h3>
          </div>
          <Button 
            variant="outline" 
            onClick={() => setShowDirectory(false)}
            data-testid="button-back-to-import"
          >
            ← Back to Import
          </Button>
        </div>
        <VendorBillingDirectory 
          importResult={importResult || { success: 0, errors: [], warnings: [] }}
          showImportedOnly={true}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5" />
            {type.charAt(0).toUpperCase() + type.slice(1)} Billing Import
          </CardTitle>
          <CardDescription>
            Upload Excel files to import {type} billing data. Download the template to see the required format.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Template Download */}
          <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg">
            <div>
              <h4 className="font-medium text-blue-900">Excel Template</h4>
              <p className="text-sm text-blue-700">
                Download the template to see the required format and column headers
              </p>
            </div>
            <Button variant="outline" onClick={downloadTemplate}>
              <Download className="h-4 w-4 mr-2" />
              Download Template
            </Button>
          </div>

          {/* File Upload */}
          <div className="space-y-4">
            <ObjectUploader
              maxNumberOfFiles={1}
              maxFileSize={10485760} // 10MB
              onGetUploadParameters={handleGetUploadParameters}
              onComplete={handleImportComplete}
              buttonClassName="w-full tat-btn-success"
            >
              <div className="flex items-center justify-center gap-2 py-4">
                <Upload className="h-5 w-5" />
                <span>Upload Excel File</span>
              </div>
            </ObjectUploader>

            {isProcessing && (
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  Processing your file... This may take a few moments.
                </AlertDescription>
              </Alert>
            )}
          </div>

          {/* Import Results */}
          {importResult && (
            <div className="space-y-4">
              <Alert className={importResult.success > 0 ? "border-green-200 bg-green-50" : "border-red-200 bg-red-50"}>
                <CheckCircle2 className="h-4 w-4" />
                <AlertDescription>
                  <strong>Import Complete:</strong> {importResult.success} records imported successfully
                </AlertDescription>
              </Alert>

              {importResult.errors.length > 0 && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    <strong>Errors:</strong>
                    <ul className="mt-2 space-y-1">
                      {importResult.errors.map((error, index) => (
                        <li key={index} className="text-sm">• {error}</li>
                      ))}
                    </ul>
                  </AlertDescription>
                </Alert>
              )}

              {importResult.warnings.length > 0 && (
                <Alert className="border-yellow-200 bg-yellow-50">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    <strong>Warnings:</strong>
                    <ul className="mt-2 space-y-1">
                      {importResult.warnings.map((warning, index) => (
                        <li key={index} className="text-sm">• {warning}</li>
                      ))}
                    </ul>
                  </AlertDescription>
                </Alert>
              )}
            </div>
          )}

          {/* Format Instructions */}
          <div className="bg-gray-50 p-4 rounded-lg">
            <h4 className="font-medium mb-2">Excel Format Requirements:</h4>
            <ul className="text-sm text-gray-600 space-y-1">
              {type === 'client' ? (
                <>
                  <li>• Column A: Client Name (must match existing active client)</li>
                  <li>• Column B: Invoice Number (unique)</li>
                  <li>• Column C: Amount (numeric)</li>
                  <li>• Column D: Status (paid/pending/overdue)</li>
                  <li>• Column E: Issue Date (YYYY-MM-DD)</li>
                  <li>• Column F: Due Date (YYYY-MM-DD)</li>
                  <li>• Column G: Service Type</li>
                  <li>• Column H: Billing Period</li>
                </>
              ) : (
                <>
                  <li>• Column A: Vendor Name (must match existing service partner)</li>
                  <li>• Column B: Invoice Number (unique)</li>
                  <li>• Column C: Amount (numeric)</li>
                  <li>• Column D: Status (paid/approved/pending)</li>
                  <li>• Column E: Invoice Date (YYYY-MM-DD)</li>
                  <li>• Column F: Payment Due Date (YYYY-MM-DD)</li>
                  <li>• Column G: Service Type</li>
                  <li>• Column H: Billing Period</li>
                  <li>• Column I: Description</li>
                </>
              )}
              <li>• First row should contain column headers</li>
              <li>• Dates should be in YYYY-MM-DD format</li>
              <li>• All required fields must be filled</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
import { useState } from "react";
import { Upload, Download, FileSpreadsheet, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ObjectUploader } from "../../ObjectUploader";
import type { UploadResult } from "@uppy/core";
import type { ImportConfig, ParsedData } from "../intelligent-import-wizard";

interface UploadStepProps {
  config: ImportConfig;
  onDataParsed: (data: ParsedData) => void;
  isProcessing: boolean;
  setIsProcessing: (processing: boolean) => void;
}

export default function UploadStep({ 
  config, 
  onDataParsed, 
  isProcessing, 
  setIsProcessing 
}: UploadStepProps) {
  const [error, setError] = useState<string | null>(null);

  const handleGetUploadParameters = async () => {
    const response = await fetch('/api/objects/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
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

  const handleUploadComplete = async (result: UploadResult<Record<string, unknown>, Record<string, unknown>>) => {
    if (result.successful && result.successful.length > 0) {
      setIsProcessing(true);
      setError(null);
      const uploadedFile = result.successful[0];
      
      try {
        // Parse the uploaded Excel file
        const response = await fetch('/api/import/parse', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            fileUrl: uploadedFile.uploadURL,
            fileName: uploadedFile.name,
            type: config.type
          }),
        });

        const parseResult = await response.json();
        
        if (response.ok) {
          onDataParsed(parseResult);
        } else {
          setError(parseResult.message || 'Failed to parse file');
        }
      } catch (error: any) {
        setError(error.message || 'Failed to process file');
      } finally {
        setIsProcessing(false);
      }
    }
  };

  const handleDownloadTemplate = async () => {
    try {
      const response = await fetch(config.templateEndpoint);
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${config.type}-template.xlsx`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      }
    } catch (error) {
      console.error('Failed to download template:', error);
    }
  };

  return (
    <div className="space-y-6">
      <div className="text-center">
        <FileSpreadsheet className="mx-auto h-16 w-16 text-muted-foreground mb-4" />
        <h3 className="text-lg font-semibold mb-2">Upload Your Data File</h3>
        <p className="text-muted-foreground mb-6">
          Upload an Excel file containing your {config.displayName.toLowerCase()} data. 
          The wizard will automatically detect and validate your data.
        </p>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Upload Section */}
        <div className="space-y-4">
          <h4 className="font-medium">Upload File</h4>
          <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-6">
            <ObjectUploader
              maxNumberOfFiles={1}
              maxFileSize={10485760} // 10MB
              onGetUploadParameters={handleGetUploadParameters}
              onComplete={handleUploadComplete}
              buttonClassName="w-full"
            >
              <div className="flex flex-col items-center space-y-2">
                <Upload className="h-8 w-8" />
                <span>Choose Excel File</span>
                <span className="text-xs text-muted-foreground">Max 10MB</span>
              </div>
            </ObjectUploader>
          </div>
          
          {isProcessing && (
            <div className="text-center">
              <div className="animate-spin inline-block w-6 h-6 border-2 border-current border-t-transparent rounded-full" />
              <p className="text-sm text-muted-foreground mt-2">Processing file...</p>
            </div>
          )}
        </div>

        {/* Template Section */}
        <div className="space-y-4">
          <h4 className="font-medium">Need a Template?</h4>
          <div className="border rounded-lg p-6 bg-muted/50">
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Download our template to ensure your data is formatted correctly 
                for import.
              </p>
              
              <Button 
                variant="outline" 
                onClick={handleDownloadTemplate}
                className="w-full"
              >
                <Download className="h-4 w-4 mr-2" />
                Download Template
              </Button>
              
              <div className="text-xs text-muted-foreground">
                <p className="font-medium mb-1">Required Fields:</p>
                <ul className="space-y-1">
                  {config.fields
                    .filter(field => field.required)
                    .map(field => (
                      <li key={field.name}>• {field.label}</li>
                    ))
                  }
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>

      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          <strong>Supported formats:</strong> Excel files (.xlsx, .xls). 
          Make sure your data is in the first sheet and includes column headers.
        </AlertDescription>
      </Alert>
    </div>
  );
}
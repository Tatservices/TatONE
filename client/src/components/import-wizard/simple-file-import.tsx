import { useState } from "react";
import { Upload, Download, AlertCircle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { apiFetch, guarded } from "@/lib/api";

interface SimpleFileImportProps {
  type: 'vendor-billing' | 'service-partners' | 'active-clients' | 'client-billing';
  displayName: string;
  onComplete?: (result: any) => void;
}

export default function SimpleFileImport({ type, displayName, onComplete }: SimpleFileImportProps) {
  const [file, setFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [progress, setProgress] = useState(0);
  const { toast } = useToast();

  const downloadTemplate = async () => {
    await guarded(async () => {
      const res = await apiFetch(`/api/${type}/template`);
      if (!res.ok) throw new Error(`Template download failed: ${res.status}`);
      
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${type}-template.xlsx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast({
        title: "Template Downloaded",
        description: `${displayName} template has been downloaded successfully.`
      });
    });
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      if (selectedFile.type !== 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' &&
          selectedFile.type !== 'application/vnd.ms-excel') {
        toast({
          variant: "destructive",
          title: "Invalid file type",
          description: "Please select an Excel file (.xlsx or .xls)"
        });
        return;
      }
      setFile(selectedFile);
    }
  };

  const handleImport = async () => {
    if (!file) return;

    await guarded(async () => {
      setImporting(true);
      setProgress(10);

      // Create FormData (don't set Content-Type manually!)
      const formData = new FormData();
      formData.append("file", file);
      
      setProgress(30);

      const res = await apiFetch(`/api/${type}/import`, {
        method: "POST",
        body: formData // FormData automatically sets correct Content-Type with boundary
      });

      setProgress(70);

      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(`Import failed: ${res.status} ${res.statusText} - ${errorText}`);
      }

      const result = await res.json();
      setResult(result);
      setProgress(100);

      toast({
        title: "Import Successful",
        description: `Imported ${result.success} records successfully${result.errors?.length ? ` with ${result.errors.length} errors` : ''}.`
      });

      onComplete?.(result);
    }, false).finally(() => {
      setImporting(false);
    });
  };

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Upload className="h-5 w-5" />
          Import {displayName}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Template Download */}
        <div className="flex items-center gap-4 p-4 bg-blue-50 rounded-lg">
          <Download className="h-5 w-5 text-blue-600" />
          <div className="flex-1">
            <p className="font-medium text-blue-900">Download Template</p>
            <p className="text-sm text-blue-700">Get the Excel template with the correct format</p>
          </div>
          <Button variant="outline" onClick={downloadTemplate} size="sm">
            Download
          </Button>
        </div>

        {/* File Upload */}
        <div className="space-y-2">
          <label htmlFor="file-upload" className="block text-sm font-medium">
            Select Excel File
          </label>
          <div className="flex items-center gap-4">
            <input
              id="file-upload"
              type="file"
              accept=".xlsx,.xls"
              onChange={handleFileSelect}
              className="flex-1 text-sm"
              disabled={importing}
            />
            {file && (
              <div className="text-sm text-gray-600">
                {file.name} ({(file.size / 1024).toFixed(1)} KB)
              </div>
            )}
          </div>
        </div>

        {/* Progress */}
        {importing && (
          <div className="space-y-2">
            <Progress value={progress} className="w-full" />
            <p className="text-sm text-center text-gray-600">
              Importing data... {progress}%
            </p>
          </div>
        )}

        {/* Results */}
        {result && !importing && (
          <Alert>
            <CheckCircle2 className="h-4 w-4" />
            <AlertDescription>
              <strong>Import Complete:</strong> {result.success} records imported successfully.
              {result.errors?.length > 0 && (
                <div className="mt-2 text-red-600">
                  <strong>Errors:</strong>
                  <ul className="list-disc pl-5 mt-1">
                    {result.errors.slice(0, 5).map((error: string, i: number) => (
                      <li key={i} className="text-xs">{error}</li>
                    ))}
                    {result.errors.length > 5 && (
                      <li className="text-xs">... and {result.errors.length - 5} more errors</li>
                    )}
                  </ul>
                </div>
              )}
            </AlertDescription>
          </Alert>
        )}

        {/* Actions */}
        <div className="flex gap-2 justify-end">
          <Button
            onClick={handleImport}
            disabled={!file || importing}
            className="flex items-center gap-2"
          >
            <Upload className="h-4 w-4" />
            {importing ? "Importing..." : "Import Data"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
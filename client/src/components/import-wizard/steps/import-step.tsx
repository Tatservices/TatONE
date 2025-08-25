import { useState, useEffect } from "react";
import { RefreshCw, CheckCircle2, AlertCircle, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { ImportConfig, ParsedData, ImportResult } from "../intelligent-import-wizard";

interface ImportStepProps {
  config: ImportConfig;
  data: ParsedData;
  fieldMapping: Record<string, string>;
  importOptions: {
    mergeExisting: boolean;
    skipDuplicates: boolean;
    updateConflicts: boolean;
    createMissing: boolean;
  };
  onImportComplete: (result: ImportResult) => void;
  isProcessing: boolean;
  setIsProcessing: (processing: boolean) => void;
}

export default function ImportStep({
  config,
  data,
  fieldMapping,
  importOptions,
  onImportComplete,
  isProcessing,
  setIsProcessing,
}: ImportStepProps) {
  const [progress, setProgress] = useState(0);
  const [currentOperation, setCurrentOperation] = useState("");
  const [importStarted, setImportStarted] = useState(false);
  const [estimatedTime, setEstimatedTime] = useState(0);

  useEffect(() => {
    // Estimate import time based on record count
    const recordCount = data.valid.length;
    const timePerRecord = 0.1; // seconds
    setEstimatedTime(Math.ceil(recordCount * timePerRecord));
  }, [data.valid.length]);

  const startImport = async () => {
    setIsProcessing(true);
    setImportStarted(true);
    setProgress(0);

    try {
      // Prepare the import payload
      const importPayload = {
        type: config.type,
        data: data.valid,
        fieldMapping,
        options: importOptions,
      };

      setCurrentOperation("Preparing data...");
      setProgress(10);

      // Start the import process
      const response = await fetch('/api/import/process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(importPayload),
      });

      if (!response.ok) {
        throw new Error('Import failed');
      }

      // Simulate progress updates
      const steps = [
        { progress: 25, operation: "Validating records..." },
        { progress: 50, operation: "Processing duplicates..." },
        { progress: 75, operation: "Saving to database..." },
        { progress: 90, operation: "Updating relationships..." },
        { progress: 100, operation: "Import complete!" },
      ];

      for (const step of steps) {
        await new Promise(resolve => setTimeout(resolve, 1000));
        setProgress(step.progress);
        setCurrentOperation(step.operation);
      }

      const result = await response.json();
      onImportComplete(result);

    } catch (error: any) {
      console.error('Import failed:', error);
      onImportComplete({
        success: 0,
        errors: [error.message || 'Import failed'],
        warnings: [],
        skipped: 0,
        merged: 0,
        created: 0,
      });
    } finally {
      setIsProcessing(false);
    }
  };

  if (!importStarted && !isProcessing) {
    return (
      <div className="space-y-6">
        <div className="text-center">
          <RefreshCw className="mx-auto h-16 w-16 text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">Ready to Import</h3>
          <p className="text-muted-foreground mb-6">
            All configurations are set. Click the button below to start the import process.
          </p>
        </div>

        {/* Import Summary */}
        <Card>
          <CardHeader>
            <CardTitle>Import Summary</CardTitle>
            <CardDescription>Review the import details before proceeding</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center p-3 border rounded-lg">
                <div className="text-xl font-bold text-blue-600">{data.valid.length}</div>
                <div className="text-xs text-muted-foreground">Records to Import</div>
              </div>
              <div className="text-center p-3 border rounded-lg">
                <div className="text-xl font-bold text-green-600">{Object.keys(fieldMapping).length}</div>
                <div className="text-xs text-muted-foreground">Fields Mapped</div>
              </div>
              <div className="text-center p-3 border rounded-lg">
                <div className="text-xl font-bold text-orange-600">{estimatedTime}s</div>
                <div className="text-xs text-muted-foreground">Estimated Time</div>
              </div>
              <div className="text-center p-3 border rounded-lg">
                <div className="text-xl font-bold text-purple-600">{config.displayName}</div>
                <div className="text-xs text-muted-foreground">Data Type</div>
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="font-medium">Import Options:</h4>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div className="flex items-center space-x-2">
                  <CheckCircle2 className={`h-4 w-4 ${importOptions.mergeExisting ? 'text-green-600' : 'text-gray-400'}`} />
                  <span>Merge Existing Data</span>
                </div>
                <div className="flex items-center space-x-2">
                  <CheckCircle2 className={`h-4 w-4 ${importOptions.skipDuplicates ? 'text-green-600' : 'text-gray-400'}`} />
                  <span>Skip Duplicates</span>
                </div>
                <div className="flex items-center space-x-2">
                  <CheckCircle2 className={`h-4 w-4 ${importOptions.updateConflicts ? 'text-green-600' : 'text-gray-400'}`} />
                  <span>Update Conflicts</span>
                </div>
                <div className="flex items-center space-x-2">
                  <CheckCircle2 className={`h-4 w-4 ${importOptions.createMissing ? 'text-green-600' : 'text-gray-400'}`} />
                  <span>Create Missing</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            <strong>Important:</strong> Once started, the import process cannot be stopped. 
            Make sure you have reviewed all settings and data previews.
          </AlertDescription>
        </Alert>

        <div className="text-center">
          <Button onClick={startImport} size="lg" className="w-48">
            <RefreshCw className="h-4 w-4 mr-2" />
            Start Import
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="text-center">
        <div className="animate-spin mx-auto h-16 w-16 border-4 border-primary border-t-transparent rounded-full mb-4" />
        <h3 className="text-lg font-semibold mb-2">Importing Data</h3>
        <p className="text-muted-foreground mb-6">
          Please wait while we process your data. This may take a few moments.
        </p>
      </div>

      {/* Progress */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Clock className="h-5 w-5" />
            <span>Import Progress</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>{currentOperation}</span>
              <span>{progress}%</span>
            </div>
            <Progress value={progress} className="w-full" />
          </div>

          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <div className="text-lg font-bold text-blue-600">{data.valid.length}</div>
              <div className="text-xs text-muted-foreground">Total Records</div>
            </div>
            <div>
              <div className="text-lg font-bold text-green-600">
                {Math.floor((progress / 100) * data.valid.length)}
              </div>
              <div className="text-xs text-muted-foreground">Processed</div>
            </div>
            <div>
              <div className="text-lg font-bold text-orange-600">
                {Math.ceil(((100 - progress) / 100) * estimatedTime)}s
              </div>
              <div className="text-xs text-muted-foreground">Est. Remaining</div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Alert>
        <RefreshCw className="h-4 w-4" />
        <AlertDescription>
          The import is in progress. Please do not close this window or navigate away 
          from this page until the process is complete.
        </AlertDescription>
      </Alert>
    </div>
  );
}
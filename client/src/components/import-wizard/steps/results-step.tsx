import { CheckCircle2, AlertCircle, AlertTriangle, Download, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { ImportConfig, ImportResult } from "../intelligent-import-wizard";

interface ResultsStepProps {
  config: ImportConfig;
  result: ImportResult;
  onStartOver: () => void;
}

export default function ResultsStep({ config, result, onStartOver }: ResultsStepProps) {
  const isSuccess = result.success > 0 || result.merged > 0 || result.created > 0;
  const hasErrors = result.errors.length > 0;
  const hasWarnings = result.warnings.length > 0;

  const handleDownloadReport = () => {
    const report = {
      type: config.displayName,
      timestamp: new Date().toISOString(),
      summary: {
        total_processed: result.success + result.merged + result.created,
        successful: result.success,
        merged: result.merged,
        created: result.created,
        skipped: result.skipped,
        errors: result.errors.length,
        warnings: result.warnings.length,
      },
      errors: result.errors,
      warnings: result.warnings,
    };

    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `import-report-${config.type}-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  };

  return (
    <div className="space-y-6">
      <div className="text-center">
        {isSuccess ? (
          <CheckCircle2 className="mx-auto h-16 w-16 text-green-600 mb-4" />
        ) : (
          <AlertCircle className="mx-auto h-16 w-16 text-red-600 mb-4" />
        )}
        <h3 className="text-lg font-semibold mb-2">
          {isSuccess ? "Import Complete" : "Import Failed"}
        </h3>
        <p className="text-muted-foreground mb-6">
          {isSuccess 
            ? `Successfully imported ${result.success + result.merged + result.created} ${config.displayName.toLowerCase()}`
            : "The import process encountered errors and could not complete successfully"
          }
        </p>
      </div>

      {/* Results Summary */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="text-center p-4 border rounded-lg bg-green-50 border-green-200">
          <div className="text-2xl font-bold text-green-600">{result.success}</div>
          <div className="text-sm text-green-700">Successful</div>
        </div>
        <div className="text-center p-4 border rounded-lg bg-blue-50 border-blue-200">
          <div className="text-2xl font-bold text-blue-600">{result.merged}</div>
          <div className="text-sm text-blue-700">Merged</div>
        </div>
        <div className="text-center p-4 border rounded-lg bg-purple-50 border-purple-200">
          <div className="text-2xl font-bold text-purple-600">{result.created}</div>
          <div className="text-sm text-purple-700">Created</div>
        </div>
        <div className="text-center p-4 border rounded-lg bg-yellow-50 border-yellow-200">
          <div className="text-2xl font-bold text-yellow-600">{result.skipped}</div>
          <div className="text-sm text-yellow-700">Skipped</div>
        </div>
        <div className="text-center p-4 border rounded-lg bg-red-50 border-red-200">
          <div className="text-2xl font-bold text-red-600">{result.errors.length}</div>
          <div className="text-sm text-red-700">Errors</div>
        </div>
      </div>

      {/* Status Alert */}
      {isSuccess && (
        <Alert className="border-green-200 bg-green-50">
          <CheckCircle2 className="h-4 w-4" />
          <AlertDescription>
            <div className="space-y-2">
              <p className="font-medium text-green-800">Import completed successfully!</p>
              <p className="text-green-700">
                {result.success + result.merged + result.created} records have been imported into your {config.displayName.toLowerCase()} database.
                {result.merged > 0 && ` ${result.merged} existing records were updated.`}
                {result.created > 0 && ` ${result.created} new records were created.`}
              </p>
            </div>
          </AlertDescription>
        </Alert>
      )}

      {/* Errors */}
      {hasErrors && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2 text-red-600">
              <AlertCircle className="h-5 w-5" />
              <span>Errors ({result.errors.length})</span>
            </CardTitle>
            <CardDescription>
              These errors prevented some records from being imported
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-32">
              <div className="space-y-2">
                {result.errors.map((error, index) => (
                  <div key={index} className="flex items-start space-x-2">
                    <Badge variant="destructive" className="text-xs">
                      Error {index + 1}
                    </Badge>
                    <span className="text-sm text-red-700">{error}</span>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      )}

      {/* Warnings */}
      {hasWarnings && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2 text-yellow-600">
              <AlertTriangle className="h-5 w-5" />
              <span>Warnings ({result.warnings.length})</span>
            </CardTitle>
            <CardDescription>
              These warnings indicate potential issues with the imported data
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-32">
              <div className="space-y-2">
                {result.warnings.map((warning, index) => (
                  <div key={index} className="flex items-start space-x-2">
                    <Badge variant="outline" className="text-xs border-yellow-500 text-yellow-700">
                      Warning {index + 1}
                    </Badge>
                    <span className="text-sm text-yellow-700">{warning}</span>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      )}

      {/* Actions */}
      <div className="flex flex-col sm:flex-row gap-4 justify-center">
        <Button onClick={handleDownloadReport} variant="outline">
          <Download className="h-4 w-4 mr-2" />
          Download Report
        </Button>
        
        <Button onClick={onStartOver} variant="outline">
          <RefreshCw className="h-4 w-4 mr-2" />
          Import More Data
        </Button>
      </div>

      {/* Next Steps */}
      <Alert>
        <CheckCircle2 className="h-4 w-4" />
        <AlertDescription>
          <div className="space-y-2">
            <p className="font-medium">Next Steps:</p>
            <ul className="text-sm space-y-1">
              <li>• Review your imported data in the {config.displayName} section</li>
              <li>• Check for any validation errors or warnings</li>
              <li>• Download the import report for your records</li>
              {hasErrors && <li>• Fix any errors and re-import if necessary</li>}
            </ul>
          </div>
        </AlertDescription>
      </Alert>
    </div>
  );
}
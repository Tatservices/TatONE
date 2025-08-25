import { useState, useMemo } from "react";
import { Eye, AlertCircle, CheckCircle2, AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { ImportConfig, ParsedData } from "../intelligent-import-wizard";

interface PreviewStepProps {
  config: ImportConfig;
  data: ParsedData;
  onDataUpdated: (data: ParsedData) => void;
}

export default function PreviewStep({ config, data, onDataUpdated }: PreviewStepProps) {
  const [activeTab, setActiveTab] = useState("valid");

  const stats = useMemo(() => ({
    total: data.rows.length,
    valid: data.valid.length,
    invalid: data.invalid.length,
    duplicates: data.duplicates.length,
    conflicts: data.conflicts.length,
  }), [data]);

  const validationSummary = useMemo(() => {
    const issues: { type: string; count: number; icon: any; color: string }[] = [];
    
    if (stats.invalid > 0) {
      issues.push({
        type: `${stats.invalid} Invalid Records`,
        count: stats.invalid,
        icon: AlertCircle,
        color: "text-red-600"
      });
    }
    
    if (stats.duplicates > 0) {
      issues.push({
        type: `${stats.duplicates} Duplicate Records`,
        count: stats.duplicates,
        icon: AlertTriangle,
        color: "text-yellow-600"
      });
    }
    
    if (stats.conflicts > 0) {
      issues.push({
        type: `${stats.conflicts} Conflicting Records`,
        count: stats.conflicts,
        icon: RefreshCw,
        color: "text-orange-600"
      });
    }

    return issues;
  }, [stats]);

  const renderTable = (records: any[], showErrors = false) => (
    <ScrollArea className="h-96 w-full border rounded-md">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-12">#</TableHead>
            {data.headers.map((header, index) => (
              <TableHead key={index} className="min-w-32">
                {header}
              </TableHead>
            ))}
            {showErrors && <TableHead className="min-w-48">Issues</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {records.slice(0, 100).map((record, index) => (
            <TableRow key={index}>
              <TableCell className="font-mono text-xs">
                {index + 1}
              </TableCell>
              {data.headers.map((header, colIndex) => (
                <TableCell key={colIndex} className="max-w-32 truncate">
                  {record[header] || '—'}
                </TableCell>
              ))}
              {showErrors && (
                <TableCell>
                  {record._errors && (
                    <div className="space-y-1">
                      {record._errors.map((error: string, i: number) => (
                        <Badge key={i} variant="destructive" className="text-xs">
                          {error}
                        </Badge>
                      ))}
                    </div>
                  )}
                </TableCell>
              )}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </ScrollArea>
  );

  return (
    <div className="space-y-6">
      <div className="text-center">
        <Eye className="mx-auto h-16 w-16 text-muted-foreground mb-4" />
        <h3 className="text-lg font-semibold mb-2">Preview Your Data</h3>
        <p className="text-muted-foreground mb-6">
          Review the parsed data and validation results before proceeding with the import.
        </p>
      </div>

      {/* Data Summary */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="text-center p-4 border rounded-lg">
          <div className="text-2xl font-bold text-blue-600">{stats.total}</div>
          <div className="text-sm text-muted-foreground">Total Records</div>
        </div>
        <div className="text-center p-4 border rounded-lg">
          <div className="text-2xl font-bold text-green-600">{stats.valid}</div>
          <div className="text-sm text-muted-foreground">Valid Records</div>
        </div>
        <div className="text-center p-4 border rounded-lg">
          <div className="text-2xl font-bold text-red-600">{stats.invalid}</div>
          <div className="text-sm text-muted-foreground">Invalid Records</div>
        </div>
        <div className="text-center p-4 border rounded-lg">
          <div className="text-2xl font-bold text-yellow-600">{stats.duplicates}</div>
          <div className="text-sm text-muted-foreground">Duplicates</div>
        </div>
        <div className="text-center p-4 border rounded-lg">
          <div className="text-2xl font-bold text-orange-600">{stats.conflicts}</div>
          <div className="text-sm text-muted-foreground">Conflicts</div>
        </div>
      </div>

      {/* Validation Issues */}
      {validationSummary.length > 0 && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            <div className="space-y-2">
              <p className="font-medium">Data validation found the following issues:</p>
              <div className="flex flex-wrap gap-2">
                {validationSummary.map((issue, index) => {
                  const Icon = issue.icon;
                  return (
                    <Badge key={index} variant="outline" className={issue.color}>
                      <Icon className="h-3 w-3 mr-1" />
                      {issue.type}
                    </Badge>
                  );
                })}
              </div>
              <p className="text-sm">
                Review each section below to understand and resolve these issues.
              </p>
            </div>
          </AlertDescription>
        </Alert>
      )}

      {/* Data Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="valid" className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            Valid ({stats.valid})
          </TabsTrigger>
          <TabsTrigger value="invalid" className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4" />
            Invalid ({stats.invalid})
          </TabsTrigger>
          <TabsTrigger value="duplicates" className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" />
            Duplicates ({stats.duplicates})
          </TabsTrigger>
          <TabsTrigger value="conflicts" className="flex items-center gap-2">
            <RefreshCw className="h-4 w-4" />
            Conflicts ({stats.conflicts})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="valid" className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              These records passed all validation checks and are ready for import.
            </p>
          </div>
          {renderTable(data.valid)}
        </TabsContent>

        <TabsContent value="invalid" className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              These records have validation errors that must be fixed before import.
            </p>
          </div>
          {renderTable(data.invalid, true)}
        </TabsContent>

        <TabsContent value="duplicates" className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              These records appear to be duplicates of existing data.
            </p>
          </div>
          {renderTable(data.duplicates)}
        </TabsContent>

        <TabsContent value="conflicts" className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              These records conflict with existing data and may need manual review.
            </p>
          </div>
          {renderTable(data.conflicts)}
        </TabsContent>
      </Tabs>

      {/* Import Readiness */}
      <Alert className={stats.valid > 0 ? "border-green-200 bg-green-50" : "border-yellow-200 bg-yellow-50"}>
        <CheckCircle2 className="h-4 w-4" />
        <AlertDescription>
          {stats.valid > 0 ? (
            <span>
              <strong>{stats.valid} records</strong> are ready for import. 
              {stats.invalid > 0 && ` ${stats.invalid} invalid records will be skipped.`}
            </span>
          ) : (
            <span>
              No valid records found. Please check your data format and try again.
            </span>
          )}
        </AlertDescription>
      </Alert>
    </div>
  );
}
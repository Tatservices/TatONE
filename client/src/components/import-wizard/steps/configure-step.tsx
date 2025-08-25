import { useState } from "react";
import { Settings, ArrowRight, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import type { ImportConfig, ParsedData } from "../intelligent-import-wizard";

interface ConfigureStepProps {
  config: ImportConfig;
  data: ParsedData;
  fieldMapping: Record<string, string>;
  importOptions: {
    mergeExisting: boolean;
    skipDuplicates: boolean;
    updateConflicts: boolean;
    createMissing: boolean;
  };
  onFieldMappingChange: (mapping: Record<string, string>) => void;
  onImportOptionsChange: (options: any) => void;
}

export default function ConfigureStep({
  config,
  data,
  fieldMapping,
  importOptions,
  onFieldMappingChange,
  onImportOptionsChange,
}: ConfigureStepProps) {
  const [autoMapped, setAutoMapped] = useState(false);

  const unmappedFields = config.fields.filter(field => 
    !Object.values(fieldMapping).includes(field.name)
  );

  const requiredUnmappedFields = unmappedFields.filter(field => field.required);

  const handleFieldMappingChange = (excelHeader: string, fieldName: string) => {
    const newMapping = { ...fieldMapping };
    
    // Remove any existing mapping to this field
    Object.keys(newMapping).forEach(key => {
      if (newMapping[key] === fieldName) {
        delete newMapping[key];
      }
    });
    
    // Add new mapping
    if (fieldName !== "skip") {
      newMapping[excelHeader] = fieldName;
    } else {
      delete newMapping[excelHeader];
    }
    
    onFieldMappingChange(newMapping);
  };

  const autoMapFields = () => {
    const newMapping: Record<string, string> = {};
    
    data.headers.forEach(header => {
      const normalizedHeader = header.toLowerCase().replace(/[^a-z0-9]/g, '');
      
      // Try exact name match first
      let matchingField = config.fields.find(field => 
        field.name.toLowerCase() === normalizedHeader
      );
      
      // Then try label match
      if (!matchingField) {
        matchingField = config.fields.find(field => 
          field.label.toLowerCase().replace(/[^a-z0-9]/g, '') === normalizedHeader
        );
      }
      
      // Try partial matches for common patterns
      if (!matchingField) {
        const patterns = {
          'name': ['name', 'title', 'company'],
          'email': ['email', 'mail'],
          'phone': ['phone', 'mobile', 'contact'],
          'amount': ['amount', 'price', 'cost', 'value'],
          'date': ['date', 'created', 'modified'],
          'status': ['status', 'state'],
          'description': ['description', 'notes', 'details'],
        };
        
        Object.entries(patterns).forEach(([fieldType, keywords]) => {
          keywords.forEach(keyword => {
            if (normalizedHeader.includes(keyword) && !matchingField) {
              matchingField = config.fields.find(field => 
                field.name.toLowerCase().includes(fieldType)
              );
            }
          });
        });
      }
      
      if (matchingField) {
        newMapping[header] = matchingField.name;
      }
    });
    
    onFieldMappingChange(newMapping);
    setAutoMapped(true);
  };

  return (
    <div className="space-y-6">
      <div className="text-center">
        <Settings className="mx-auto h-16 w-16 text-muted-foreground mb-4" />
        <h3 className="text-lg font-semibold mb-2">Configure Import Settings</h3>
        <p className="text-muted-foreground mb-6">
          Map your Excel columns to the correct fields and configure import behavior.
        </p>
      </div>

      {/* Field Mapping */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Field Mapping</CardTitle>
              <CardDescription>
                Map your Excel columns to the correct database fields
              </CardDescription>
            </div>
            <Button onClick={autoMapFields} variant="outline" size="sm">
              Auto Map Fields
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {data.headers.map((header, index) => (
            <div key={index} className="flex items-center space-x-4 p-3 border rounded-lg">
              <div className="flex-1">
                <div className="font-medium">{header}</div>
                <div className="text-sm text-muted-foreground">
                  Excel Column {index + 1}
                </div>
              </div>
              
              <ArrowRight className="h-4 w-4 text-muted-foreground" />
              
              <div className="flex-1">
                <Select
                  value={fieldMapping[header] || "skip"}
                  onValueChange={(value) => handleFieldMappingChange(header, value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select field..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="skip">Skip this column</SelectItem>
                    {config.fields.map((field) => (
                      <SelectItem 
                        key={field.name} 
                        value={field.name}
                        disabled={Object.values(fieldMapping).includes(field.name) && fieldMapping[header] !== field.name}
                      >
                        <div className="flex items-center space-x-2">
                          <span>{field.label}</span>
                          {field.required && (
                            <Badge variant="secondary" className="text-xs">Required</Badge>
                          )}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          ))}
          
          {requiredUnmappedFields.length > 0 && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                <div className="space-y-2">
                  <p className="font-medium">Required fields not mapped:</p>
                  <div className="flex flex-wrap gap-2">
                    {requiredUnmappedFields.map((field) => (
                      <Badge key={field.name} variant="destructive">
                        {field.label}
                      </Badge>
                    ))}
                  </div>
                </div>
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Import Options */}
      <Card>
        <CardHeader>
          <CardTitle>Import Options</CardTitle>
          <CardDescription>
            Configure how the import should handle existing data
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Merge with Existing Data</Label>
                <p className="text-sm text-muted-foreground">
                  Update existing records instead of creating duplicates
                </p>
              </div>
              <Switch
                checked={importOptions.mergeExisting}
                onCheckedChange={(checked) =>
                  onImportOptionsChange({ ...importOptions, mergeExisting: checked })
                }
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Skip Duplicates</Label>
                <p className="text-sm text-muted-foreground">
                  Skip records that already exist in the database
                </p>
              </div>
              <Switch
                checked={importOptions.skipDuplicates}
                onCheckedChange={(checked) =>
                  onImportOptionsChange({ ...importOptions, skipDuplicates: checked })
                }
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Update Conflicts</Label>
                <p className="text-sm text-muted-foreground">
                  Automatically resolve conflicts by updating with new data
                </p>
              </div>
              <Switch
                checked={importOptions.updateConflicts}
                onCheckedChange={(checked) =>
                  onImportOptionsChange({ ...importOptions, updateConflicts: checked })
                }
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Create Missing Records</Label>
                <p className="text-sm text-muted-foreground">
                  Create new records for data that doesn't exist
                </p>
              </div>
              <Switch
                checked={importOptions.createMissing}
                onCheckedChange={(checked) =>
                  onImportOptionsChange({ ...importOptions, createMissing: checked })
                }
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Summary */}
      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          <div className="space-y-2">
            <p className="font-medium">Import Summary:</p>
            <ul className="text-sm space-y-1">
              <li>• {Object.keys(fieldMapping).length} columns mapped</li>
              <li>• {data.valid.length} valid records will be processed</li>
              <li>• {importOptions.mergeExisting ? 'Will merge' : 'Will not merge'} with existing data</li>
              <li>• {importOptions.skipDuplicates ? 'Will skip' : 'Will not skip'} duplicates</li>
            </ul>
          </div>
        </AlertDescription>
      </Alert>
    </div>
  );
}
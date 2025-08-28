import { useState, useMemo } from "react";
import { Upload, FileSpreadsheet, Eye, Settings, CheckCircle2, AlertCircle, Download, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { ObjectUploader } from "../ObjectUploader";
import type { UploadResult } from "@uppy/core";
import UploadStep from "./steps/upload-step";
import PreviewStep from "./steps/preview-step";
import ConfigureStep from "./steps/configure-step";
import ImportStep from "./steps/import-step";
import ResultsStep from "./steps/results-step";

export interface ImportField {
  name: string;
  label: string;
  type: 'text' | 'number' | 'date' | 'email' | 'select';
  required?: boolean;
  options?: string[];
  validation?: (value: any) => string | null;
}

export interface ImportConfig {
  type: 'client-billing' | 'vendor-billing' | 'service-partners' | 'active-clients' | 'enquiries';
  fields: ImportField[];
  endpoint: string;
  templateEndpoint: string;
  displayName: string;
}

export interface ParsedData {
  headers: string[];
  rows: any[][];
  valid: any[];
  invalid: any[];
  duplicates: any[];
  conflicts: any[];
}

export interface ImportResult {
  success: number;
  errors: string[];
  warnings: string[];
  skipped: number;
  merged: number;
  created: number;
}

interface IntelligentImportWizardProps {
  config: ImportConfig;
  onComplete?: (result: ImportResult) => void;
  onCancel?: () => void;
}

const WIZARD_STEPS = [
  { id: 'upload', title: 'Upload File', icon: Upload },
  { id: 'preview', title: 'Preview Data', icon: Eye },
  { id: 'configure', title: 'Configure Import', icon: Settings },
  { id: 'import', title: 'Import Data', icon: RefreshCw },
  { id: 'results', title: 'View Results', icon: CheckCircle2 },
];

export default function IntelligentImportWizard({ 
  config, 
  onComplete, 
  onCancel 
}: IntelligentImportWizardProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [parsedData, setParsedData] = useState<ParsedData | null>(null);
  const [fieldMapping, setFieldMapping] = useState<Record<string, string>>({});
  const [importOptions, setImportOptions] = useState({
    mergeExisting: true,
    skipDuplicates: false,
    updateConflicts: true,
    createMissing: true,
  });
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const { toast } = useToast();

  const currentStepData = WIZARD_STEPS[currentStep];
  const progress = ((currentStep + 1) / WIZARD_STEPS.length) * 100;

  const canProceed = useMemo(() => {
    switch (currentStep) {
      case 0: return parsedData !== null;
      case 1: return parsedData && parsedData.valid.length > 0;
      case 2: return Object.keys(fieldMapping).length > 0;
      case 3: return importResult !== null;
      default: return true;
    }
  }, [currentStep, parsedData, fieldMapping, importResult]);

  const handleNext = () => {
    if (currentStep < WIZARD_STEPS.length - 1 && canProceed) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleDataParsed = (data: ParsedData) => {
    setParsedData(data);
    
    // Auto-generate field mapping based on headers
    const mapping: Record<string, string> = {};
    data.headers.forEach(header => {
      const normalizedHeader = header.toLowerCase().replace(/[^a-z0-9]/g, '');
      const matchingField = config.fields.find(field => 
        field.name.toLowerCase().replace(/[^a-z0-9]/g, '') === normalizedHeader ||
        field.label.toLowerCase().replace(/[^a-z0-9]/g, '') === normalizedHeader
      );
      if (matchingField) {
        mapping[header] = matchingField.name;
      }
    });
    setFieldMapping(mapping);
  };

  const handleImportComplete = (result: ImportResult) => {
    setImportResult(result);
    toast({
      title: "Import Complete",
      description: `Successfully processed ${result.success + result.merged} records`,
    });
    if (onComplete) {
      onComplete(result);
    }
  };

  return (
    <div className="space-y-6">
      {/* Progress Header */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold">Import {config.displayName}</h2>
            <p className="text-muted-foreground">
              Step {currentStep + 1} of {WIZARD_STEPS.length}: {currentStepData?.title || 'Processing'}
            </p>
          </div>
          <div className="flex items-center space-x-2">
            <span className="text-sm text-muted-foreground">{Math.round(progress)}% Complete</span>
            <Progress value={progress} className="w-32" />
          </div>
        </div>

        {/* Step Navigation */}
        <div className="flex items-center space-x-2 overflow-x-auto pb-2">
          {WIZARD_STEPS.map((step, index) => {
            const Icon = step.icon;
            const isActive = index === currentStep;
            const isCompleted = index < currentStep;
            const isAccessible = index <= currentStep;

            return (
              <Button
                key={step.id}
                variant={isActive ? "default" : isCompleted ? "secondary" : "ghost"}
                size="sm"
                className={`flex items-center space-x-2 whitespace-nowrap ${
                  !isAccessible ? 'opacity-50 cursor-not-allowed' : ''
                }`}
                onClick={() => isAccessible && setCurrentStep(index)}
                disabled={!isAccessible}
              >
                <Icon size={16} />
                <span>{step.title}</span>
                {isCompleted && <CheckCircle2 size={14} className="text-green-600" />}
              </Button>
            );
          })}
        </div>
      </div>

      {/* Step Content */}
      <Card>
        <CardContent className="p-6">
          {currentStep === 0 && (
            <UploadStep
              config={config}
              onDataParsed={handleDataParsed}
              isProcessing={isProcessing}
              setIsProcessing={setIsProcessing}
            />
          )}

          {currentStep === 1 && parsedData && (
            <PreviewStep
              config={config}
              data={parsedData}
              onDataUpdated={setParsedData}
            />
          )}

          {currentStep === 2 && parsedData && (
            <ConfigureStep
              config={config}
              data={parsedData}
              fieldMapping={fieldMapping}
              importOptions={importOptions}
              onFieldMappingChange={setFieldMapping}
              onImportOptionsChange={setImportOptions}
            />
          )}

          {currentStep === 3 && parsedData && (
            <ImportStep
              config={config}
              data={parsedData}
              fieldMapping={fieldMapping}
              importOptions={importOptions}
              onImportComplete={handleImportComplete}
              isProcessing={isProcessing}
              setIsProcessing={setIsProcessing}
            />
          )}

          {currentStep === 4 && importResult && (
            <ResultsStep
              config={config}
              result={importResult}
              onStartOver={() => {
                setCurrentStep(0);
                setParsedData(null);
                setImportResult(null);
                setFieldMapping({});
              }}
            />
          )}
        </CardContent>
      </Card>

      {/* Navigation Footer */}
      <div className="flex justify-between">
        <div className="flex space-x-2">
          {onCancel && (
            <Button variant="outline" onClick={onCancel}>
              Cancel
            </Button>
          )}
          {currentStep > 0 && (
            <Button variant="outline" onClick={handlePrevious}>
              Previous
            </Button>
          )}
        </div>

        <div className="flex space-x-2">
          {currentStep < WIZARD_STEPS.length - 1 && (
            <Button 
              onClick={handleNext} 
              disabled={!canProceed || isProcessing}
            >
              {currentStep === 3 ? "Start Import" : "Next"}
            </Button>
          )}
          {currentStep === WIZARD_STEPS.length - 1 && onComplete && (
            <Button onClick={() => onComplete(importResult!)}>
              Finish
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { CheckCircle, AlertTriangle, Clock, Info, ArrowRight, X } from 'lucide-react';

interface AIActionPreviewProps {
  preview: any;
  intent: any;
  onConfirm: (approved: boolean) => void;
  isExecuting?: boolean;
}

export function AIActionPreview({ preview, intent, onConfirm, isExecuting = false }: AIActionPreviewProps) {
  const [showDetails, setShowDetails] = useState(false);

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'booking_preview':
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'assignment_preview':
        return <ArrowRight className="h-4 w-4 text-blue-600" />;
      case 'trip_closure_preview':
        return <Clock className="h-4 w-4 text-orange-600" />;
      case 'billing_preview':
        return <Info className="h-4 w-4 text-purple-600" />;
      default:
        return <Info className="h-4 w-4 text-gray-600" />;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'booking_preview':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'assignment_preview':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'trip_closure_preview':
        return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'billing_preview':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  return (
    <Card className="w-full max-w-2xl mx-auto" data-testid="ai-action-preview">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {getTypeIcon(preview.type)}
            <div>
              <CardTitle className="text-lg">{preview.summary}</CardTitle>
              <CardDescription>Preview before execution</CardDescription>
            </div>
          </div>
          <Badge 
            className={`${getTypeColor(preview.type)} font-medium`}
            data-testid={`badge-${preview.type}`}
          >
            {intent.kind.replace('_', ' ')}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Details Section */}
        <div className="space-y-3">
          <h4 className="font-medium text-sm text-gray-700">Details</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
            {Object.entries(preview.details || {}).map(([key, value]) => (
              <div key={key} className="flex justify-between">
                <span className="text-gray-600 capitalize">{key.replace(/_/g, ' ')}:</span>
                <span className="font-medium text-right">{String(value)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Billing Section (if applicable) */}
        {preview.billing && (
          <>
            <Separator />
            <div className="space-y-3">
              <h4 className="font-medium text-sm text-gray-700">Billing Breakdown</h4>
              <div className="bg-gray-50 p-3 rounded-lg space-y-2 text-sm">
                {Object.entries(preview.billing).map(([key, value]) => (
                  <div key={key} className="flex justify-between">
                    <span className="text-gray-600 capitalize">{key.replace(/_/g, ' ')}:</span>
                    <span className="font-medium">
                      {key.includes('amount') || key === 'total' ? `₹${value}` : String(value)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {/* Actions Section */}
        <div className="space-y-3">
          <h4 className="font-medium text-sm text-gray-700">Actions to be performed</h4>
          <ul className="space-y-2">
            {(preview.actions || []).map((action: string, index: number) => (
              <li key={index} className="flex items-center gap-2 text-sm">
                <CheckCircle className="h-3 w-3 text-green-500 flex-shrink-0" />
                <span className="text-gray-700">{action}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* SLA Section (if applicable) */}
        {preview.sla && (
          <>
            <Separator />
            <div className="flex items-center gap-2 text-sm">
              <Clock className="h-4 w-4 text-orange-500" />
              <span className="text-gray-600">SLA Target:</span>
              <Badge variant="outline">{preview.sla}</Badge>
            </div>
          </>
        )}

        {/* Warnings Section */}
        {preview.warnings && preview.warnings.length > 0 && (
          <Alert className="border-orange-200 bg-orange-50">
            <AlertTriangle className="h-4 w-4 text-orange-600" />
            <AlertDescription>
              <div className="space-y-1">
                {preview.warnings.map((warning: string, index: number) => (
                  <div key={index} className="text-orange-700 text-sm">{warning}</div>
                ))}
              </div>
            </AlertDescription>
          </Alert>
        )}

        {/* Advanced Details Toggle */}
        <div className="pt-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowDetails(!showDetails)}
            className="text-xs"
            data-testid="toggle-details"
          >
            {showDetails ? 'Hide' : 'Show'} technical details
          </Button>
          
          {showDetails && (
            <div className="mt-3 p-3 bg-gray-50 rounded-lg">
              <pre className="text-xs text-gray-600 whitespace-pre-wrap overflow-auto">
                {JSON.stringify({ intent, preview }, null, 2)}
              </pre>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex justify-end gap-3 pt-4 border-t">
          <Button
            variant="outline"
            onClick={() => onConfirm(false)}
            disabled={isExecuting}
            data-testid="button-cancel"
          >
            <X className="h-4 w-4 mr-2" />
            Cancel
          </Button>
          <Button
            onClick={() => onConfirm(true)}
            disabled={isExecuting}
            className="bg-blue-600 hover:bg-blue-700"
            data-testid="button-confirm"
          >
            {isExecuting ? (
              <>
                <Clock className="h-4 w-4 mr-2 animate-spin" />
                Executing...
              </>
            ) : (
              <>
                <CheckCircle className="h-4 w-4 mr-2" />
                Confirm & Execute
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
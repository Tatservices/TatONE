import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Textarea } from '@/components/ui/textarea';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { format } from 'date-fns';
import { CalendarIcon, Info, ArrowRight } from 'lucide-react';

interface SlotFillingData {
  missing_field: string;
  prompt: string;
  type: string;
  options?: string[];
  partial_intent?: any;
}

interface AISlotFillingProps {
  slotData: SlotFillingData;
  onComplete: (field: string, value: any) => void;
  onCancel: () => void;
}

export function AISlotFilling({ slotData, onComplete, onCancel }: AISlotFillingProps) {
  const [value, setValue] = useState<any>('');
  const [date, setDate] = useState<Date>();

  const handleSubmit = () => {
    let finalValue = value;
    
    if (slotData.type === 'date' && date) {
      finalValue = date.toISOString();
    } else if (slotData.type === 'boolean') {
      finalValue = value === 'true';
    } else if (slotData.type === 'number') {
      finalValue = parseFloat(value) || 0;
    }
    
    if (finalValue !== '' && finalValue !== undefined) {
      onComplete(slotData.missing_field, finalValue);
    }
  };

  const renderInput = () => {
    switch (slotData.type) {
      case 'enum':
        return (
          <Select value={value} onValueChange={setValue}>
            <SelectTrigger data-testid={`select-${slotData.missing_field}`}>
              <SelectValue placeholder="Select an option..." />
            </SelectTrigger>
            <SelectContent>
              {slotData.options?.map((option) => (
                <SelectItem key={option} value={option}>
                  {option.replace(/_/g, ' ')}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );
        
      case 'boolean':
        return (
          <Select value={value} onValueChange={setValue}>
            <SelectTrigger data-testid={`select-${slotData.missing_field}`}>
              <SelectValue placeholder="Select..." />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="true">Yes</SelectItem>
              <SelectItem value="false">No</SelectItem>
            </SelectContent>
          </Select>
        );
        
      case 'date':
        return (
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className="w-full justify-start text-left font-normal"
                data-testid={`date-${slotData.missing_field}`}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {date ? format(date, "PPP") : <span>Pick a date</span>}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0">
              <Calendar
                mode="single"
                selected={date}
                onSelect={setDate}
                initialFocus
              />
            </PopoverContent>
          </Popover>
        );
        
      case 'number':
        return (
          <Input
            type="number"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="Enter a number..."
            data-testid={`input-${slotData.missing_field}`}
          />
        );
        
      default:
        // Handle multi-line text for certain fields
        if (slotData.missing_field.includes('description') || 
            slotData.missing_field.includes('requirements') ||
            slotData.missing_field.includes('reason')) {
          return (
            <Textarea
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="Enter details..."
              className="min-h-[100px]"
              data-testid={`textarea-${slotData.missing_field}`}
            />
          );
        }
        
        return (
          <Input
            type="text"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="Enter value..."
            data-testid={`input-${slotData.missing_field}`}
          />
        );
    }
  };

  const getFieldIcon = () => {
    if (slotData.missing_field.includes('phone')) return '📞';
    if (slotData.missing_field.includes('email')) return '📧';
    if (slotData.missing_field.includes('company')) return '🏢';
    if (slotData.missing_field.includes('driver')) return '👨‍✈️';
    if (slotData.missing_field.includes('vehicle')) return '🚗';
    if (slotData.missing_field.includes('date') || slotData.missing_field.includes('time')) return '📅';
    if (slotData.missing_field.includes('location') || slotData.missing_field.includes('pickup') || slotData.missing_field.includes('drop')) return '📍';
    if (slotData.missing_field.includes('amount') || slotData.missing_field.includes('cost')) return '💰';
    return '📝';
  };

  const getValidationHint = () => {
    if (slotData.missing_field.includes('phone')) {
      return 'Enter 10-digit mobile number (e.g., 9876543210)';
    }
    if (slotData.missing_field.includes('email')) {
      return 'Enter valid email address (e.g., user@company.com)';
    }
    if (slotData.missing_field.includes('bookingId')) {
      return 'Enter booking ID (e.g., 250826T432)';
    }
    if (slotData.missing_field.includes('vehicle') && slotData.missing_field.includes('Number')) {
      return 'Enter vehicle registration (e.g., KA02MJ4264)';
    }
    return null;
  };

  return (
    <Card className="w-full max-w-lg mx-auto" data-testid="ai-slot-filling">
      <CardHeader className="pb-4">
        <div className="flex items-center gap-3">
          <div className="text-2xl">{getFieldIcon()}</div>
          <div>
            <CardTitle className="text-lg">Need More Information</CardTitle>
            <CardDescription>Please provide the missing details</CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Show what we already know */}
        {slotData.partial_intent && Object.keys(slotData.partial_intent).length > 1 && (
          <Alert className="border-blue-200 bg-blue-50">
            <Info className="h-4 w-4 text-blue-600" />
            <AlertDescription>
              <div className="text-blue-700 text-sm">
                <strong>What I understood:</strong>
                <div className="mt-1 space-y-1">
                  {Object.entries(slotData.partial_intent)
                    .filter(([key]) => key !== 'kind')
                    .map(([key, value]) => (
                      <div key={key} className="flex justify-between">
                        <span className="capitalize">{key.replace(/_/g, ' ')}:</span>
                        <Badge variant="secondary" className="text-xs">
                          {typeof value === 'object' && value !== null 
                            ? Object.values(value).join(' → ') 
                            : String(value)}
                        </Badge>
                      </div>
                    ))}
                </div>
              </div>
            </AlertDescription>
          </Alert>
        )}

        {/* Input field */}
        <div className="space-y-2">
          <Label htmlFor="slot-input" className="text-sm font-medium">
            {slotData.prompt}
          </Label>
          {renderInput()}
          {getValidationHint() && (
            <p className="text-xs text-gray-500">{getValidationHint()}</p>
          )}
        </div>

        {/* Action buttons */}
        <div className="flex justify-end gap-3 pt-4 border-t">
          <Button
            variant="outline"
            onClick={onCancel}
            data-testid="button-cancel-slot"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={!value && !date}
            className="bg-blue-600 hover:bg-blue-700"
            data-testid="button-continue-slot"
          >
            <ArrowRight className="h-4 w-4 mr-2" />
            Continue
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Download, Camera, CheckCircle, XCircle } from "lucide-react";

interface ScreenshotResult {
  filename: string;
  path: string;
  status: 'success' | 'failed';
}

export default function ScreenshotGenerator() {
  const [isGenerating, setIsGenerating] = useState(false);
  const [results, setResults] = useState<ScreenshotResult[]>([]);
  const { toast } = useToast();

  const screenshotConfigs = [
    { filename: 'login.png', description: 'Login page' },
    { filename: 'dashboard.png', description: 'Dashboard overview' },
    { filename: 'enquiries.png', description: 'Enquiries management' },
    { filename: 'partners.png', description: 'Service partners' },
    { filename: 'client_profile.png', description: 'Client management' },
    { filename: 'tickets.png', description: 'Service tickets' },
    { filename: 'rentals.png', description: 'Car rentals' },
    { filename: 'billing.png', description: 'Billing management' },
  ];

  const generateAllScreenshots = async () => {
    try {
      setIsGenerating(true);
      setResults([]);
      
      toast({
        title: "Screenshot Generation Started",
        description: "Generating all screenshots for user manual...",
      });

      const response = await apiRequest("POST", "/api/admin/generate-screenshots", {}) as any;
      
      if (response.success) {
        setResults(response.results);
        toast({
          title: "Screenshots Generated",
          description: `Successfully generated ${response.results.filter((r: any) => r.status === 'success').length} screenshots`,
        });
      } else {
        throw new Error(response.message || 'Failed to generate screenshots');
      }
      
    } catch (error) {
      console.error('Screenshot generation error:', error);
      toast({
        title: "Generation Failed",
        description: error instanceof Error ? error.message : "Failed to generate screenshots",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const generateSingleScreenshot = async (url: string, filename: string) => {
    try {
      const response = await apiRequest("POST", "/api/admin/screenshot", {
        url,
        filename,
        waitFor: 2000
      }) as any;
      
      if (response.success) {
        toast({
          title: "Screenshot Captured",
          description: `Successfully captured ${filename}`,
        });
        
        // Update results if this was part of a batch
        setResults(prev => prev.map(r => 
          r.filename === filename 
            ? { ...r, status: 'success' as const, path: response.path }
            : r
        ));
      } else {
        throw new Error(response.message || 'Failed to capture screenshot');
      }
      
    } catch (error) {
      console.error('Screenshot capture error:', error);
      toast({
        title: "Capture Failed",
        description: `Failed to capture ${filename}`,
        variant: "destructive",
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Screenshot Generator</h2>
          <p className="text-muted-foreground">
            Generate screenshots for the user manual documentation
          </p>
        </div>
        <Button 
          onClick={generateAllScreenshots} 
          disabled={isGenerating}
          size="lg"
          data-testid="button-generate-all-screenshots"
        >
          <Camera className="h-4 w-4 mr-2" />
          {isGenerating ? "Generating..." : "Generate All Screenshots"}
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>User Manual Screenshots</CardTitle>
          <CardDescription>
            Required screenshots for the complete user manual. Click "Generate All" to capture all pages automatically.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {screenshotConfigs.map((config) => {
              const result = results.find(r => r.filename === config.filename);
              
              return (
                <div 
                  key={config.filename}
                  className="border rounded-lg p-4 space-y-3"
                  data-testid={`screenshot-card-${config.filename}`}
                >
                  <div className="flex items-center justify-between">
                    <h4 className="font-medium">{config.filename}</h4>
                    {result && (
                      <Badge variant={result.status === 'success' ? 'default' : 'destructive'}>
                        {result.status === 'success' ? (
                          <CheckCircle className="h-3 w-3 mr-1" />
                        ) : (
                          <XCircle className="h-3 w-3 mr-1" />
                        )}
                        {result.status}
                      </Badge>
                    )}
                  </div>
                  
                  <p className="text-sm text-muted-foreground">
                    {config.description}
                  </p>
                  
                  <div className="flex gap-2">
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => generateSingleScreenshot(
                        `${window.location.origin}${config.filename === 'login.png' ? '' : '/' + config.filename.replace('.png', '').replace('_', '-')}`,
                        config.filename
                      )}
                      disabled={isGenerating}
                      data-testid={`button-capture-${config.filename}`}
                    >
                      <Camera className="h-3 w-3 mr-1" />
                      Capture
                    </Button>
                    
                    {result?.status === 'success' && (
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => window.open(result.path, '_blank')}
                        data-testid={`button-view-${config.filename}`}
                      >
                        <Download className="h-3 w-3 mr-1" />
                        View
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {results.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Generation Results</CardTitle>
            <CardDescription>
              Results from the last screenshot generation run
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {results.map((result, index) => (
                <div 
                  key={index}
                  className="flex items-center justify-between p-3 border rounded"
                  data-testid={`result-${result.filename}`}
                >
                  <div className="flex items-center gap-3">
                    {result.status === 'success' ? (
                      <CheckCircle className="h-4 w-4 text-green-600" />
                    ) : (
                      <XCircle className="h-4 w-4 text-red-600" />
                    )}
                    <span className="font-medium">{result.filename}</span>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <Badge variant={result.status === 'success' ? 'default' : 'destructive'}>
                      {result.status}
                    </Badge>
                    
                    {result.status === 'success' && (
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => window.open(result.path, '_blank')}
                      >
                        <Download className="h-3 w-3" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h3 className="font-semibold text-blue-900 mb-2">Instructions</h3>
        <ul className="text-sm text-blue-800 space-y-1">
          <li>• Screenshots are automatically saved to the <code>/screenshots</code> directory</li>
          <li>• Generated files use the exact names required for the user manual</li>
          <li>• Make sure you're logged in before generating screenshots of protected pages</li>
          <li>• Screenshots are captured at 1366x768 resolution for consistency</li>
          <li>• Failed screenshots can be retried individually using the "Capture" button</li>
        </ul>
      </div>
    </div>
  );
}
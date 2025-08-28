import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Brain, Send, FileDown, Target, TrendingUp, AlertTriangle, Lightbulb, BarChart3 } from "lucide-react";

interface AIResponse {
  explanation: string;
  path?: string;
  confidence?: number;
  alternatives?: string[];
  recommendations?: string[];
}

export default function AIAssistPanel() {
  const [query, setQuery] = useState("");
  const [response, setResponse] = useState<AIResponse | null>(null);
  const { toast } = useToast();

  const aiInterpretMutation = useMutation({
    mutationFn: async (query: string) => {
      const response = await apiRequest("POST", "/api/ai/interpret", {
        query,
        context: { module: "six-sigma" }
      });
      return response.json();
    },
    onSuccess: (data: any) => {
      // Ensure data has the right structure for AIResponse
      const formattedResponse: AIResponse = {
        explanation: typeof data.explanation === 'string' ? data.explanation : 
                    typeof data === 'string' ? data : 
                    'AI analysis completed',
        path: data.path || undefined,
        confidence: data.confidence || undefined,
        alternatives: Array.isArray(data.alternatives) ? data.alternatives : undefined,
        recommendations: Array.isArray(data.recommendations) ? data.recommendations : undefined,
      };
      setResponse(formattedResponse);
    },
    onError: (error: any) => {
      console.error('AI mutation error:', error);
      toast({
        title: "Error",
        description: typeof error === 'string' ? error : "Failed to get AI insights",
        variant: "destructive",
      });
    },
  });

  const generateReportMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/ai/report", {
        report: "six-sigma-dmaic",
        metrics: true
      });
      return response.blob();
    },
    onSuccess: (blob) => {
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `TatGO-SixSigma-Report-${new Date().toISOString().split('T')[0]}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      
      toast({
        title: "Success",
        description: "Six Sigma report downloaded successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error", 
        description: "Failed to generate report",
        variant: "destructive",
      });
    },
  });

  const handleQuery = () => {
    if (!query.trim()) return;
    aiInterpretMutation.mutate(query);
  };

  const quickQueries = [
    "Show bookings likely to breach SLA today",
    "Which vendors are most reliable this week?", 
    "Generate Six Sigma performance report",
    "Identify top root causes for delays",
    "Show invoice accuracy trends",
    "Predict next week's SLA risks"
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-4">
        <Brain className="text-blue-500" size={20} />
        <h3 className="font-semibold">AI Six Sigma Assistant</h3>
      </div>

      {/* Query Input */}
      <div className="space-y-2">
        <div className="flex gap-2">
          <Input
            placeholder="Ask about SLA performance, quality metrics, or process improvements..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleQuery()}
            className="flex-1"
          />
          <Button 
            onClick={handleQuery}
            disabled={aiInterpretMutation.isPending || !query.trim()}
            size="sm"
          >
            <Send size={16} />
          </Button>
        </div>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">Quick Insights</CardTitle>
          <CardDescription className="text-xs">
            Common Six Sigma queries
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {quickQueries.map((quickQuery, index) => (
            <Button
              key={index}
              variant="ghost"
              size="sm"
              className="w-full justify-start text-xs h-8"
              onClick={() => {
                setQuery(quickQuery);
                aiInterpretMutation.mutate(quickQuery);
              }}
              disabled={aiInterpretMutation.isPending}
            >
              {quickQuery}
            </Button>
          ))}
        </CardContent>
      </Card>

      {/* AI Response */}
      {response && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <Lightbulb size={16} className="text-yellow-500" />
              AI Insights
              {response.confidence && (
                <Badge variant="outline" className="text-xs">
                  {Math.round(response.confidence * 100)}% confidence
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="text-sm">
              {response.explanation}
            </div>
            
            {response.recommendations && response.recommendations.length > 0 && (
              <div>
                <h4 className="text-xs font-medium mb-2 text-blue-600">Recommendations:</h4>
                <ul className="text-xs space-y-1 text-muted-foreground">
                  {response.recommendations.map((rec, index) => (
                    <li key={index}>• {rec}</li>
                  ))}
                </ul>
              </div>
            )}

            {response.alternatives && response.alternatives.length > 0 && (
              <div>
                <h4 className="text-xs font-medium mb-2 text-purple-600">Alternative Actions:</h4>
                <ul className="text-xs space-y-1 text-muted-foreground">
                  {response.alternatives.map((alt, index) => (
                    <li key={index}>• {alt}</li>
                  ))}
                </ul>
              </div>
            )}

            {response.path && (
              <Button
                variant="outline"
                size="sm"
                className="w-full text-xs"
                onClick={() => window.location.href = response.path!}
              >
                Go to Suggested Page
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {/* Loading State */}
      {aiInterpretMutation.isPending && (
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center space-x-2">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-500"></div>
              <span className="text-sm text-muted-foreground">
                Analyzing with AI...
              </span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Report Generation */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-2">
            <BarChart3 size={16} className="text-green-500" />
            Six Sigma Reports
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Button
            variant="outline"
            size="sm"
            className="w-full gap-2"
            onClick={() => generateReportMutation.mutate()}
            disabled={generateReportMutation.isPending}
          >
            <FileDown size={16} />
            Generate DMAIC Report
          </Button>
        </CardContent>
      </Card>

      {/* Control Limits Helper */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-2">
            <Target size={16} className="text-orange-500" />
            Control Limits
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="text-xs space-y-1">
            <div className="flex justify-between">
              <span>SLA Breach:</span>
              <span className="font-medium">&lt; 2%</span>
            </div>
            <div className="flex justify-between">
              <span>CSAT Score:</span>
              <span className="font-medium">&gt; 4.0★</span>
            </div>
            <div className="flex justify-between">
              <span>Invoice Accuracy:</span>
              <span className="font-medium">&gt; 99%</span>
            </div>
            <div className="flex justify-between">
              <span>Assignment Time:</span>
              <span className="font-medium">&lt; 15min</span>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="w-full text-xs"
            onClick={() => {
              setQuery("Set new control limits based on recent performance");
              aiInterpretMutation.mutate("Set new control limits based on recent performance");
            }}
          >
            Adjust Control Limits
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
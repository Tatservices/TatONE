import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { ArrowRight, UserCheck, Timer, Mail, FileText, Target, TrendingUp, AlertTriangle, CheckCircle, BarChart3, Brain } from "lucide-react";
import AIAssistPanel from "./ai-assist-panel";

interface KPIMetrics {
  pending: {
    assignTimeMin: number;
    slaBreachesPct: number;
    backlog: number;
  };
  active: {
    atRisk: number;
    avgDelayMin: number;
    onTime: number;
  };
  completed: {
    csat: number;
    complaintsPct: number;
    feedbackPending: number;
  };
  billing: {
    invoiceAccuracyPct: number;
    pendingBills: number;
    revenueAtRisk: number;
  };
  closed: {
    slaCompliancePct: number;
    weeklyVolume: number;
    avgCycleTime: number;
  };
}

const stages = [
  {
    key: "define",
    title: "Pending Action",
    subtitle: "Define + Measure",
    icon: UserCheck,
    color: "bg-blue-500",
    description: "Vendor & driver assignment with SLA monitoring",
    phase: "DEFINE/MEASURE"
  },
  {
    key: "measure",
    title: "Active Trip", 
    subtitle: "Measure + Analyze",
    icon: Timer,
    color: "bg-orange-500",
    description: "Real-time trip monitoring and SLA tracking",
    phase: "MEASURE/ANALYZE"
  },
  {
    key: "analyze",
    title: "Completed",
    subtitle: "Analyze + Improve", 
    icon: Mail,
    color: "bg-purple-500",
    description: "Customer feedback and quality analysis",
    phase: "ANALYZE/IMPROVE"
  },
  {
    key: "improve",
    title: "Ready to Bill",
    subtitle: "Improve",
    icon: FileText,
    color: "bg-green-500", 
    description: "Invoice accuracy and billing optimization",
    phase: "IMPROVE"
  },
  {
    key: "control",
    title: "Billed & Closed",
    subtitle: "Control",
    icon: CheckCircle,
    color: "bg-teal-500",
    description: "Process control and compliance validation",
    phase: "CONTROL"
  }
];

function StageCard({ stage, metrics, onClick }: { stage: any; metrics: any; onClick: () => void }) {
  const Icon = stage.icon;
  
  const getMetricValue = () => {
    switch(stage.key) {
      case "define": return `${metrics.pending.assignTimeMin}min avg`;
      case "measure": return `${metrics.active.atRisk} at risk`;
      case "analyze": return `${metrics.completed.csat}★ CSAT`;
      case "improve": return `${metrics.billing.invoiceAccuracyPct}% accuracy`;
      case "control": return `${metrics.closed.slaCompliancePct}% compliance`;
      default: return "N/A";
    }
  };

  const getStatusColor = () => {
    switch(stage.key) {
      case "define": return metrics.pending.slaBreachesPct > 2 ? "text-red-500" : "text-green-500";
      case "measure": return metrics.active.atRisk > 5 ? "text-red-500" : "text-green-500";
      case "analyze": return metrics.completed.csat < 4.0 ? "text-yellow-500" : "text-green-500";
      case "improve": return metrics.billing.invoiceAccuracyPct < 99 ? "text-yellow-500" : "text-green-500";
      case "control": return metrics.closed.slaCompliancePct < 97 ? "text-red-500" : "text-green-500";
      default: return "text-gray-500";
    }
  };

  return (
    <Card className="cursor-pointer hover:shadow-lg transition-all duration-200" onClick={onClick}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className={`p-2 rounded-lg ${stage.color} text-white`}>
            <Icon size={20} />
          </div>
          <Badge variant="outline" className="text-xs">{stage.phase}</Badge>
        </div>
        <CardTitle className="text-lg">{stage.title}</CardTitle>
        <CardDescription className="text-sm">{stage.description}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Key Metric</span>
            <span className={`text-lg font-bold ${getStatusColor()}`}>
              {getMetricValue()}
            </span>
          </div>
          <Progress 
            value={stage.key === "control" ? metrics.closed.slaCompliancePct : 
                   stage.key === "improve" ? metrics.billing.invoiceAccuracyPct :
                   stage.key === "analyze" ? (metrics.completed.csat / 5) * 100 :
                   stage.key === "measure" ? Math.max(0, 100 - metrics.active.atRisk * 10) :
                   Math.max(0, 100 - metrics.pending.slaBreachesPct * 10)} 
            className="h-2" 
          />
        </div>
      </CardContent>
    </Card>
  );
}

function KPIDashboard({ metrics }: { metrics: KPIMetrics }) {
  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Target size={16} className="text-blue-500" />
            Assignment SLA
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{metrics.pending.assignTimeMin}min</div>
          <p className="text-xs text-muted-foreground">
            {metrics.pending.slaBreachesPct}% breach rate
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <AlertTriangle size={16} className="text-orange-500" />
            At Risk Trips
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-orange-600">{metrics.active.atRisk}</div>
          <p className="text-xs text-muted-foreground">
            {metrics.active.avgDelayMin}min avg delay
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <TrendingUp size={16} className="text-purple-500" />
            Customer Satisfaction
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{metrics.completed.csat}★</div>
          <p className="text-xs text-muted-foreground">
            {metrics.completed.complaintsPct}% complaints
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <BarChart3 size={16} className="text-green-500" />
            Invoice Accuracy
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{metrics.billing.invoiceAccuracyPct}%</div>
          <p className="text-xs text-muted-foreground">
            {metrics.billing.pendingBills} pending
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <CheckCircle size={16} className="text-teal-500" />
            SLA Compliance
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{metrics.closed.slaCompliancePct}%</div>
          <p className="text-xs text-muted-foreground">
            {metrics.closed.weeklyVolume} weekly
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

export default function SixSigmaFlow() {
  const [selectedStage, setSelectedStage] = useState<string | null>(null);
  const { toast } = useToast();

  // Report generation mutation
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

  // Fetch Six Sigma metrics
  const { data: metrics, isLoading } = useQuery<KPIMetrics>({
    queryKey: ["/api/six-sigma/metrics"],
    queryFn: async () => {
      const token = localStorage.getItem('auth-token');
      const response = await fetch("/api/six-sigma/metrics", {
        headers: token ? { "Authorization": `Bearer ${token}` } : {}
      });
      if (!response.ok) {
        // Return mock data if endpoint doesn't exist yet
        return {
          pending: { assignTimeMin: 12, slaBreachesPct: 2.1, backlog: 8 },
          active: { atRisk: 3, avgDelayMin: 5, onTime: 95 },
          completed: { csat: 4.2, complaintsPct: 1.8, feedbackPending: 5 },
          billing: { invoiceAccuracyPct: 99.2, pendingBills: 12, revenueAtRisk: 0 },
          closed: { slaCompliancePct: 97.3, weeklyVolume: 120, avgCycleTime: 4.2 }
        };
      }
      return response.json();
    },
  });

  const handleStageClick = (stageKey: string) => {
    // Navigate to corresponding workflow tab
    const routes = {
      define: "/enquiries",
      measure: "/car-rentals?status=in_progress", 
      analyze: "/car-rentals?status=completed",
      improve: "/car-rentals?status=billing_pending",
      control: "/car-rentals?status=closed"
    };
    
    const route = routes[stageKey as keyof typeof routes];
    if (route) {
      window.location.href = route;
    }
  };

  if (isLoading || !metrics) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-950 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-gray-200 rounded w-1/3"></div>
            <div className="grid lg:grid-cols-5 gap-4">
              {[1,2,3,4,5].map(i => (
                <div key={i} className="h-48 bg-gray-200 rounded-lg"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-950 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-3">
              <Brain className="text-blue-500" />
              TatGO Six Sigma Workflow
            </h1>
            <p className="text-sm opacity-70 mt-1">
              DMAIC methodology mapped to car rental operations with real-time KPIs and AI insights
            </p>
          </div>
          <Button 
            variant="outline" 
            className="gap-2"
            onClick={() => generateReportMutation.mutate()}
            disabled={generateReportMutation.isPending}
          >
            <FileText size={16} />
            {generateReportMutation.isPending ? "Generating..." : "Generate Report"}
          </Button>
        </div>

        {/* KPI Overview */}
        <KPIDashboard metrics={metrics} />

        {/* DMAIC Flow */}
        <div className="grid lg:grid-cols-[1fr_360px] gap-6">
          <div className="relative">
            <div className="mb-4">
              <h2 className="text-xl font-semibold mb-2">Six Sigma DMAIC Process Flow</h2>
              <p className="text-sm text-muted-foreground">
                Click on any stage to navigate to the corresponding workflow tab
              </p>
            </div>
            
            {/* DMAIC Process Timeline */}
            <div className="mb-8">
              <div className="flex justify-between items-start mb-4">
                {stages.map((stage, i) => (
                  <div key={stage.key} className="flex-1 cursor-pointer group" onClick={() => handleStageClick(stage.key)}>
                    <div className="text-center">
                      {/* Stage Phase Label */}
                      <div className="text-xs font-medium text-gray-500 mb-2">{stage.phase}</div>
                      
                      {/* Stage Circle Icon */}
                      <div className={`mx-auto w-12 h-12 rounded-full ${stage.color} flex items-center justify-center mb-3 group-hover:scale-105 transition-transform`}>
                        <stage.icon className="w-6 h-6 text-white" />
                      </div>
                      
                      {/* Stage Title */}
                      <div className="font-semibold text-gray-900 dark:text-gray-100 mb-1">{stage.title}</div>
                      
                      {/* Key Metric */}
                      <div className="text-lg font-bold text-gray-700 dark:text-gray-300 mb-1">
                        {stage.key === "define" && `${metrics.pending.assignTimeMin}min`}
                        {stage.key === "measure" && `${metrics.active.atRisk}`}
                        {stage.key === "analyze" && `${metrics.completed.csat}★`}
                        {stage.key === "improve" && `${metrics.billing.invoiceAccuracyPct}%`}
                        {stage.key === "control" && `${metrics.closed.slaCompliancePct}%`}
                      </div>
                      
                      {/* Metric Label */}
                      <div className="text-xs text-gray-500">
                        {stage.key === "define" && "avg"}
                        {stage.key === "measure" && "at risk"}
                        {stage.key === "analyze" && "CSAT"}
                        {stage.key === "improve" && "accuracy"}
                        {stage.key === "control" && "compliance"}
                      </div>
                      
                      {/* Progress Bar */}
                      <div className="mt-3 mx-auto w-16 h-2 bg-gray-200 rounded-full overflow-hidden">
                        <div 
                          className={`h-full ${stage.color} transition-all duration-500`}
                          style={{
                            width: stage.key === "control" ? `${metrics.closed.slaCompliancePct}%` : 
                                   stage.key === "improve" ? `${metrics.billing.invoiceAccuracyPct}%` :
                                   stage.key === "analyze" ? `${(metrics.completed.csat / 5) * 100}%` :
                                   stage.key === "measure" ? `${Math.max(0, 100 - metrics.active.atRisk * 10)}%` :
                                   `${Math.max(0, 100 - metrics.pending.slaBreachesPct * 10)}%`
                          }}
                        />
                      </div>
                    </div>
                    
                    {/* Connecting Line */}
                    {i < stages.length - 1 && (
                      <div className="hidden lg:block absolute top-8 left-full w-8 h-0.5 bg-gray-300 transform translate-x-4"></div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Process Details */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2">
                    <UserCheck size={16} className="text-blue-500" />
                    Pending Actions
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="text-sm space-y-1 text-muted-foreground">
                    <li>• Assign Vendor ({metrics.pending.backlog} pending)</li>
                    <li>• Assign Driver & Vehicle</li>
                    <li>• Monitor SLA compliance</li>
                    <li>• Start Trip validation</li>
                  </ul>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2">
                    <Timer size={16} className="text-orange-500" />
                    Active Monitoring
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="text-sm space-y-1 text-muted-foreground">
                    <li>• Real-time SLA tracking</li>
                    <li>• Predictive breach alerts</li>
                    <li>• Trip completion validation</li>
                    <li>• Quality checkpoints</li>
                  </ul>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2">
                    <Mail size={16} className="text-purple-500" />
                    Quality Analysis
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="text-sm space-y-1 text-muted-foreground">
                    <li>• Customer feedback (CSAT)</li>
                    <li>• Root cause analysis</li>
                    <li>• Vendor performance review</li>
                    <li>• Process improvement</li>
                  </ul>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2">
                    <FileText size={16} className="text-green-500" />
                    Process Control
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="text-sm space-y-1 text-muted-foreground">
                    <li>• Invoice accuracy checks</li>
                    <li>• Automated billing validation</li>
                    <li>• Compliance monitoring</li>
                    <li>• Continuous improvement</li>
                  </ul>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* AI Assist Panel */}
          <div className="rounded-2xl p-4 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 shadow-lg">
            <AIAssistPanel />
          </div>
        </div>
      </div>
    </div>
  );
}
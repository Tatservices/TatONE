import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import {
  Brain,
  ChevronRight,
  FileDown,
  BarChart3,
  Clock,
  AlertTriangle,
  Star,
  CheckCircle,
  CreditCard,
  Users,
  Timer,
  TrendingUp
} from "lucide-react";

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

export default function SixSigmaCompact() {
  const [showAI, setShowAI] = useState(true);
  const [query, setQuery] = useState("");
  const [selectedStage, setSelectedStage] = useState<string | null>(null);
  const [componentKey, setComponentKey] = useState(0);
  const { toast } = useToast();

  // Force re-render when component mounts to fix caching issue
  useState(() => {
    setComponentKey(Date.now());
  });

  // Fetch Six Sigma metrics
  const { data: metrics, isLoading } = useQuery<KPIMetrics>({
    queryKey: ["/api/six-sigma/metrics"],
  });

  // AI Query Mutation
  const aiQueryMutation = useMutation({
    mutationFn: async (question: string) => {
      const response = await apiRequest("POST", "/api/ai/interpret", {
        query: question,
        context: "six-sigma-dmaic"
      });
      return response.json();
    },
    onSuccess: (data: any) => {
      // Safe handling of AI response to prevent object rendering
      const explanation = typeof data.explanation === 'string' ? data.explanation : 
                         typeof data === 'string' ? data :
                         JSON.stringify(data, null, 2);
      
      toast({
        title: "AI Insight",
        description: explanation || "Analysis complete",
      });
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
        description: "Six Sigma DMAIC report downloaded successfully",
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

  const askAI = (question: string) => {
    aiQueryMutation.mutate(question);
    setQuery("");
  };

  // DMAIC stages configuration
  const dmiacStages = [
    {
      key: "pending",
      title: "Pending Action",
      subtitle: "Define + Measure",
      icon: Users,
      color: "bg-blue-500",
      kpiLabel: "Avg Assignment Time",
      kpiValue: `${metrics?.pending.assignTimeMin || 12}m`,
      description: "Vendor & driver assignment",
      ctas: [
        { label: "Assign Vendor", color: "bg-blue-100", text: "text-blue-800" },
        { label: "SLA Monitor", color: "bg-orange-100", text: "text-orange-800" }
      ]
    },
    {
      key: "active",
      title: "Active Trip",
      subtitle: "Measure + Analyze",
      icon: Timer,
      color: "bg-orange-500",
      kpiLabel: "At Risk Trips",
      kpiValue: `${metrics?.active.atRisk || 3}`,
      description: "Trip monitoring & analysis",
      ctas: [
        { label: "Monitor Trip", color: "bg-orange-100", text: "text-orange-800" },
        { label: "SLA Alert", color: "bg-red-100", text: "text-red-800" }
      ]
    },
    {
      key: "completed",
      title: "Completed",
      subtitle: "Analyze + Improve",
      icon: Star,
      color: "bg-purple-500",
      kpiLabel: "CSAT Score",
      kpiValue: `${metrics?.completed.csat || 4.2}⭐`,
      description: "Feedback collection",
      ctas: [
        { label: "Collect Feedback", color: "bg-purple-100", text: "text-purple-800" },
        { label: "Quality Check", color: "bg-green-100", text: "text-green-800" }
      ]
    },
    {
      key: "billing",
      title: "Ready to Bill",
      subtitle: "Improve",
      icon: CreditCard,
      color: "bg-green-500",
      kpiLabel: "Invoice Accuracy",
      kpiValue: `${metrics?.billing.invoiceAccuracyPct || 99.2}%`,
      description: "Billing & invoicing",
      ctas: [
        { label: "Generate Invoice", color: "bg-green-100", text: "text-green-800" },
        { label: "Verify Amount", color: "bg-yellow-100", text: "text-yellow-800" }
      ]
    },
    {
      key: "closed",
      title: "Billed & Closed",
      subtitle: "Control",
      icon: CheckCircle,
      color: "bg-emerald-600",
      kpiLabel: "SLA Compliance",
      kpiValue: `${metrics?.closed.slaCompliancePct || 97.9}%`,
      description: "Archive & reporting",
      ctas: [
        { label: "Archive", color: "bg-gray-100", text: "text-gray-800" },
        { label: "Report", color: "bg-blue-100", text: "text-blue-800" }
      ]
    }
  ];

  // Quick query chips
  const chips = [
    { label: "🔍 SLA Risks", q: "Which bookings are at SLA risk today?" },
    { label: "⭐ Feedback Analysis", q: "Analyze customer satisfaction trends" },
    { label: "🧾 Billing Errors", q: "Show billing accuracy issues this week" },
    { label: "📊 Vendor Performance", q: "Which vendors perform best?" }
  ];

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/3 mb-6"></div>
          <div className="grid grid-cols-5 gap-4 mb-6">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-24 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div key={componentKey} className="p-6 space-y-6">
      {/* Top KPI Strip */}
      <Card className="p-4">
        <div className="grid grid-cols-5 gap-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-100 dark:bg-blue-900 grid place-items-center">
              <Clock className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <div className="text-xs text-gray-600 dark:text-gray-400">Assignment SLA</div>
              <div className="text-lg font-semibold">{metrics?.pending.assignTimeMin || 12}m</div>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-orange-100 dark:bg-orange-900 grid place-items-center">
              <AlertTriangle className="w-5 h-5 text-orange-600" />
            </div>
            <div>
              <div className="text-xs text-gray-600 dark:text-gray-400">At Risk Trips</div>
              <div className="text-lg font-semibold">{metrics?.active.atRisk || 3}</div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-purple-100 dark:bg-purple-900 grid place-items-center">
              <Star className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <div className="text-xs text-gray-600 dark:text-gray-400">CSAT</div>
              <div className="text-lg font-semibold">{metrics?.completed.csat || 4.2}⭐</div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-green-100 dark:bg-green-900 grid place-items-center">
              <CreditCard className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <div className="text-xs text-gray-600 dark:text-gray-400">Invoice Accuracy</div>
              <div className="text-lg font-semibold">{metrics?.billing.invoiceAccuracyPct || 99.2}%</div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-100 dark:bg-emerald-900 grid place-items-center">
              <TrendingUp className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <div className="text-xs text-gray-600 dark:text-gray-400">SLA Compliance</div>
              <div className="text-lg font-semibold">{metrics?.closed.slaCompliancePct || 97.9}%</div>
            </div>
          </div>
        </div>
      </Card>

      {/* Two-column layout */}
      <div className="grid lg:grid-cols-[1fr_380px] gap-6">
        {/* LEFT: DMAIC Timeline */}
        <div>
          <Card className="p-6">
            <div className="mb-6">
              <h2 className="text-xl font-semibold mb-2">Six Sigma DMAIC Workflow</h2>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Enterprise facility management process optimization timeline
              </p>
            </div>

            {/* Progress Timeline */}
            <div className="relative mb-8">
              <div className="absolute top-1/2 left-0 right-0 h-1 bg-gray-200 dark:bg-gray-700"></div>
              <div className="relative flex justify-between">
                {dmiacStages.map((stage, index) => (
                  <div key={stage.key} className="flex flex-col items-center">
                    <div className={`w-6 h-6 rounded-full ${stage.color} border-4 border-white dark:border-gray-900 relative z-10`}></div>
                    <div className="text-xs mt-2 text-center font-medium">{stage.subtitle}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* DMAIC Stage Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {dmiacStages.map((stage) => (
                <motion.button
                  key={stage.key}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setSelectedStage(stage.key)}
                  className={`p-4 rounded-xl text-left transition-all group border-2 ${
                    selectedStage === stage.key 
                      ? 'border-blue-300 bg-blue-50 dark:bg-blue-950' 
                      : 'border-gray-200 dark:border-gray-700 hover:border-gray-300'
                  } ${stage.color.replace('bg-', 'hover:bg-').replace('-500', '-50').replace('-600', '-50')}`}
                >
                  <div className="flex items-center gap-2 mb-3">
                    <stage.icon className="w-5 h-5 opacity-90" />
                    <div className="font-semibold text-sm">{stage.title}</div>
                    <ChevronRight className="w-4 h-4 ml-auto opacity-60 group-hover:translate-x-0.5 transition" />
                  </div>
                  
                  <div className="text-xs text-gray-600 dark:text-gray-400 mb-1">{stage.kpiLabel}</div>
                  <div className="text-2xl font-bold mb-3">{stage.kpiValue}</div>
                  
                  <div className="text-xs text-gray-600 dark:text-gray-400 mb-3">{stage.description}</div>
                  
                  <div className="flex gap-1.5 flex-wrap">
                    {stage.ctas.map((cta) => (
                      <Badge key={cta.label} variant="outline" className={`text-xs ${cta.color} ${cta.text} border-current`}>
                        {cta.label}
                      </Badge>
                    ))}
                  </div>
                </motion.button>
              ))}
            </div>
          </Card>
        </div>

        {/* RIGHT: AI Sidebar */}
        <div className="space-y-4">
          <Card className="p-4">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2 font-semibold">
                <Brain className="w-5 h-5 text-blue-600" />
                AI Six Sigma Assistant
              </div>
              <Button variant="ghost" size="sm" onClick={() => setShowAI(!showAI)}>
                {showAI ? "Hide" : "Show"}
              </Button>
            </div>

            {showAI && (
              <div className="space-y-4">
                {/* Query Input */}
                <div className="flex gap-2">
                  <Input 
                    placeholder="Ask in plain English…" 
                    value={query} 
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && query.trim() && askAI(query)}
                  />
                  <Button 
                    onClick={() => askAI(query)} 
                    disabled={!query.trim() || aiQueryMutation.isPending}
                    size="sm"
                  >
                    Ask
                  </Button>
                </div>

                {/* Quick Query Chips */}
                <div className="flex flex-wrap gap-2">
                  {chips.map((chip) => (
                    <button
                      key={chip.label}
                      onClick={() => askAI(chip.q)}
                      className="px-2.5 py-1.5 rounded-full text-xs bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>

                {/* Quick Reports */}
                <div className="grid grid-cols-1 gap-2">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="justify-start"
                    onClick={() => generateReportMutation.mutate()}
                    disabled={generateReportMutation.isPending}
                  >
                    <FileDown className="w-4 h-4 mr-2" />
                    {generateReportMutation.isPending ? "Generating..." : "DMAIC Report"}
                  </Button>
                  <Button variant="outline" size="sm" className="justify-start">
                    <BarChart3 className="w-4 h-4 mr-2" />
                    SLA Report
                  </Button>
                </div>

                {/* AI Tip */}
                <div className="text-xs text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-800 p-3 rounded-lg">
                  💡 <strong>Tip:</strong> Click any workflow stage to drill down. AI queries auto-adapt to the current context.
                </div>
              </div>
            )}
          </Card>

          {/* Selected Stage Details */}
          {selectedStage && (
            <Card className="p-4">
              <h3 className="font-semibold mb-2">Stage Details</h3>
              <div className="text-sm text-gray-600 dark:text-gray-400">
                {selectedStage === 'pending' && "Focus on optimizing vendor assignment times and reducing SLA breaches."}
                {selectedStage === 'active' && "Monitor trips in real-time and proactively manage at-risk bookings."}
                {selectedStage === 'completed' && "Collect customer feedback and analyze service quality metrics."}
                {selectedStage === 'billing' && "Ensure billing accuracy and streamline invoice generation."}
                {selectedStage === 'closed' && "Archive completed bookings and generate compliance reports."}
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
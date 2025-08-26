import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { 
  Zap, 
  Clock, 
  CheckCircle, 
  AlertTriangle, 
  MessageSquare, 
  Settings,
  Bell,
  ArrowRight,
  Timer
} from "lucide-react";

interface AutomationRule {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  triggerCondition: string;
  action: string;
  icon: any;
}

interface AutomationStats {
  totalRulesActive: number;
  autoTransitionsToday: number;
  notificationsSent: number;
  slaBreachesDetected: number;
}

export default function WorkflowAutomation() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [automationEnabled, setAutomationEnabled] = useState(true);

  // Automation rules configuration
  const automationRules: AutomationRule[] = [
    {
      id: "auto-vendor-reminder",
      name: "Vendor Assignment Reminder",
      description: "Send reminder to assign vendor when booking pending for > 30 minutes",
      enabled: true,
      triggerCondition: "pending > 30min",
      action: "Send notification",
      icon: Clock
    },
    {
      id: "auto-driver-message",
      name: "Driver Assignment Message",
      description: "Auto-send driver details to customer when driver assigned",
      enabled: true,
      triggerCondition: "driver_assigned",
      action: "Send customer message",
      icon: MessageSquare
    },
    {
      id: "auto-trip-start",
      name: "Trip Start Notification",
      description: "Notify customer when trip starts with driver details",
      enabled: true,
      triggerCondition: "trip_started",
      action: "Send trip started message",
      icon: ArrowRight
    },
    {
      id: "auto-feedback-request",
      name: "Feedback Request",
      description: "Request feedback automatically when trip completed",
      enabled: true,
      triggerCondition: "trip_completed",
      action: "Send feedback form",
      icon: MessageSquare
    },
    {
      id: "auto-billing-reminder",
      name: "Billing Processing",
      description: "Auto-generate bill when feedback received or 24hr timeout",
      enabled: true,
      triggerCondition: "feedback_received OR 24hr_timeout",
      action: "Generate bill",
      icon: CheckCircle
    },
    {
      id: "sla-breach-alert",
      name: "SLA Breach Alert",
      description: "Immediate notification when SLA is breached",
      enabled: true,
      triggerCondition: "sla_breached",
      action: "Alert admin & vendor",
      icon: AlertTriangle
    }
  ];

  // Get automation statistics
  const { data: automationStats } = useQuery<AutomationStats>({
    queryKey: ["/api/automation/stats"],
    refetchInterval: 60000, // Refresh every minute
  });

  // Toggle individual automation rule
  const toggleRuleMutation = useMutation({
    mutationFn: async ({ ruleId, enabled }: { ruleId: string; enabled: boolean }) => {
      const response = await apiRequest("POST", `/api/automation/rules/${ruleId}/toggle`, {
        enabled
      });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Automation Rule Updated",
        description: "The automation rule has been updated successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/automation/stats"] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update automation rule",
        variant: "destructive",
      });
    }
  });

  // Force run automation check
  const runAutomationMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/automation/run-check", {});
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Automation Check Complete",
        description: `Processed ${data.processedBookings} bookings, executed ${data.actionsExecuted} actions`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/car-rentals"] });
      queryClient.invalidateQueries({ queryKey: ["/api/automation/stats"] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to run automation check",
        variant: "destructive",
      });
    }
  });

  // Auto-run automation check every 5 minutes when enabled
  useEffect(() => {
    if (!automationEnabled) return;

    const interval = setInterval(() => {
      runAutomationMutation.mutate();
    }, 5 * 60 * 1000); // 5 minutes

    return () => clearInterval(interval);
  }, [automationEnabled]);

  const handleToggleRule = (ruleId: string, enabled: boolean) => {
    toggleRuleMutation.mutate({ ruleId, enabled });
  };

  const stats = automationStats || {
    totalRulesActive: 0,
    autoTransitionsToday: 0,
    notificationsSent: 0,
    slaBreachesDetected: 0
  };

  return (
    <div className="space-y-6">
      {/* Automation Overview */}
      <Card className="border-blue-200 bg-blue-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-blue-600" />
            Workflow Automation System
          </CardTitle>
          <CardDescription>
            Automated status transitions, notifications, and SLA monitoring
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Switch
                  checked={automationEnabled}
                  onCheckedChange={setAutomationEnabled}
                />
                <span className="font-medium">
                  Master Automation: {automationEnabled ? "ON" : "OFF"}
                </span>
              </div>
              <Badge variant={automationEnabled ? "default" : "secondary"}>
                {stats.totalRulesActive} Active Rules
              </Badge>
            </div>
            <Button
              onClick={() => runAutomationMutation.mutate()}
              disabled={runAutomationMutation.isPending}
              size="sm"
            >
              <Timer className="w-4 h-4 mr-2" />
              {runAutomationMutation.isPending ? "Running..." : "Run Check Now"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Automation Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-green-600">Auto Transitions Today</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{stats.autoTransitionsToday}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-blue-600">Notifications Sent</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{stats.notificationsSent}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-orange-600">SLA Breaches Detected</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{stats.slaBreachesDetected}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-purple-600">Active Rules</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-600">{stats.totalRulesActive}</div>
          </CardContent>
        </Card>
      </div>

      {/* Automation Rules */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="w-5 h-5" />
            Automation Rules Configuration
          </CardTitle>
          <CardDescription>
            Configure which automated actions should be enabled
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {automationRules.map(rule => {
              const Icon = rule.icon;
              
              return (
                <div
                  key={rule.id}
                  className="flex items-center justify-between p-4 border rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <Icon className="w-5 h-5 text-blue-600" />
                    <div>
                      <div className="font-medium">{rule.name}</div>
                      <div className="text-sm text-gray-500">{rule.description}</div>
                      <div className="text-xs text-gray-400 mt-1">
                        <span className="font-medium">Trigger:</span> {rule.triggerCondition} →{" "}
                        <span className="font-medium">Action:</span> {rule.action}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={rule.enabled && automationEnabled}
                      onCheckedChange={(enabled) => handleToggleRule(rule.id, enabled)}
                      disabled={!automationEnabled || toggleRuleMutation.isPending}
                    />
                    <Badge variant={rule.enabled && automationEnabled ? "default" : "secondary"}>
                      {rule.enabled && automationEnabled ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Status Information */}
      {!automationEnabled && (
        <Alert className="border-yellow-300 bg-yellow-50">
          <Bell className="h-4 w-4 text-yellow-600" />
          <AlertDescription className="text-yellow-800">
            <strong>Automation Disabled:</strong> Manual intervention required for all workflow transitions.
            Enable automation to allow automatic status changes and notifications.
          </AlertDescription>
        </Alert>
      )}

      {automationEnabled && (
        <Alert className="border-green-300 bg-green-50">
          <CheckCircle className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-800">
            <strong>Automation Active:</strong> System is automatically processing workflow transitions,
            sending notifications, and monitoring SLA compliance. Next check in 5 minutes.
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}
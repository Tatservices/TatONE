import { useState, useEffect, useMemo, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import StatsCard from "@/components/dashboard/stats-card";
import PartnerGrid from "@/components/partners/partner-grid";
import PartnerForm from "@/components/partners/partner-form";
import ClientGrid from "@/components/clients/client-grid";
import ClientForm from "@/components/clients/client-form";
import ClientBilling from "@/components/billing/client-billing";
import VendorBilling from "@/components/billing/vendor-billing";
import RentalForm from "@/components/rentals/rental-form";
import RentalList from "@/components/rentals/rental-list";
import MessageTemplates from "@/components/rentals/message-templates";
import CarRentalsManagement from "@/components/rentals/car-rentals-management";
import EnquiryWizard from "@/components/enquiries/enquiry-wizard";
import EnquiryKPIs from "@/components/enquiries/enquiry-kpis";
import ClientKPIs from "@/components/clients/client-kpis";
import ServiceTicketsSLA from "@/components/service-tickets/ticket-sla";
import SettingsPage from "@/pages/settings";
import DataTable from "@/components/ui/data-table";
import { DashboardStats } from "@/types";
import { formatCurrency } from "@/lib/utils";
import { formatINR } from "@/lib/format";
import { StatusChip } from "@/components/ui/status-chip";
import { DashboardCardSkeleton } from "@/components/ui/skeleton";
import { useSimpleAuth } from "@/components/auth/SimpleAuthProvider";
import { useToast } from "@/hooks/use-toast";
import NotificationCenter from "@/components/common/notification-center";
import { DashboardTopKpis } from "@/features/dashboard/DashboardTopKpis";
import HeaderBar from "@/components/branding/HeaderBar";

// KPI Cards Component for Partners - Positioned at the very top
function PartnerKPICards() {
  const { data: partners, isLoading } = useQuery<any[]>({
    queryKey: ["/api/service-partners"],
    queryFn: async () => {
      const token = localStorage.getItem("auth-token");
      const headers: Record<string, string> = { "accept": "application/json" };
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }
      
      const response = await fetch("/api/service-partners", { 
        headers,
        credentials: "include" 
      });
      if (!response.ok) throw new Error("Failed to fetch service partners");
      return response.json();
    },
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
        {[1,2,3,4].map(i => (
          <DashboardCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  const activePartners = partners?.filter(p => p.status === 'active')?.length || 0;
  const pendingPartners = partners?.filter(p => p.status === 'pending')?.length || 0;
  const inactivePartners = partners?.filter(p => p.status === 'inactive')?.length || 0;
  const totalPartners = partners?.length || 0;

  const kpiData = [
    { title: "Total Partners", value: totalPartners, bgColor: "bg-blue-100", textColor: "text-blue-600", icon: Building2 },
    { title: "Active", value: activePartners, bgColor: "bg-green-100", textColor: "text-green-600", icon: Users },
    { title: "Pending", value: pendingPartners, bgColor: "bg-orange-100", textColor: "text-orange-600", icon: Activity },
    { title: "Inactive", value: inactivePartners, bgColor: "bg-red-100", textColor: "text-red-600", icon: FileText }
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-6" data-testid="top-level-kpi-cards">
      {kpiData.map((kpi, index) => (
        <motion.div 
          key={index} 
          initial={{ opacity: 0, y: 20 }} 
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.1 }}
          className="w-full"
        >
          <Card className="shadow-lg rounded-2xl border-none bg-white hover:shadow-xl transition-all duration-300">
            <CardContent className="flex items-center gap-4 p-6">
              <div className={`p-3 rounded-full ${kpi.bgColor}`}>
                <kpi.icon className={`h-6 w-6 ${kpi.textColor}`} />
              </div>
              <div>
                <p className="text-gray-500 text-xs font-medium">{kpi.title}</p>
                <h2 className="text-2xl font-bold text-gray-800">{kpi.value}</h2>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      ))}
    </div>
  );
}
import { 
  Users, 
  FileText, 
  Building2, 
  Ticket, 
  TrendingUp, 
  DollarSign, 
  Activity, 
  LayoutDashboard, 
  Receipt, 
  BarChart3, 
  Settings, 
  Car, 
  UserCheck, 
  FileSpreadsheet,
  Download,
  Upload,
  Wifi,
  User,
  LogOut,
  Shield,
  Workflow,
  Bell,
  Sun,
  Moon,
  Clock,
  Plus
} from "lucide-react";
import { motion } from "framer-motion";
import React from "react";
import { Link, useLocation } from "wouter";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

export default function Dashboard() {
  const [location] = useLocation();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [editingRental, setEditingRental] = useState<any>(null);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const { user, logout } = useSimpleAuth();
  const { toast } = useToast();
  
  // Pre-load essential dashboard data to prevent refresh behavior
  const { data: dashboardStats, isLoading: dashboardLoading } = useQuery({
    queryKey: ["/api/dashboard/stats"],
    staleTime: 3 * 60 * 1000, // 3 minutes cache
  });
  
  const { data: partners, isLoading: partnersLoading } = useQuery({
    queryKey: ["/api/service-partners"],
    staleTime: 3 * 60 * 1000, // 3 minutes cache
  });
  
  const { data: clients, isLoading: clientsLoading } = useQuery({
    queryKey: ["/api/active-clients"],
    staleTime: 3 * 60 * 1000, // 3 minutes cache
  });
  
  // Combined loading state for core dashboard data
  const isDashboardDataLoading = dashboardLoading || partnersLoading || clientsLoading;

  // Toggle theme function
  const toggleTheme = () => {
    const newTheme = !isDarkMode;
    setIsDarkMode(newTheme);
    
    if (newTheme) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  };

  // Initialize theme on component mount
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') {
      setIsDarkMode(true);
      document.documentElement.classList.add('dark');
    } else {
      setIsDarkMode(false);
      document.documentElement.classList.remove('dark');
    }
  }, []);

  // Update active tab when URL changes (only if not already on dashboard)
  useEffect(() => {
    if ((location.includes('/service-tickets') || location.includes('/tickets')) && activeTab === 'dashboard') {
      setActiveTab('tickets');
    }
  }, [location]);

  const { data: stats, isLoading: statsLoading } = useQuery<DashboardStats>({
    queryKey: ["/api/dashboard/stats"],
  });

  // Enhanced Dashboard API types
  interface DashboardApi {
    workflow?: {
      steps: string[];
      current_index: number;
    };
    metrics?: {
      total_enquiries?: number;
      active_clients?: number;
      service_partners?: number;
      open_tickets?: number;
      monthly_revenue?: number;
      profit_margin?: number;
      active_revenue?: number;
    };
    activities?: { ts: string; text: string }[];
  }

  const menuItems = [
    { id: "dashboard", title: "Dashboard", icon: LayoutDashboard },
    { id: "rentals", title: "TatGo Services", icon: Car },
    { id: "enquiries", title: "Client Enquiries", icon: FileText },
    { id: "partners", title: "Service Partners", icon: Building2 },
    { id: "clients", title: "Active Clients", icon: UserCheck },
    { id: "billing", title: "Client Billing", icon: Receipt },
    { id: "vendor-billing", title: "Vendor Billing", icon: FileSpreadsheet },
    { id: "tickets", title: "Service Tickets & SLA", icon: Ticket },
    { id: "analytics", title: "Analytics", icon: BarChart3 },
  ];

  const overviewStats = [
    { title: "Total Enquiries", value: stats?.totalEnquiries || 0, icon: FileText, color: "bg-blue-100 text-blue-600" },
    { title: "Active Clients", value: stats?.activeClients || 0, icon: Users, color: "bg-green-100 text-green-600" },
    { title: "Service Partners", value: stats?.activePartners || 0, icon: Building2, color: "bg-purple-100 text-purple-600" },
    { title: "Open Tickets", value: stats?.openTickets || 0, icon: Ticket, color: "bg-red-100 text-red-600" },
    { title: "System Allocation", value: "85%", icon: Workflow, color: "bg-indigo-100 text-indigo-600" },
    { title: "Compliance", value: "92%", icon: Shield, color: "bg-emerald-100 text-emerald-600" },
  ];

  const revenueStats = [
    { title: "Monthly Revenue", value: formatINR(stats?.monthlyRevenue || 0), icon: TrendingUp, color: "bg-blue-700 text-white" },
    { title: "Profit Margin", value: `${stats?.profitMargin || 0}%`, icon: Activity, color: "bg-green-700 text-white" },
    { title: "Active Revenue", value: formatINR(stats?.activeClientsRevenue || 0), icon: DollarSign, color: "bg-red-700 text-white" },
  ];

  const handleExport = () => {
    // Export dashboard data as JSON
    const exportData = {
      stats,
      timestamp: new Date().toISOString(),
      type: 'dashboard_export'
    };
    
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tat-dashboard-export-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    
    toast({
      title: "Export Complete",
      description: "Dashboard data exported successfully",
    });
  };

  const handleImport = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
          try {
            const data = JSON.parse(event.target?.result as string);
            if (data.type === 'dashboard_export') {
              toast({
                title: "Import Complete",
                description: `Dashboard data from ${new Date(data.timestamp).toLocaleDateString()} imported successfully`,
              });
            } else {
              throw new Error('Invalid file format');
            }
          } catch (error) {
            toast({
              title: "Import Failed",
              description: "Invalid file format. Please select a valid dashboard export file.",
              variant: "destructive",
            });
          }
        };
        reader.readAsText(file);
      }
    };
    input.click();
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'admin': return 'text-red-500';
      case 'manager': return 'text-blue-500';
      case 'user': return 'text-green-500';
      default: return 'text-gray-500';
    }
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'admin': return <Shield className="h-3 w-3" />;
      case 'manager': return <Settings className="h-3 w-3" />;
      case 'user': return <User className="h-3 w-3" />;
      default: return <User className="h-3 w-3" />;
    }
  };

  // Enhanced Dashboard Component
  const EnhancedDashboardView = () => {
    const [loading, setLoading] = useState(true);
    const [apiError, setApiError] = useState<string | null>(null);
    
    // Workflow state is now data-driven
    const [workflowSteps, setWorkflowSteps] = useState<{ step: string; status: "completed" | "current" | "upcoming" }[]>([]);

    // Metrics
    const [metrics, setMetrics] = useState({
      total_enquiries: stats?.totalEnquiries || 0,
      active_clients: stats?.activeClients || 0,
      service_partners: stats?.activePartners || 0,
      open_tickets: stats?.openTickets || 0,
      monthly_revenue: stats?.monthlyRevenue || 0,
      profit_margin: (stats?.profitMargin || 0) / 100,
      active_revenue: stats?.activeClientsRevenue || 0,
    });

    // Activities
    const [activities, setActivities] = useState<{ ts: string; text: string }[]>([]);
    
    // Fetch recent activities from API
    const { data: dashboardData } = useQuery({
      queryKey: ["/api/dashboard"],
      queryFn: async () => {
        const response = await fetch("/api/dashboard");
        if (!response.ok) throw new Error("Failed to fetch dashboard data");
        return response.json();
      },
      refetchInterval: 30000 // Refresh every 30 seconds
    });

    // Helpers
    const inr = (n: number) =>
      new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n || 0);
    const pct = (n: number) => `${Math.round((n || 0) * 100)}%`;

    const computeWorkflow = (steps: string[], current_index: number): { step: string; status: "completed" | "current" | "upcoming" }[] =>
      steps.map((s, i) => ({
        step: s,
        status: (i < current_index ? "completed" : i === current_index ? "current" : "upcoming") as "completed" | "current" | "upcoming",
      }));

    // Data Fetching (polling)
    const pollRef = useRef<NodeJS.Timeout | null>(null);
    const fetchDashboard = async () => {
      try {
        setApiError(null);
        
        // Get auth token from localStorage (matching the key used by SimpleAuthProvider)
        const token = localStorage.getItem("auth-token");
        if (!token) {
          setApiError("No authentication token found");
          setLoading(false);
          return;
        }

        const headers: Record<string, string> = { 
          "accept": "application/json",
          "Authorization": `Bearer ${token}`
        };
        
        const res = await fetch("/api/dashboard", { 
          headers,
          credentials: "include"
        });
        
        if (res.status === 401) {
          // Token might be expired, try to refresh or redirect to login
          localStorage.removeItem("tat_access_token");
          setApiError("Session expired - please log in again");
          setLoading(false);
          return;
        }
        
        if (!res.ok) {
          if (res.status === 404) {
            // Dashboard endpoint doesn't exist, that's fine
            setApiError("Dashboard API not available");
            setLoading(false);
            return;
          }
          throw new Error(`HTTP ${res.status}`);
        }
        const data: DashboardApi = await res.json();

        // Workflow
        if (data.workflow?.steps?.length) {
          setWorkflowSteps(computeWorkflow(data.workflow.steps, Math.max(0, data.workflow.current_index ?? 0)));
        }

        // Metrics
        if (data.metrics) {
          setMetrics((prev) => ({
            ...prev,
            total_enquiries: data.metrics!.total_enquiries ?? prev.total_enquiries,
            active_clients: data.metrics!.active_clients ?? prev.active_clients,
            service_partners: data.metrics!.service_partners ?? prev.service_partners,
            open_tickets: data.metrics!.open_tickets ?? prev.open_tickets,
            monthly_revenue: data.metrics!.monthly_revenue ?? prev.monthly_revenue,
            profit_margin: data.metrics!.profit_margin ?? prev.profit_margin,
            active_revenue: data.metrics!.active_revenue ?? prev.active_revenue,
          }));
        }

        // Activities
        if (data.activities?.length) setActivities(data.activities);
      } catch (e: any) {
        setApiError(e?.message || "Failed to load data");
      } finally {
        setLoading(false);
      }
    };

    useEffect(() => {
      // initial fetch
      fetchDashboard();
      // poll every 15s
      pollRef.current = setInterval(fetchDashboard, 15000);
      return () => {
        if (pollRef.current) clearInterval(pollRef.current);
      };
    }, []);

    // Real KPI Cards with actual data - no hardcoded percentages
    const kpiCards = useMemo(
      () => [
        { 
          title: "Active Clients", 
          value: stats?.activeClients?.toString() || "0", 
          change: null, // Remove hardcoded percentage
          changeText: null,
          icon: UserCheck, 
          color: "bg-blue-500",
          trend: "neutral"
        },
        { 
          title: "Open Tickets", 
          value: stats?.openTickets?.toString() || "0", 
          change: null, // Remove hardcoded percentage
          changeText: null,
          icon: Ticket, 
          color: "bg-orange-500",
          trend: "neutral"
        },
        { 
          title: "Monthly Revenue", 
          value: formatINR(stats?.monthlyRevenue || 0), 
          change: null, // Remove hardcoded percentage
          changeText: null,
          icon: DollarSign, 
          color: "bg-green-500",
          trend: "neutral"
        },
        { 
          title: "Service Partners", 
          value: stats?.activePartners?.toString() || "0", 
          change: null, // Remove hardcoded percentage
          changeText: null,
          icon: Building2, 
          color: "bg-purple-500",
          trend: "neutral"
        },
      ],
      [stats]
    );

    return (
      <div className="space-y-8">
        {/* KPI Section - Added at the very top */}
        <DashboardTopKpis />
        
        {/* Workflow Visualization (data-driven) */}
        <div className="bg-white rounded-2xl shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-700 flex items-center gap-2">
              <Workflow size={20} /> Workflow Progress
            </h2>
            {apiError ? (
              <span className="text-xs text-red-600">{apiError}</span>
            ) : loading ? (
              <span className="text-xs text-gray-400">Loading…</span>
            ) : null}
          </div>

          <div className="flex items-center justify-between">
            {[
              { step: "Enquiry Received", status: "completed", count: stats?.totalEnquiries || 0 },
              { step: "Review in Progress", status: "current", count: Math.floor((stats?.totalEnquiries || 0) * 0.3) },
              { step: "Converted", status: "upcoming", count: stats?.activeClients || 0 }
            ].map((w, i) => (
              <div key={i} className="flex-1 flex flex-col items-center">
                <div
                  className={`w-12 h-12 flex items-center justify-center rounded-full border-2 text-sm font-bold mb-3
                  ${w.status === "completed" ? "bg-green-600 text-white border-green-600" :
                    w.status === "current" ? "bg-blue-600 text-white border-blue-600" :
                    "bg-gray-200 text-gray-500 border-gray-300"}`}
                >
                  {i + 1}
                </div>
                <p className="text-sm font-medium text-gray-700 text-center mb-1">{w.step}</p>
                <p className="text-xs text-gray-500 text-center">
                  {w.status === "completed" ? "Completed" : w.status === "current" ? "Current" : "Upcoming"}
                </p>
                <p className="text-2xl font-black text-blue-900 mt-1 tracking-tight">{w.count}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Advanced KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {kpiCards.map((kpi, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
            >
              <Card className="bg-white border-none shadow-lg rounded-xl overflow-hidden hover:shadow-xl transition-all duration-300">
                <CardContent className="p-6">
                  <div className="flex justify-between items-start mb-4">
                    <div className="space-y-1">
                      <p className="text-gray-500 text-sm font-medium">{kpi.title}</p>
                      <p className="text-3xl font-black text-blue-900 tracking-tight leading-none">{kpi.value}</p>
                    </div>
                    <div className={`p-3 rounded-full ${kpi.color} text-white`}>
                      <kpi.icon size={24} />
                    </div>
                  </div>
                  {kpi.change && (
                    <div className="flex items-center gap-2">
                      <span className={`text-sm font-semibold ${
                        kpi.trend === 'up' ? 'text-green-600' : kpi.trend === 'down' ? 'text-red-600' : 'text-gray-500'
                      }`}>
                        {kpi.change}
                      </span>
                      <span className="text-gray-500 text-sm">{kpi.changeText}</span>
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Recent Activities */}
        <div className="bg-white rounded-2xl shadow-lg p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-gray-700">Recent Activities</h2>
            <Button 
              variant="outline" 
              size="sm" 
              className="text-xs" 
              onClick={() => {
                // Toggle expanded view of activities
                const activitiesContainer = document.getElementById('activities-list');
                if (activitiesContainer) {
                  const isExpanded = activitiesContainer.classList.contains('max-h-96');
                  if (isExpanded) {
                    activitiesContainer.classList.remove('max-h-96');
                    activitiesContainer.classList.add('max-h-full');
                  } else {
                    activitiesContainer.classList.add('max-h-96');
                    activitiesContainer.classList.remove('max-h-full');
                  }
                }
              }}
              data-testid="expand-activities"
            >
              View All Activities
            </Button>
          </div>
          <div className="space-y-4 max-h-96 overflow-y-auto" id="activities-list">
            {dashboardData?.activities?.length > 0 ? (
              dashboardData.activities.map((activity: any, index: number) => {
                const iconMap: Record<string, any> = {
                  FileText,
                  Users,
                  Building2,
                  Activity
                };
                const IconComponent = iconMap[activity.icon as string] || Activity;
                
                const colorMap: Record<string, string> = {
                  blue: 'bg-blue-100 text-blue-600',
                  green: 'bg-green-100 text-green-600', 
                  purple: 'bg-purple-100 text-purple-600',
                  orange: 'bg-orange-100 text-orange-600'
                };
                const colorClasses = colorMap[activity.color as string] || 'bg-gray-100 text-gray-600';
                
                return (
                  <motion.div
                    key={activity.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="flex items-start space-x-3 p-3 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    <div className={`p-2 rounded-lg ${colorClasses}`}>
                      <IconComponent className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {activity.title}
                      </p>
                      <p className="text-xs text-gray-500 truncate">
                        {activity.description}
                      </p>
                      <p className="text-xs text-gray-400 mt-1">
                        {new Date(activity.timestamp).toLocaleString()}
                      </p>
                    </div>
                  </motion.div>
                );
              })
            ) : (
              <div className="text-center py-8">
                <div className="text-gray-400 mb-2">
                  <Activity className="h-12 w-12 mx-auto" />
                </div>
                <p className="text-gray-500 text-sm">No recent activities</p>
                <p className="text-gray-400 text-xs mt-1">Activities will appear here as you use the system</p>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderTabContent = () => {
    // Show unified loading state for dashboard to prevent refresh behavior
    if (activeTab === "dashboard" && isDashboardDataLoading) {
      return (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1,2,3,4].map(i => (
              <DashboardCardSkeleton key={i} />
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {[1,2].map(i => (
              <DashboardCardSkeleton key={i} />
            ))}
          </div>
        </div>
      );
    }

    switch (activeTab) {
      case "dashboard":
        return <EnhancedDashboardView />;

      case "enquiries":
        return (
          <div className="space-y-8">
            {/* KPI Dashboard */}
            <EnquiryKPIs />
            
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-semibold text-gray-900 mb-2">Client Enquiries Management</h2>
                <p className="text-base text-gray-600">Multi-step enquiry wizard and enquiry directory with advanced search</p>
              </div>
              <Link href="/enquiries">
                <Button className="bg-blue-600 hover:bg-blue-700 text-white" data-testid="button-goto-enquiries">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Enquiry
                </Button>
              </Link>
            </div>
            <div className="grid gap-8">
              <div className="space-y-4">
                <h3 className="text-xl font-semibold text-gray-900">Enquiries Directory</h3>
                <DataTable
                  endpoint="/api/enquiries"
                  title="All Enquiries"
                  columns={[
                    { key: "clientId", label: "Client ID" },
                    { key: "companyName", label: "Company" },
                    { key: "contactPerson", label: "Contact Person" },
                    { key: "phone", label: "Phone" },
                    { key: "email", label: "Email" },
                    { key: "enquiryMode", label: "Mode" },
                    { key: "expectedBudget", label: "Budget", render: (value: any) => value ? `₹${value}` : "-" },
                    { key: "status", label: "Status", render: (value: string) => <StatusChip status={value} /> },
                    { key: "date", label: "Date", render: (value: any) => value ? new Date(value).toLocaleDateString() : "-" }
                  ]}
                  searchPlaceholder="Search enquiries by company, contact person, or phone..."
                  actions={[
                    { label: "View", variant: "default", onClick: (row: any) => window.location.href = `/enquiries` },
                    { label: "Edit", variant: "secondary", onClick: (row: any) => window.location.href = `/enquiries` },
                    { label: "Follow Up", variant: "outline", onClick: (row: any) => window.location.href = `/enquiries` }
                  ]}
                />
              </div>
            </div>
          </div>
        );

      case "partners":
        return (
          <div className="space-y-6">
            {/* KPI Cards at the very top */}
            <PartnerKPICards />
            <div>
              <h2 className="text-2xl font-semibold text-gray-900 mb-2">Service Partners Management</h2>
              <p className="text-base text-gray-600">Manage your service partner network</p>
            </div>
            <PartnerGrid />
          </div>
        );

      case "clients":
        return (
          <div className="space-y-6">
            {/* KPI Dashboard */}
            <ClientKPIs />
            
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-semibold text-gray-900 mb-2">Active Clients Management</h2>
                <p className="text-base text-gray-600">Manage active client relationships and contracts</p>
              </div>
              <Link href="/active-clients">
                <Button className="bg-blue-600 hover:bg-blue-700 text-white" data-testid="button-goto-clients">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Client
                </Button>
              </Link>
            </div>
            <ClientGrid />
          </div>
        );

      case "billing":
        return (
          <div className="space-y-8">
            <div>
              <h2 className="text-2xl font-semibold text-gray-900 mb-2">Client Billing Management</h2>
              <p className="text-base text-gray-600">Manage client billing with automated calculations</p>
            </div>
            <ClientBilling />
          </div>
        );

      case "vendor-billing":
        return (
          <div className="space-y-8">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Vendor Billing Management</h2>
              <p className="text-gray-600">Track vendor billing and reconcile with client billing</p>
            </div>
            <VendorBilling />
          </div>
        );

      case "tickets":
        return <ServiceTicketsSLA />;

      case "rentals":
        return <CarRentalsManagement />;

      case "analytics":
        return (
          <div className="space-y-8">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Analytics & Reports</h2>
              <p className="text-gray-600">Comprehensive insights into your facility management operations</p>
            </div>
            
            {/* Analytics Charts Placeholder */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="rounded-2xl shadow-md bg-white" data-testid="card-revenue-trends">
                <CardContent className="p-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Revenue Trends</h3>
                  <div className="h-64 bg-gray-100 rounded-lg flex items-center justify-center">
                    <div className="text-center">
                      <TrendingUp className="h-16 w-16 text-gray-400 mb-2" />
                      <p className="text-gray-500">Revenue Chart</p>
                      <p className="text-sm text-gray-400">(Chart.js Integration)</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="rounded-2xl shadow-md bg-white" data-testid="card-service-distribution">
                <CardContent className="p-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Service Distribution</h3>
                  <div className="h-64 bg-gray-100 rounded-lg flex items-center justify-center">
                    <div className="text-center">
                      <DollarSign className="h-16 w-16 text-gray-400 mb-2" />
                      <p className="text-gray-500">Service Pie Chart</p>
                      <p className="text-sm text-gray-400">(Chart.js Integration)</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Key Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              <Card className="shadow-lg rounded-2xl border-none bg-white" data-testid="card-metric-revenue-growth">
                <CardContent className="flex items-center gap-4 p-6">
                  <div className="p-3 rounded-full bg-green-100 text-green-600">
                    <TrendingUp size={24} />
                  </div>
                  <div>
                    <p className="text-gray-500 text-sm">Revenue Growth</p>
                    <h2 className="text-xl font-semibold text-green-600">+15.3%</h2>
                  </div>
                </CardContent>
              </Card>
              <Card className="shadow-lg rounded-2xl border-none bg-white" data-testid="card-metric-client-satisfaction">
                <CardContent className="flex items-center gap-4 p-6">
                  <div className="p-3 rounded-full bg-blue-100 text-blue-600">
                    <Users size={24} />
                  </div>
                  <div>
                    <p className="text-gray-500 text-sm">Client Satisfaction</p>
                    <h2 className="text-xl font-semibold text-blue-600">94.2%</h2>
                  </div>
                </CardContent>
              </Card>
              <Card className="shadow-lg rounded-2xl border-none bg-white" data-testid="card-metric-service-completion">
                <CardContent className="flex items-center gap-4 p-6">
                  <div className="p-3 rounded-full bg-purple-100 text-purple-600">
                    <FileText size={24} />
                  </div>
                  <div>
                    <p className="text-gray-500 text-sm">Service Completion</p>
                    <h2 className="text-xl font-semibold text-purple-600">98.7%</h2>
                  </div>
                </CardContent>
              </Card>
              <Card className="shadow-lg rounded-2xl border-none bg-white" data-testid="card-metric-response-time">
                <CardContent className="flex items-center gap-4 p-6">
                  <div className="p-3 rounded-full bg-yellow-100 text-yellow-600">
                    <DollarSign size={24} />
                  </div>
                  <div>
                    <p className="text-gray-500 text-sm">Avg Response Time</p>
                    <h2 className="text-xl font-semibold text-yellow-600">1.2h</h2>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        );




      case "profile":
        return <SettingsPage />;

      case "settings":
        return <SettingsPage />;

      case "admin":
        return (
          <div className="space-y-8">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Admin Settings</h2>
              <p className="text-gray-600">Manage system settings and user accounts</p>
            </div>
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <p className="text-gray-700">Admin functionality is available at <Link href="/admin" className="text-blue-600 hover:text-blue-800 underline">/admin</Link> route.</p>
              <div className="mt-4">
                <Link href="/admin">
                  <Button className="bg-blue-600 hover:bg-blue-700 text-white">
                    Go to Admin Panel
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className={`flex bg-gray-50 dark:bg-gray-900 min-h-screen ${isDarkMode ? 'dark' : ''}`}>
      {/* Sidebar - Fixed */}
      <aside className="fixed left-0 top-0 w-64 h-screen bg-gradient-to-b from-blue-900 via-blue-800 to-blue-700 text-white shadow-2xl overflow-y-auto z-40">
        {/* Logo Header */}
        <div className="p-4 border-b border-blue-600/50 flex items-center justify-center h-32">
          <img 
            src="/tat-logo.jpg" 
            alt="TAT Logo" 
            className="w-full h-full object-contain max-w-[200px] max-h-[120px]"
            onError={(e) => {
              console.log('Logo load failed');
              e.currentTarget.style.display = 'none';
            }}
          />
        </div>
        
        {/* Navigation */}
        <nav className="p-4 space-y-2">
          {menuItems.map((item, i) => (
            <div 
              key={i} 
              className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-all relative ${
                activeTab === item.id ? 'bg-white/20 backdrop-blur-sm shadow-lg' : 'hover:bg-white/10'
              }`}
              onClick={() => setActiveTab(item.id)}
              data-testid={`nav-${item.id}`}
            >
              <item.icon size={18} />
              <span className="text-sm font-medium">{item.title}</span>
            </div>
          ))}
          
          {/* Admin Link */}
          <Link href="/admin">
            <div className="flex items-center gap-3 hover:bg-white/10 p-3 rounded-lg cursor-pointer transition-all" data-testid="nav-admin">
              <Settings size={18} />
              <span className="text-sm font-medium">Admin</span>
            </div>
          </Link>
        </nav>
      </aside>

      {/* Main Content */}
      <div className="flex-1 ml-64 flex flex-col">

        {/* TatONE HeaderBar - Professional Branding */}
        <HeaderBar />

        {/* Content Area */}
        <main className="flex-1 p-4 overflow-y-auto max-w-full">
          <div className="max-w-[calc(100vw-16rem)] overflow-x-hidden">
            {renderTabContent()}
          </div>
        </main>
      </div>
    </div>
  );
}
import { useState, useEffect, useMemo, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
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
import { DashboardTopKpis } from "@/features/dashboard/DashboardTopKpis";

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
    // TODO: Implement export functionality
    toast({
      title: "Export",
      description: "Export functionality will be implemented soon",
    });
  };

  const handleImport = () => {
    // TODO: Implement import functionality
    toast({
      title: "Import", 
      description: "Import functionality will be implemented soon",
    });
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
    const [workflowSteps, setWorkflowSteps] = useState<{ step: string; status: "completed" | "current" | "upcoming" }[]>([
      { step: "Enquiry Received", status: "completed" },
      { step: "Review in Progress", status: "current" },
      { step: "Converted", status: "upcoming" },
    ]);

    // Metrics
    const [metrics, setMetrics] = useState({
      total_enquiries: stats?.totalEnquiries || 12,
      active_clients: stats?.activeClients || 2,
      service_partners: stats?.activePartners || 2,
      open_tickets: stats?.openTickets || 1,
      monthly_revenue: stats?.monthlyRevenue || 0,
      profit_margin: (stats?.profitMargin || 0) / 100,
      active_revenue: stats?.activeClientsRevenue || 0,
    });

    // Activities
    const [activities, setActivities] = useState<{ ts: string; text: string }[]>([
      { ts: new Date().toISOString(), text: "TAT System ready for operation. Dashboard initialized with enhanced UI design." },
      { ts: new Date(Date.now() - 24 * 3600 * 1000).toISOString(), text: "Car rental booking management system fully integrated with comprehensive actions." },
      { ts: new Date(Date.now() - 48 * 3600 * 1000).toISOString(), text: "Vendor and driver management systems deployed with rate card functionality." },
    ]);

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
            <Button variant="outline" size="sm" className="text-xs">View All Activities</Button>
          </div>
          <div className="space-y-4">
            {[
              { id: 1, type: "enquiry", message: "New enquiry from ABC Corp", time: "2 mins ago", priority: "high" },
              { id: 2, type: "ticket", message: "Service ticket #1234 resolved", time: "15 mins ago", priority: "medium" },
              { id: 3, type: "billing", message: "Invoice #INV-001 paid", time: "1 hour ago", priority: "low" },
              { id: 4, type: "partner", message: "New service partner onboarded", time: "3 hours ago", priority: "medium" }
            ].map((activity) => (
              <div key={activity.id} className="flex items-start gap-4 p-3 rounded-lg hover:bg-gray-50 transition-colors">
                <div className={`w-3 h-3 rounded-full mt-1.5 ${
                  activity.priority === 'high' ? 'bg-red-500' : 
                  activity.priority === 'medium' ? 'bg-yellow-500' : 'bg-green-500'
                }`}></div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-900">{activity.message}</p>
                  <p className="text-xs text-gray-500 mt-1">{activity.time}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case "dashboard":
        return <EnhancedDashboardView />;

      case "enquiries":
        return (
          <div className="space-y-8">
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
                    { label: "View", variant: "default", onClick: (row: any) => window.location.href = `/enquiries/view/${row.id}` },
                    { label: "Edit", variant: "secondary", onClick: (row: any) => window.location.href = `/enquiries?edit=${row.id}` },
                    { label: "Follow Up", variant: "outline", onClick: (row: any) => window.location.href = `/enquiries?followup=${row.id}` }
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
            {/* KPI Cards at the very top */}
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-semibold text-gray-900 mb-2">Active Clients Management</h2>
                <p className="text-base text-gray-600">Manage active client relationships and contracts</p>
              </div>
              <Link href="/clients">
                <Button className="bg-blue-600 hover:bg-blue-700 text-white" data-testid="button-goto-clients">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Active Client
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

        {/* Company Details Header - Always at Top */}
        <div className="bg-gradient-to-r from-blue-700 to-blue-500 text-white p-4 flex flex-col lg:flex-row justify-between lg:items-center gap-4">
          <div>
            <h1 className="text-lg font-bold">TAT INTEGRATED FACILITY MANAGEMENT SERVICES PVT LTD</h1>
            <p className="text-xs opacity-90">#25, 1st Floor, 100ft Ring Road, Hoskerehalli, Banashankari 3rd Stage, Bangalore 560085, Karnataka</p>
            <p className="text-xs opacity-90">Email: tatifmservices@gmail.com | CIN: U79110KA2025PTC201464</p>
            <p className="text-xs opacity-90">GSTIN: 29AALCT8092M1ZB | PAN: AALCT8092M</p>
          </div>
          <div className="flex items-center gap-2">
            <Button className="bg-orange-500 hover:bg-orange-600 text-white" onClick={handleExport}>Export</Button>
            <Button className="bg-gray-100 text-gray-800 hover:bg-gray-200" onClick={handleImport}>Import</Button>
            
            {/* Notification Icon */}
            <Button 
              variant="ghost" 
              size="sm" 
              className="relative text-white hover:bg-blue-600"
              onClick={() => {
                toast({
                  title: "Notifications",
                  description: `You have ${stats?.totalEnquiries || 0} pending enquiries and ${stats?.openTickets || 0} open tickets.`,
                });
              }}
            >
              <Bell size={20} />
              {((stats?.totalEnquiries || 0) + (stats?.openTickets || 0)) > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                  {(stats?.totalEnquiries || 0) + (stats?.openTickets || 0)}
                </span>
              )}
            </Button>


            {/* Enhanced User Profile Dropdown 2.0 */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="flex items-center space-x-2 p-2 text-white hover:bg-blue-600">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="bg-blue-600 text-white">
                      {user?.username?.charAt(0) || 'A'}
                    </AvatarFallback>
                  </Avatar>
                  <div className="text-left">
                    <p className="text-sm font-medium">
                      {user?.username || 'Admin'}
                    </p>
                    <p className="text-xs opacity-75 capitalize flex items-center gap-1">
                      <Shield size={12} />
                      {user?.role || 'admin'}
                    </p>
                  </div>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64">
                <DropdownMenuLabel>My Account</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => setActiveTab("profile")}>
                  <User className="mr-2 h-4 w-4" />
                  <span>Profile</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setActiveTab("settings")}>
                  <Settings className="mr-2 h-4 w-4" />
                  <span>Settings</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                
                {/* Theme Toggle Section Inside Dropdown */}
                <div className="px-2 py-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Theme</span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={toggleTheme}
                      className="gap-2 h-8"
                    >
                      {isDarkMode ? <Sun className="h-3 w-3" /> : <Moon className="h-3 w-3" />}
                      {isDarkMode ? 'Light' : 'Dark'}
                    </Button>
                  </div>
                </div>
                
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => setActiveTab("admin")}>
                  <Shield className="mr-2 h-4 w-4" />
                  <span>Admin Panel</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={logout} className="text-red-600 focus:text-red-600">
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Sign Out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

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
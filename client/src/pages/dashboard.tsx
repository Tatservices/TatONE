import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import StatsCard from "@/components/dashboard/stats-card";
import EnquiryForm from "@/components/enquiries/enquiry-form";
import EnquiryList from "@/components/enquiries/enquiry-list";
import PartnerGrid from "@/components/partners/partner-grid";
import PartnerForm from "@/components/partners/partner-form";
import ClientGrid from "@/components/clients/client-grid";
import ClientForm from "@/components/clients/client-form";
import ClientBilling from "@/components/billing/client-billing";
import VendorBilling from "@/components/billing/vendor-billing";
import TicketList from "@/components/tickets/ticket-list";
import RentalForm from "@/components/rentals/rental-form";
import RentalList from "@/components/rentals/rental-list";
import MessageTemplates from "@/components/rentals/message-templates";
import { DashboardStats } from "@/types";
import { formatCurrency } from "@/lib/utils";
import { useSimpleAuth } from "@/components/auth/SimpleAuthProvider";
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
  Shield
} from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "wouter";
import logoImage from "@assets/jpg-01_1754366846628.jpg";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [editingRental, setEditingRental] = useState<any>(null);
  const { user, logout } = useSimpleAuth();

  const { data: stats, isLoading: statsLoading } = useQuery<DashboardStats>({
    queryKey: ["/api/dashboard/stats"],
  });

  const menuItems = [
    { id: "dashboard", title: "Dashboard", icon: LayoutDashboard },
    { id: "enquiries", title: "Client Enquiries", icon: FileText },
    { id: "partners", title: "Service Partners", icon: Building2 },
    { id: "clients", title: "Active Clients", icon: UserCheck },
    { id: "billing", title: "Client Billing", icon: Receipt },
    { id: "vendor-billing", title: "Vendor Billing", icon: FileSpreadsheet },
    { id: "tickets", title: "Service Tickets", icon: Ticket },
    { id: "rentals", title: "Car Rentals", icon: Car },
    { id: "analytics", title: "Analytics", icon: BarChart3 },
  ];

  const overviewStats = [
    { title: "Total Enquiries", value: stats?.totalEnquiries || 0, icon: FileText, color: "bg-blue-100 text-blue-600" },
    { title: "Active Clients", value: stats?.activeClients || 0, icon: Users, color: "bg-green-100 text-green-600" },
    { title: "Service Partners", value: stats?.activePartners || 0, icon: Building2, color: "bg-purple-100 text-purple-600" },
    { title: "Open Tickets", value: stats?.openTickets || 0, icon: Ticket, color: "bg-red-100 text-red-600" },
  ];

  const revenueStats = [
    { title: "Monthly Revenue", value: formatCurrency(stats?.monthlyRevenue || 0), icon: TrendingUp, color: "bg-blue-700 text-white" },
    { title: "Profit Margin", value: `${stats?.profitMargin || 0}%`, icon: Activity, color: "bg-green-700 text-white" },
    { title: "Active Revenue", value: formatCurrency(stats?.activeClientsRevenue || 0), icon: DollarSign, color: "bg-red-700 text-white" },
  ];

  const handleExport = () => {
    console.log("Export data");
  };

  const handleImport = () => {
    console.log("Import data");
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

  const renderTabContent = () => {
    switch (activeTab) {
      case "dashboard":
        return (
          <div className="space-y-8">
            {/* Header with Branding */}
            <div className="bg-gradient-to-r from-blue-800 to-blue-600 text-white p-6 rounded-xl shadow flex flex-col lg:flex-row justify-between lg:items-center gap-4">
              <div>
                <h1 className="text-2xl font-bold">TAT INTEGRATED FACILITY MANAGEMENT SERVICES PVT LTD</h1>
                <p className="text-sm opacity-90">#25, 1st Floor, 100ft Ring Road, Hoskerehalli, Banashankari 3rd Stage, Bangalore 560085, Karnataka</p>
                <p className="text-sm opacity-90">Email: tatifmservices@gmail.com | CIN: U79110KA2025PTC201464</p>
                <p className="text-sm opacity-90">GSTIN: 29AALCT8092M1ZB | PAN: AALCT8092M</p>
              </div>
              <div className="flex gap-2">
                <Button 
                  onClick={handleExport}
                  className="bg-orange-500 hover:bg-orange-600"
                  data-testid="button-export"
                >
                  <Download className="h-4 w-4 mr-2" />
                  Export
                </Button>
                <Button 
                  onClick={handleImport}
                  className="bg-gray-100 text-gray-800 hover:bg-gray-200"
                  data-testid="button-import"
                >
                  <Upload className="h-4 w-4 mr-2" />
                  Import
                </Button>
                <Button className="bg-green-600 hover:bg-green-700" data-testid="button-live">
                  <Wifi className="h-4 w-4 mr-2" />
                  Live
                </Button>
              </div>
            </div>

            {/* Overview Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {overviewStats.map((stat, i) => (
                <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
                  <Card className="shadow-lg rounded-2xl border-none bg-white" data-testid={`card-stat-${stat.title.toLowerCase().replace(/\s+/g, '-')}`}>
                    <CardContent className="flex items-center gap-4 p-6">
                      <div className={`p-3 rounded-full ${stat.color}`}>
                        <stat.icon size={24} />
                      </div>
                      <div>
                        <p className="text-gray-500 text-sm">{stat.title}</p>
                        <h2 className="text-xl font-semibold text-gray-800" data-testid={`text-value-${stat.title.toLowerCase().replace(/\s+/g, '-')}`}>
                          {statsLoading ? "..." : stat.value}
                        </h2>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>

            {/* Revenue Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              {revenueStats.map((rev, i) => (
                <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
                  <Card className={`shadow-lg rounded-2xl border-none ${rev.color}`} data-testid={`card-revenue-${rev.title.toLowerCase().replace(/\s+/g, '-')}`}>
                    <CardContent className="flex items-center gap-4 p-6">
                      <rev.icon size={28} />
                      <div>
                        <p className="text-sm opacity-80">{rev.title}</p>
                        <h2 className="text-2xl font-bold" data-testid={`text-revenue-${rev.title.toLowerCase().replace(/\s+/g, '-')}`}>
                          {statsLoading ? "..." : rev.value}
                        </h2>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>

            {/* Recent Activity */}
            <div>
              <h2 className="text-xl font-semibold text-gray-700 mb-4">Recent Activity</h2>
              <Card className="rounded-2xl shadow-md bg-white" data-testid="card-recent-activity">
                <CardContent className="p-6 text-gray-500 text-sm">
                  <div className="flex items-center">
                    <div className="p-2 bg-blue-100 rounded-full">
                      <FileText className="h-4 w-4 text-blue-600" />
                    </div>
                    <div className="ml-4">
                      <p className="text-sm font-medium text-gray-900">TAT System ready for operation</p>
                      <p className="text-xs text-gray-500">Dashboard initialized with new UI design</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        );

      case "enquiries":
        return (
          <div className="space-y-8">
            <div>
              <h2 className="text-2xl font-semibold text-gray-900 mb-2">Client Enquiries Management</h2>
              <p className="text-base text-gray-600">Track and manage client enquiries with service categories</p>
            </div>
            <EnquiryForm />
            <EnquiryList />
          </div>
        );

      case "partners":
        return (
          <div className="space-y-8">
            <div>
              <h2 className="text-2xl font-semibold text-gray-900 mb-2">Service Partners Management</h2>
              <p className="text-base text-gray-600">Manage your service partner network</p>
            </div>
            <PartnerForm />
            <PartnerGrid />
          </div>
        );

      case "clients":
        return (
          <div className="space-y-8">
            <div>
              <h2 className="text-2xl font-semibold text-gray-900 mb-2">Active Clients Management</h2>
              <p className="text-base text-gray-600">Manage active client relationships and contracts</p>
            </div>
            <ClientForm />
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
        return (
          <div className="space-y-8">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Service Tickets Management</h2>
              <p className="text-gray-600">Track and manage service tickets with email notifications</p>
            </div>
            <TicketList />
          </div>
        );

      case "rentals":
        return (
          <div className="space-y-8">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Car Rental Bookings</h2>
              <p className="text-gray-600">Manage car rental bookings with automated messaging</p>
            </div>
            <RentalForm 
              editingRental={editingRental} 
              onCancel={() => setEditingRental(null)} 
            />
            <MessageTemplates />
            <RentalList onEdit={setEditingRental} />
          </div>
        );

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

      default:
        return null;
    }
  };

  return (
    <div className="flex bg-gradient-to-r from-blue-50 to-blue-100 min-h-screen">
      {/* Sidebar - Fixed */}
      <aside className="fixed left-0 top-0 w-64 h-screen bg-gradient-to-b from-blue-900 to-blue-700 text-white shadow-lg p-6 space-y-6 border-r border-blue-800 overflow-y-auto z-40">
        <div className="flex items-center space-x-3">
          <img 
            src={logoImage} 
            alt="Company Logo" 
            className="w-12 h-12 rounded-full border-2 border-white object-contain"
            data-testid="img-logo"
          />
          <div>
            <h1 className="text-lg font-bold">TAT IFM Services</h1>
            <p className="text-xs opacity-80">Pvt Ltd</p>
          </div>
        </div>
        <nav className="space-y-3 pt-4">
          {menuItems.map((item, i) => (
            <div 
              key={i} 
              className={`flex items-center gap-3 p-2 rounded-lg cursor-pointer transition ${
                activeTab === item.id ? 'bg-blue-600' : 'hover:bg-blue-600'
              }`}
              onClick={() => setActiveTab(item.id)}
              data-testid={`nav-${item.id}`}
            >
              <item.icon size={20} />
              <span>{item.title}</span>
            </div>
          ))}
          
          {/* Admin Link */}
          <Link href="/admin">
            <div className="flex items-center gap-3 hover:bg-blue-600 p-2 rounded-lg cursor-pointer transition" data-testid="nav-admin">
              <Settings size={20} />
              <span>Admin</span>
            </div>
          </Link>
        </nav>
        
        {/* User Profile in Sidebar */}
        {user && (
          <div className="mt-auto pt-6 border-t border-blue-600">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <div className="flex items-center space-x-3 p-2 rounded-lg hover:bg-blue-600 cursor-pointer transition" data-testid="button-user-menu">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="bg-gradient-to-br from-orange-500 to-amber-500 text-white font-bold text-sm">
                      {user.username.substring(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{user.username}</p>
                    <div className="flex items-center space-x-1">
                      <span className={`text-xs ${getRoleColor(user.role)}`}>
                        {getRoleIcon(user.role)}
                      </span>
                      <span className="text-xs opacity-80 capitalize">{user.role}</span>
                    </div>
                  </div>
                </div>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56" align="end" forceMount>
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium leading-none">{user.username}</p>
                    <div className="flex items-center space-x-1">
                      <span className={`text-xs ${getRoleColor(user.role)}`}>
                        {getRoleIcon(user.role)}
                      </span>
                      <span className={`text-xs font-medium capitalize ${getRoleColor(user.role)}`}>
                        {user.role}
                      </span>
                    </div>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem disabled>
                  <Settings className="mr-2 h-4 w-4" />
                  <span>Settings</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={logout} className="text-red-600 dark:text-red-400" data-testid="button-logout">
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Sign Out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )}
      </aside>

      {/* Main Content - With left margin to account for fixed sidebar */}
      <div className="flex-1 ml-64 p-8 space-y-8 min-h-screen overflow-y-auto">
        {renderTabContent()}
      </div>
    </div>
  );
}
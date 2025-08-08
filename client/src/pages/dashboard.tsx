import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Header from "@/components/layout/header";
import Navigation from "@/components/layout/navigation";
import Footer from "@/components/layout/footer";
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
import CarVendorManagement from "@/components/car-rental/car-vendor-management";
import CarDriverManagement from "@/components/car-rental/car-driver-management";
import CarClientManagement from "@/components/car-rental/car-client-management";
import CarRateManagement from "@/components/car-rental/car-rate-management";
import CarInvoiceManagement from "@/components/car-rental/car-invoice-management";
import { DashboardStats } from "@/types";
import { formatCurrency } from "@/lib/utils";
import { TrendingUp, Users, Building2, FileText, DollarSign, CreditCard } from "lucide-react";

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [editingRental, setEditingRental] = useState<any>(null);

  const { data: stats, isLoading: statsLoading } = useQuery<DashboardStats>({
    queryKey: ["/api/dashboard/stats"],
  });

  const renderTabContent = () => {
    switch (activeTab) {
      case "dashboard":
        return (
          <div className="space-y-8">
            <div>
              <h2 className="text-2xl font-semibold text-gray-900 mb-2">Business Dashboard</h2>
              <p className="text-base text-gray-600">Real-time overview of your facility management operations</p>
            </div>

            {/* Stats Cards - Horizontal Layout */}
            <div className="flex flex-wrap gap-4 justify-center">
              <StatsCard
                title="Total Enquiries"
                value={stats?.totalEnquiries || 0}
                icon={<FileText className="h-8 w-8 text-blue-600" />}
                loading={statsLoading}
              />
              <StatsCard
                title="Active Clients"
                value={stats?.activeClients || 0}
                icon={<Users className="h-8 w-8 text-green-600" />}
                loading={statsLoading}
              />
              <StatsCard
                title="Service Partners"
                value={stats?.activePartners || 0}
                icon={<Building2 className="h-8 w-8 text-purple-600" />}
                loading={statsLoading}
              />
              <StatsCard
                title="Open Tickets"
                value={stats?.openTickets || 0}
                icon={<FileText className="h-8 w-8 text-red-600" />}
                loading={statsLoading}
              />
            </div>

            {/* Revenue Stats - Horizontal Layout */}
            <div className="flex flex-wrap gap-4 justify-center">
              <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-lg shadow-lg p-6 text-white">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-blue-100 text-sm font-medium">Monthly Revenue</p>
                    <p className="text-2xl font-bold mt-1">
                      {statsLoading ? "..." : formatCurrency(stats?.monthlyRevenue || 0)}
                    </p>
                  </div>
                  <TrendingUp className="h-10 w-10 opacity-80" />
                </div>
              </div>
              <div className="bg-gradient-to-r from-green-600 to-green-700 rounded-lg shadow-lg p-6 text-white">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-green-100 text-sm font-medium">Profit Margin</p>
                    <p className="text-2xl font-bold mt-1">
                      {statsLoading ? "..." : `${stats?.profitMargin || 0}%`}
                    </p>
                  </div>
                  <CreditCard className="h-10 w-10 opacity-80" />
                </div>
              </div>
              <div className="bg-gradient-to-r from-red-600 to-red-700 rounded-lg shadow-lg p-6 text-white">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-red-100 text-sm font-medium">Active Revenue</p>
                    <p className="text-2xl font-bold mt-1">
                      {statsLoading ? "..." : formatCurrency(stats?.activeClientsRevenue || 0)}
                    </p>
                  </div>
                  <DollarSign className="h-10 w-10 opacity-80" />
                </div>
              </div>
            </div>

            {/* Recent Activity */}
            <div className="tat-card">
              <div className="px-6 py-4 border-b border-gray-200">
                <h3 className="text-lg font-semibold text-gray-900">Recent Activity</h3>
              </div>
              <div className="p-6">
                <div className="space-y-4">
                  <div className="flex items-center">
                    <div className="p-2 bg-blue-100 rounded-full">
                      <FileText className="h-4 w-4 text-blue-600" />
                    </div>
                    <div className="ml-4">
                      <p className="text-sm font-medium text-gray-900">TAT System ready for operation</p>
                      <p className="text-xs text-gray-500">Dashboard initialized with brand styling</p>
                    </div>
                  </div>
                </div>
              </div>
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

      case "car-vendors":
        return <CarVendorManagement />;
        
      case "car-drivers":
        return <CarDriverManagement />;
        
      case "car-clients":
        return <CarClientManagement />;
        
      case "car-rates":
        return <CarRateManagement />;
        
      case "car-invoices":
        return <CarInvoiceManagement />;

      case "analytics":
        return (
          <div className="space-y-8">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Analytics & Reports</h2>
              <p className="text-gray-600">Comprehensive insights into your facility management operations</p>
            </div>
            
            {/* Analytics Charts Placeholder */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="tat-card p-6">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Revenue Trends</h3>
                <div className="h-64 bg-gray-100 rounded-lg flex items-center justify-center">
                  <div className="text-center">
                    <TrendingUp className="h-16 w-16 text-gray-400 mb-2" />
                    <p className="text-gray-500">Revenue Chart</p>
                    <p className="text-sm text-gray-400">(Chart.js Integration)</p>
                  </div>
                </div>
              </div>

              <div className="tat-card p-6">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Service Distribution</h3>
                <div className="h-64 bg-gray-100 rounded-lg flex items-center justify-center">
                  <div className="text-center">
                    <DollarSign className="h-16 w-16 text-gray-400 mb-2" />
                    <p className="text-gray-500">Service Pie Chart</p>
                    <p className="text-sm text-gray-400">(Chart.js Integration)</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Key Metrics - Horizontal Layout */}
            <div className="flex flex-wrap gap-4 justify-center">
              <StatsCard
                title="Revenue Growth"
                value="+15.3%"
                icon={<TrendingUp className="h-8 w-8 text-green-600" />}
                valueColor="text-green-600"
              />
              <StatsCard
                title="Client Satisfaction"
                value="94.2%"
                icon={<Users className="h-8 w-8 text-blue-600" />}
                valueColor="text-blue-600"
              />
              <StatsCard
                title="Service Completion"
                value="98.7%"
                icon={<FileText className="h-8 w-8 text-purple-600" />}
                valueColor="text-purple-600"
              />
              <StatsCard
                title="Avg Response Time"
                value="1.2h"
                icon={<DollarSign className="h-8 w-8 text-yellow-600" />}
                valueColor="text-yellow-600"
              />
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-tat-background flex flex-col">
      <Header />
      <Navigation activeTab={activeTab} onTabChange={setActiveTab} />
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {renderTabContent()}
      </main>
      <Footer />
    </div>
  );
}

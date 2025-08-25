import { cn } from "@/lib/utils";
import { 
  LayoutDashboard, 
  FileText, 
  Building2, 
  Users, 
  Receipt, 
  CreditCard, 
  Ticket, 
  Car, 
  BarChart3,
  Shield
} from "lucide-react";
import { Link } from "wouter";

interface NavigationProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

const tabs = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "enquiries", label: "Client Enquiries", icon: FileText, badge: "5" },
  { id: "partners", label: "Service Partners", icon: Building2 },
  { id: "clients", label: "Active Clients", icon: Users },
  { id: "billing", label: "Client Billing", icon: Receipt },
  { id: "vendor-billing", label: "Vendor Billing", icon: CreditCard },
  { id: "tickets", label: "Service Tickets", icon: Ticket, badge: "18" },
  { id: "rentals", label: "Car Rentals", icon: Car },
  { id: "analytics", label: "Analytics", icon: BarChart3 },
];

export default function Navigation({ activeTab, onTabChange }: NavigationProps) {
  return (
    <nav className="bg-gradient-to-b from-blue-900 via-blue-800 to-blue-700 border-b border-blue-800 shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex space-x-6 overflow-x-auto items-center py-1">
          {tabs.map((tab) => {
            const IconComponent = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                className={cn(
                  "flex items-center px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 whitespace-nowrap relative",
                  isActive 
                    ? "bg-white/20 text-white shadow-lg backdrop-blur-sm" 
                    : "text-blue-100 hover:text-white hover:bg-white/10"
                )}
              >
                <IconComponent className={cn(
                  "h-4 w-4 mr-2",
                  isActive ? "text-white" : "text-blue-200"
                )} />
                <span>{tab.label}</span>
                {tab.badge && (
                  <span className="ml-2 px-2 py-0.5 text-xs bg-red-500 text-white rounded-full font-semibold min-w-[20px] text-center">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
          
          {/* Admin Link */}
          <Link href="/admin">
            <button className="flex items-center px-4 py-3 rounded-lg text-sm font-medium text-blue-100 hover:text-white hover:bg-white/10 transition-all duration-200 whitespace-nowrap">
              <Shield className="h-4 w-4 mr-2 text-blue-200" />
              <span>Admin</span>
            </button>
          </Link>
        </div>
      </div>
    </nav>
  );
}

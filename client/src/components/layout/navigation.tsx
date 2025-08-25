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
  { id: "rentals", label: "TatGo Services", icon: Car },
  { id: "enquiries", label: "Client Enquiries", icon: FileText },
  { id: "partners", label: "Service Partners", icon: Building2 },
  { id: "clients", label: "Active Clients", icon: Users },
  { id: "billing", label: "Client Billing", icon: Receipt },
  { id: "vendor-billing", label: "Vendor Billing", icon: CreditCard },
  { id: "tickets", label: "Service Tickets", icon: Ticket },
  { id: "analytics", label: "Analytics", icon: BarChart3 },
];

export default function Navigation({ activeTab, onTabChange }: NavigationProps) {
  return (
    <nav className="bg-gradient-to-r from-blue-600 to-blue-700 border-b border-blue-800 shadow-lg">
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
                  "flex items-center px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 whitespace-nowrap",
                  isActive 
                    ? "bg-white text-blue-700 shadow-md transform scale-105" 
                    : "text-blue-100 hover:text-white hover:bg-blue-800/50 hover:scale-102"
                )}
              >
                <IconComponent className={cn(
                  "h-4 w-4 mr-2",
                  isActive ? "text-blue-600" : "text-blue-200"
                )} />
                <span>{tab.label}</span>
                {tab.id === 'rentals' && (
                  <span className="ml-2 px-2 py-0.5 text-xs bg-green-400 text-green-900 rounded-full font-semibold">
                    NEW
                  </span>
                )}
              </button>
            );
          })}
          
          {/* Admin Link */}
          <Link href="/admin">
            <button className="flex items-center px-4 py-3 rounded-lg text-sm font-medium text-blue-100 hover:text-white hover:bg-blue-800/50 transition-all duration-200 whitespace-nowrap">
              <Shield className="h-4 w-4 mr-2 text-blue-200" />
              <span>Admin</span>
            </button>
          </Link>
        </div>
      </div>
    </nav>
  );
}

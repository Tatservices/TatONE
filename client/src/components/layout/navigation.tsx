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
  Shield,
  Truck,
  UserCheck,
  UserPlus,
  DollarSign,
  FileCheck
} from "lucide-react";
import { Link } from "wouter";

interface NavigationProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

const tabs = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "enquiries", label: "Client Enquiries", icon: FileText },
  { id: "partners", label: "Service Partners", icon: Building2 },
  { id: "clients", label: "Active Clients", icon: Users },
  { id: "billing", label: "Client Billing", icon: Receipt },
  { id: "vendor-billing", label: "Vendor Billing", icon: CreditCard },
  { id: "tickets", label: "Service Tickets", icon: Ticket },
  { id: "rentals", label: "Car Bookings", icon: Car },
  { id: "car-vendors", label: "Car Vendors", icon: Truck },
  { id: "car-drivers", label: "Car Drivers", icon: UserCheck },
  { id: "car-clients", label: "Car Clients", icon: UserPlus },
  { id: "car-rates", label: "Car Rates", icon: DollarSign },
  { id: "car-invoices", label: "Car Invoices", icon: FileCheck },
  { id: "analytics", label: "Analytics", icon: BarChart3 },
];

export default function Navigation({ activeTab, onTabChange }: NavigationProps) {
  return (
    <nav className="bg-white border-b border-gray-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex space-x-6 overflow-x-auto items-center">
          {tabs.map((tab) => {
            const IconComponent = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                className={cn(
                  "tat-nav-tab whitespace-nowrap text-sm",
                  activeTab === tab.id ? "active" : ""
                )}
              >
                <IconComponent className="h-4 w-4 mr-2" />
                <span>{tab.label}</span>
              </button>
            );
          })}
          
          {/* Admin Link */}
          <Link href="/admin">
            <button className="tat-nav-tab whitespace-nowrap text-sm flex items-center px-3 py-2 rounded-md text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition-colors">
              <Shield className="h-4 w-4 mr-2" />
              <span>Admin</span>
            </button>
          </Link>
        </div>
      </div>
    </nav>
  );
}

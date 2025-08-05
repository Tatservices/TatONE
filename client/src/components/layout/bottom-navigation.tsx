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
  BarChart3 
} from "lucide-react";

interface BottomNavigationProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

const tabs = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, color: "bg-blue-500" },
  { id: "enquiries", label: "Enquiries", icon: FileText, color: "bg-purple-500" },
  { id: "partners", label: "Partners", icon: Building2, color: "bg-green-500" },
  { id: "clients", label: "Clients", icon: Users, color: "bg-indigo-500" },
  { id: "billing", label: "Client Billing", icon: Receipt, color: "bg-orange-500" },
  { id: "vendor-billing", label: "Vendor Billing", icon: CreditCard, color: "bg-red-500" },
  { id: "tickets", label: "Tickets", icon: Ticket, color: "bg-yellow-500" },
  { id: "rentals", label: "Car Rentals", icon: Car, color: "bg-teal-500" },
  { id: "analytics", label: "Analytics", icon: BarChart3, color: "bg-pink-500" },
];

export default function BottomNavigation({ activeTab, onTabChange }: BottomNavigationProps) {
  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white border-t-2 border-gray-200 shadow-2xl z-40">
      <div className="max-w-7xl mx-auto px-2 py-3">
        <div className="flex justify-between items-center space-x-1 overflow-x-auto">
          {tabs.map((tab) => {
            const IconComponent = tab.icon;
            const isActive = activeTab === tab.id;
            
            return (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                className={cn(
                  "flex flex-col items-center justify-center min-w-[80px] px-2 py-2 rounded-lg transition-all duration-200 transform hover:scale-105",
                  isActive 
                    ? `${tab.color} text-white shadow-lg scale-105` 
                    : "text-gray-600 hover:bg-gray-100"
                )}
              >
                <div className={cn(
                  "p-2 rounded-full mb-1 transition-all",
                  isActive 
                    ? "bg-white bg-opacity-20" 
                    : "bg-gray-100"
                )}>
                  <IconComponent className={cn(
                    "h-5 w-5",
                    isActive ? "text-white" : "text-gray-600"
                  )} />
                </div>
                <span className={cn(
                  "text-xs font-medium leading-tight text-center",
                  isActive ? "text-white" : "text-gray-600"
                )}>
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
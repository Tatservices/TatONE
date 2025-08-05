import { cn } from "@/lib/utils";

interface NavigationProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

const tabs = [
  { id: "dashboard", label: "Dashboard", icon: "dashboard" },
  { id: "enquiries", label: "Client Enquiries", icon: "contact_mail" },
  { id: "partners", label: "Service Partners", icon: "business" },
  { id: "clients", label: "Active Clients", icon: "people" },
  { id: "billing", label: "Client Billing", icon: "receipt" },
  { id: "vendor-billing", label: "Vendor Billing", icon: "payment" },
  { id: "tickets", label: "Service Tickets", icon: "assignment" },
  { id: "rentals", label: "Car Rentals", icon: "directions_car" },
  { id: "analytics", label: "Analytics", icon: "analytics" },
];

export default function Navigation({ activeTab, onTabChange }: NavigationProps) {
  return (
    <nav className="bg-white border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex space-x-8 overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={cn(
                "tat-nav-tab whitespace-nowrap",
                activeTab === tab.id ? "active" : ""
              )}
            >
              <span className="material-icons mr-2">{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </div>
      </div>
    </nav>
  );
}

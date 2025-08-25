import { useState } from "react";
import { useLocation } from "wouter";
import { Input } from "./input";
import { 
  LayoutDashboard, 
  Users, 
  Building2, 
  UserCheck, 
  Receipt, 
  FileText, 
  Ticket, 
  Car, 
  BarChart3, 
  Shield,
  User
} from "lucide-react";

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

const navigationItems = [
  { label: "Dashboard", path: "/", icon: LayoutDashboard },
  { label: "Client Enquiries", path: "/enquiries", icon: Users },
  { label: "Service Partners", path: "/partners", icon: Building2 },
  { label: "Active Clients", path: "/clients", icon: UserCheck },
  { label: "Client Billing", path: "/billing", icon: Receipt },
  { label: "Vendor Billing", path: "/vendor-billing", icon: FileText },
  { label: "Service Tickets", path: "/tickets", icon: Ticket },
  { label: "TatGo Services", path: "/tatgo", icon: Car },
  { label: "Analytics", path: "/analytics", icon: BarChart3 },
  { label: "Admin", path: "/admin", icon: Shield },
  { label: "Profile", path: "/profile", icon: User },
];

export function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const [, navigate] = useLocation();

  const filteredItems = navigationItems.filter(item =>
    item.label.toLowerCase().includes(query.toLowerCase())
  );

  if (!open) return null;

  const handleSelect = (path: string) => {
    navigate(path);
    onClose();
    setQuery("");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && filteredItems.length > 0) {
      handleSelect(filteredItems[0].path);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/30 backdrop-blur-sm" onClick={onClose}>
      <div className="mx-auto mt-24 w-full max-w-lg px-4" onClick={(e) => e.stopPropagation()}>
        <div className="rounded-2xl overflow-hidden shadow-2xl bg-white dark:bg-neutral-800 border border-gray-200 dark:border-gray-700">
          <div className="p-3 border-b border-gray-200 dark:border-gray-700">
            <Input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Search... (e.g., dashboard, tickets, clients)"
              className="border-0 focus-visible:ring-0 focus-visible:ring-offset-0"
            />
          </div>
          <div className="max-h-80 overflow-auto">
            {filteredItems.length === 0 && (
              <div className="p-4 text-sm text-gray-500 dark:text-gray-400 text-center">
                No matches found
              </div>
            )}
            {filteredItems.map((item, idx) => (
              <button
                key={idx}
                className="w-full text-left px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700 text-sm flex items-center gap-3 transition-colors"
                onClick={() => handleSelect(item.path)}
              >
                <item.icon size={16} className="text-gray-500 dark:text-gray-400" />
                <span className="text-gray-900 dark:text-gray-100">{item.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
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
  Brain,
  Truck
} from "lucide-react";
import { Link, useLocation } from "wouter";
import { useIsAdmin } from "@/lib/admin-utils";

interface NavigationProps {
  // Remove props that are no longer needed
}

const navigationItems = [
  { path: "/", label: "Dashboard", icon: LayoutDashboard },
  { path: "/enquiries", label: "Client Enquiries", icon: FileText },
  { path: "/partners", label: "Service Partners", icon: Building2 },
  { path: "/fresh-partners", label: "Fresh Partners", icon: Shield },
  { path: "/vendor-management", label: "Transport Vendors", icon: Truck },
  { path: "/clients", label: "Active Clients", icon: Users },
  { path: "/service-tickets", label: "Service Tickets", icon: Ticket },
  { path: "/car-rentals", label: "TatGO Services", icon: Car },
  { path: "/billing", label: "Client Billing", icon: Receipt },
  { path: "/vendor-billing", label: "Vendor Billing", icon: CreditCard },
  { path: "/analytics", label: "Analytics", icon: BarChart3 },
  { path: "/six-sigma", label: "Six Sigma", icon: Brain },
  { path: "/six-sigma-compact", label: "Six Sigma Compact", icon: Brain },
];

// Custom NavLink component with active state detection
interface NavLinkProps {
  to: string;
  children: React.ReactNode;
  className?: string;
  activeClassName?: string;
}

function NavLink({ to, children, className = "", activeClassName = "", ...props }: NavLinkProps & React.ComponentProps<'div'>) {
  const [location] = useLocation();
  const isActive = location === to || (to !== "/" && location.startsWith(to));
  
  return (
    <Link href={to}>
      <div {...props} className={cn(className, isActive && activeClassName)}>
        {children}
      </div>
    </Link>
  );
}

export default function Navigation(props: NavigationProps) {
  const [location] = useLocation();
  const isAdmin = useIsAdmin();
  
  return (
    <nav className="bg-gradient-to-b from-blue-900 via-blue-800 to-blue-700 border-b border-blue-800 shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex space-x-6 overflow-x-auto items-center py-1">
          {navigationItems.map((item) => {
            const IconComponent = item.icon;
            const isActive = location === item.path || (item.path !== "/" && location.startsWith(item.path));
            
            return (
              <NavLink
                key={item.path}
                to={item.path}
                data-testid={`nav-${item.label.toLowerCase().replace(/\s+/g,'-')}`}
                className={cn(
                  "flex items-center px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 whitespace-nowrap relative cursor-pointer",
                  "text-blue-100 hover:text-white hover:bg-white/10"
                )}
                activeClassName="bg-white/20 text-white shadow-lg backdrop-blur-sm"
              >
                <IconComponent className={cn(
                  "h-4 w-4 mr-2",
                  isActive ? "text-white" : "text-blue-200"
                )} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
          
          {/* Admin Link - Only show for admin users */}
          {isAdmin && (
            <NavLink
              to="/admin"
              data-testid="nav-admin"
              className="flex items-center px-4 py-3 rounded-lg text-sm font-medium text-blue-100 hover:text-white hover:bg-white/10 transition-all duration-200 whitespace-nowrap cursor-pointer"
              activeClassName="bg-white/20 text-white shadow-lg backdrop-blur-sm"
            >
              <Shield className={cn(
                "h-4 w-4 mr-2",
                location === "/admin" ? "text-white" : "text-blue-200"
              )} />
              <span>Admin</span>
            </NavLink>
          )}
        </div>
      </div>
    </nav>
  );
}

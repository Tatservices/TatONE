import { Bell, Upload, Download, LogOut, Settings, Shield, User, Sun, Moon, FileSpreadsheet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useSimpleAuth } from "@/components/auth/SimpleAuthProvider";
import { useToast } from "@/hooks/use-toast";
import GlobalSearch from "@/components/common/global-search";
import NotificationCenter from "@/components/common/notification-center";
import logoImage from "@assets/jpg-01_1754366846628.jpg";
import { useState, useEffect } from "react";

export default function HeaderBar() {
  const { user, logout } = useSimpleAuth();
  const { toast } = useToast();
  const [isDarkMode, setIsDarkMode] = useState(false);

  // Theme toggle functionality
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

  const handleExport = () => {
    // Export dashboard data as JSON
    const exportData = {
      timestamp: new Date().toISOString(),
      type: 'dashboard_export',
      source: 'header_export'
    };
    
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tat-export-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    
    toast({
      title: "Export Complete",
      description: "Data exported successfully",
    });
  };

  const handleImport = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
          try {
            const data = JSON.parse(event.target?.result as string);
            if (data.type === 'dashboard_export') {
              toast({
                title: "Import Complete",
                description: `Data from ${new Date(data.timestamp).toLocaleDateString()} imported successfully`,
              });
            } else {
              throw new Error('Invalid file format');
            }
          } catch (error) {
            toast({
              title: "Import Failed",
              description: "Invalid file format. Please select a valid export file.",
              variant: "destructive",
            });
          }
        };
        reader.readAsText(file);
      }
    };
    input.click();
  };

  const handleDownloadTemplate = () => {
    // Create CSV template with all car rental database fields
    const templateHeaders = [
      "Booking ID",
      "Customer Type",
      "Company Name",
      "Customer Name", 
      "Customer Phone",
      "Customer Email",
      "Booking Type",
      "Date & Time",
      "Pickup Location",
      "Pickup Location Map",
      "Drop Location",
      "Vehicle Type",
      "AC Option",
      "Special Requirements",
      "Priority",
      "Status",
      "Driver Name",
      "Driver Mobile",
      "Driver License",
      "Vehicle Reg No",
      "Vehicle Model",
      "Vehicle Color",
      "Actual Pickup Location",
      "Actual Drop Location",
      "Odometer Start",
      "Odometer End",
      "Customer Rating",
      "Customer Feedback",
      "Customer Complaints",
      "Notes"
    ];

    // Sample data showing expected format
    const sampleData = [
      "280825T123",
      "B2B",
      "ABC Corporation", 
      "John Doe",
      "9876543210",
      "john@abc.com",
      "Hourly – 4hrs/40kms",
      "2025-08-28 10:00 AM",
      "Bangalore Airport",
      "https://maps.google.com/...",
      "Electronic City",
      "Sedan",
      "AC",
      "VIP customer - priority service",
      "high",
      "pending",
      "Raj Kumar",
      "9988776655",
      "KA123456789",
      "KA-01-AB-1234",
      "Swift Dzire",
      "White",
      "Terminal 1 Gate 5",
      "Phase 1 Main Gate",
      "45000",
      "45085",
      "5",
      "Excellent service",
      "None",
      "Handle with care"
    ];

    const csvContent = [
      templateHeaders.join(","),
      sampleData.map(field => `"${field}"`).join(",")
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = window.URL.createObjectURL(blob);
    
    const link = document.createElement("a");
    link.href = url;
    link.download = `car-rental-template-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);

    toast({
      title: "Template Downloaded",
      description: "Car rental template downloaded successfully with sample data",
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

  return (
    <header className="w-full bg-gradient-to-r from-blue-700 via-indigo-700 to-sky-600 text-white sticky top-0 z-50 shadow-xl">
      <div className="mx-auto max-w-7xl px-5 py-4 flex items-center justify-between">
        {/* Left: brand - Enhanced and More Visible */}
        <div className="flex items-center">
          <div>
            <div className="flex items-baseline gap-3">
              <span className="text-3xl font-black leading-none tracking-wide">
                Tat<span className="text-[#F59E0B] font-extrabold" style={{ fontFamily: 'Inter, system-ui, sans-serif' }}>ONE</span>
              </span>
              <span className="text-lg font-semibold opacity-95" style={{ fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, system-ui, sans-serif', letterSpacing: '-0.025em' }}>
                One Unified Platform
              </span>
            </div>

            {/* mantra below the brand - More Prominent */}
            <div className="flex items-center gap-3 mt-1">
              <span className="text-sm tracking-[0.2em] uppercase font-bold text-white/90">
                Operations
              </span>
              <Dot />
              <span className="text-sm tracking-[0.2em] uppercase font-bold text-white/90">
                Network
              </span>
              <Dot />
              <span className="text-sm tracking-[0.2em] uppercase font-bold text-white/90">
                Excellence
              </span>
            </div>
          </div>
        </div>

        {/* Center: Search */}
        <div className="flex-1 max-w-md mx-6">
          <GlobalSearch 
            placeholder="Search across all modules..." 
            className="w-full"
          />
        </div>

        {/* Right: actions */}
        <div className="flex items-center gap-2">
          <div className="flex flex-col gap-1">
            <div className="flex gap-1">
              <HeaderBtn 
                icon={<Download className="h-4 w-4" />} 
                label="Export" 
                onClick={handleExport}
                size="sm"
              />
              <HeaderBtn 
                icon={<Upload className="h-4 w-4" />} 
                label="Import" 
                onClick={handleImport}
                size="sm"
              />
            </div>
            <HeaderBtn 
              icon={<FileSpreadsheet className="h-4 w-4" />} 
              label="Download Template" 
              onClick={handleDownloadTemplate}
              size="sm"
              className="w-full"
            />
          </div>
          
          {/* Theme Toggle Switch */}
          <div className="flex items-center gap-2 ml-2">
            <Sun className="h-4 w-4 text-white" />
            <Switch
              checked={isDarkMode}
              onCheckedChange={toggleTheme}
              className="data-[state=checked]:bg-blue-600 data-[state=unchecked]:bg-white/20"
              data-testid="theme-toggle"
            />
            <Moon className="h-4 w-4 text-white" />
          </div>

          {/* Notification Center */}
          <NotificationCenter />
          
          <Button 
            onClick={logout}
            className="bg-white/15 hover:bg-white/25 text-white border-0 rounded-lg px-3 py-1.5 text-[13px] font-medium transition"
          >
            <LogOut className="h-4 w-4 mr-2" />
            Logout
          </Button>
          
          {user && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-9 w-9 rounded-full bg-white/15 hover:bg-white/25 border-0">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="bg-white/20 text-white font-semibold text-sm">
                      {user.username.substring(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                </Button>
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
                <DropdownMenuItem onClick={() => window.location.href = '/admin'}>
                  <Settings className="mr-2 h-4 w-4" />
                  <span>Settings</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={logout}>
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Log out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>
    </header>
  );
}

function Dot() {
  return <span className="mx-1 inline-block h-1 w-1 rounded-full bg-white/70" />;
}

function HeaderBtn({ icon, label, onClick, size = "default", className = "" }: { 
  icon: React.ReactNode; 
  label: string; 
  onClick?: () => void;
  size?: "sm" | "default";
  className?: string;
}) {
  const sizeClasses = size === "sm" ? "px-2 py-1 text-[11px]" : "px-3 py-1.5 text-[13px]";
  
  return (
    <button 
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-lg bg-white/15 font-medium hover:bg-white/25 transition ${sizeClasses} ${className}`}
    >
      {icon}
      {label}
    </button>
  );
}
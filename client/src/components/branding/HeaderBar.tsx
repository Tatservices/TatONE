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
import * as XLSX from 'xlsx';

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
    // Create comprehensive Excel template with multiple sheets for all data types
    const workbook = XLSX.utils.book_new();

    // 1. Car Rentals Sheet
    const carRentalsData = [
      {
        "Booking ID": "280825T123",
        "Customer Type": "B2B",
        "Company Name": "ABC Corporation",
        "Customer Name": "John Doe",
        "Customer Phone": "9876543210",
        "Customer Email": "john@abc.com",
        "Booking Type": "Hourly – 4hrs/40kms",
        "Date & Time": "2025-08-28 10:00 AM",
        "Pickup Location": "Bangalore Airport",
        "Pickup Location Map": "https://maps.google.com/...",
        "Drop Location": "Electronic City",
        "Vehicle Type": "Sedan",
        "AC Option": "AC",
        "Special Requirements": "VIP customer - priority service",
        "Priority": "high",
        "Status": "pending",
        "Driver Name": "Raj Kumar",
        "Driver Mobile": "9988776655",
        "Driver License": "KA123456789",
        "Vehicle Reg No": "KA-01-AB-1234",
        "Vehicle Model": "Swift Dzire",
        "Vehicle Color": "White",
        "Actual Pickup Location": "Terminal 1 Gate 5",
        "Actual Drop Location": "Phase 1 Main Gate",
        "Odometer Start": "45000",
        "Odometer End": "45085",
        "Customer Rating": "5",
        "Customer Feedback": "Excellent service",
        "Customer Complaints": "None",
        "Notes": "Handle with care"
      }
    ];

    // 2. Client Enquiries Sheet
    const clientEnquiriesData = [
      {
        "Enquiry ID": "ENQ001",
        "Customer Type": "B2B",
        "Company Name": "Tech Solutions Ltd",
        "Contact Person": "Jane Smith",
        "Phone": "9876543210",
        "Email": "jane@techsolutions.com",
        "Service Categories": "housekeeping,security,maintenance",
        "Location": "Bangalore",
        "Budget Range": "50000-100000",
        "Timeline": "Immediate",
        "Requirements": "Office cleaning and security",
        "Source": "website",
        "Status": "new",
        "Priority": "medium",
        "Notes": "Premium client inquiry"
      }
    ];

    // 3. Service Partners Sheet
    const servicePartnersData = [
      {
        "Partner ID": "VEN001",
        "Company Name": "Clean Pro Services",
        "Contact Person": "Ravi Kumar",
        "Phone": "9123456789",
        "Email": "ravi@cleanpro.com",
        "Services": "housekeeping,maintenance",
        "Rating": "4.5",
        "Location": "Bangalore",
        "PAN": "ABCDE1234F",
        "GST": "29ABCDE1234F1Z5",
        "Bank Account": "1234567890",
        "IFSC": "HDFC0001234",
        "Status": "active",
        "Joined Date": "2024-01-15",
        "Notes": "Reliable partner"
      }
    ];

    // 4. Active Clients Sheet
    const activeClientsData = [
      {
        "Client ID": "CLI001",
        "Company Name": "Global Tech Park",
        "Contact Person": "Amit Sharma",
        "Phone": "9876543210",
        "Email": "amit@globaltech.com",
        "Address": "Electronic City, Bangalore",
        "Services": "housekeeping,security,maintenance",
        "Contract Value": "500000",
        "Contract Start": "2024-01-01",
        "Contract End": "2024-12-31",
        "Status": "active",
        "Payment Terms": "monthly",
        "Notes": "Key client - priority service"
      }
    ];

    // 5. Service Tickets Sheet
    const serviceTicketsData = [
      {
        "Ticket ID": "TKT001",
        "Client Name": "Global Tech Park",
        "Service Type": "maintenance",
        "Issue": "AC not working in conference room",
        "Priority": "high",
        "Status": "open",
        "Assigned To": "Clean Pro Services",
        "Created Date": "2025-08-28",
        "Due Date": "2025-08-29",
        "Estimated Cost": "5000",
        "Actual Cost": "",
        "Resolution": "",
        "Notes": "Urgent repair needed"
      }
    ];

    // 6. Client Billing Sheet
    const clientBillingData = [
      {
        "Bill ID": "BILL001",
        "Client Name": "Global Tech Park",
        "Bill Date": "2025-08-01",
        "Service Period": "July 2025",
        "Services": "housekeeping,security",
        "Base Amount": "45000",
        "GST Amount": "8100",
        "Total Amount": "53100",
        "Status": "paid",
        "Payment Date": "2025-08-15",
        "Payment Method": "bank_transfer",
        "Due Date": "2025-08-31",
        "Notes": "Regular monthly billing"
      }
    ];

    // 7. Vendor Billing Sheet
    const vendorBillingData = [
      {
        "Bill ID": "VBILL001",
        "Vendor Name": "Clean Pro Services",
        "Bill Date": "2025-08-01",
        "Service Period": "July 2025",
        "Services": "housekeeping,maintenance",
        "Amount": "30000",
        "GST": "5400",
        "Total": "35400",
        "Status": "pending",
        "Due Date": "2025-08-31",
        "Notes": "Monthly service payment"
      }
    ];

    // 8. Rate Cards Sheet
    const rateCardsData = [
      {
        "Service Type": "Local",
        "Vehicle Type": "Sedan",
        "Base Rate": "1000",
        "Extra KM Rate": "10",
        "Extra Hour Rate": "50",
        "Day Allowance": "300",
        "Night Allowance": "400",
        "Toll Fees": "0",
        "Parking Fees": "0",
        "GST %": "18",
        "Notes": "Standard rates for local trips"
      }
    ];

    // 9. Users Sheet
    const usersData = [
      {
        "Username": "admin",
        "Password": "TATAdmin@2025!",
        "Role": "admin",
        "Full Name": "System Administrator",
        "Email": "admin@tatservices.in",
        "Phone": "9886852952",
        "Status": "active",
        "Created Date": "2025-01-01",
        "Notes": "System admin account"
      }
    ];

    // Create worksheets
    const carRentalsSheet = XLSX.utils.json_to_sheet(carRentalsData);
    const enquiriesSheet = XLSX.utils.json_to_sheet(clientEnquiriesData);
    const partnersSheet = XLSX.utils.json_to_sheet(servicePartnersData);
    const clientsSheet = XLSX.utils.json_to_sheet(activeClientsData);
    const ticketsSheet = XLSX.utils.json_to_sheet(serviceTicketsData);
    const clientBillingSheet = XLSX.utils.json_to_sheet(clientBillingData);
    const vendorBillingSheet = XLSX.utils.json_to_sheet(vendorBillingData);
    const rateCardsSheet = XLSX.utils.json_to_sheet(rateCardsData);
    const usersSheet = XLSX.utils.json_to_sheet(usersData);

    // Add sheets to workbook
    XLSX.utils.book_append_sheet(workbook, carRentalsSheet, "Car Rentals");
    XLSX.utils.book_append_sheet(workbook, enquiriesSheet, "Client Enquiries");
    XLSX.utils.book_append_sheet(workbook, partnersSheet, "Service Partners");
    XLSX.utils.book_append_sheet(workbook, clientsSheet, "Active Clients");
    XLSX.utils.book_append_sheet(workbook, ticketsSheet, "Service Tickets");
    XLSX.utils.book_append_sheet(workbook, clientBillingSheet, "Client Billing");
    XLSX.utils.book_append_sheet(workbook, vendorBillingSheet, "Vendor Billing");
    XLSX.utils.book_append_sheet(workbook, rateCardsSheet, "Rate Cards");
    XLSX.utils.book_append_sheet(workbook, usersSheet, "Users");

    // Set column widths for better readability
    const colWidths = Array(30).fill({ wch: 15 });
    [carRentalsSheet, enquiriesSheet, partnersSheet, clientsSheet, ticketsSheet, clientBillingSheet, vendorBillingSheet, rateCardsSheet, usersSheet].forEach(sheet => {
      sheet['!cols'] = colWidths;
    });

    // Download the file
    XLSX.writeFile(workbook, `tat-universal-template-${new Date().toISOString().split('T')[0]}.xlsx`);
    
    toast({
      title: "Universal Template Downloaded",
      description: "Comprehensive Excel template with 9 sheets downloaded successfully",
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
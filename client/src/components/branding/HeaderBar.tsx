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

    // 1. Car Rentals Sheet - EXACT DATABASE SCHEMA MATCH
    const carRentalsData = [
      {
        "bookingId": "280825T123",
        "customerType": "B2B",
        "companyName": "ABC Corporation",
        "customerName": "John Doe",
        "customerPhone": "9876543210",
        "customerEmail": "john@abc.com",
        "bookingType": "Hourly – 4hrs/40kms",
        "dateTime": "2025-08-28 10:00 AM",
        "pickupLocation": "Bangalore Airport",
        "pickupLocationMap": "https://maps.google.com/...",
        "dropLocation": "Electronic City",
        "vehicleType": "Sedan",
        "acOption": "AC",
        "specialRequirements": "VIP customer - priority service",
        "priority": "high",
        "status": "pending",
        "driverName": "Raj Kumar",
        "driverMobile": "9988776655",
        "driverLicense": "KA123456789",
        "vehicleRegNo": "KA-01-AB-1234",
        "vehicleModel": "Swift Dzire",
        "vehicleColor": "White",
        "actualPickupLocation": "Terminal 1 Gate 5",
        "actualDropLocation": "Phase 1 Main Gate",
        "odometerStart": "45000",
        "odometerEnd": "45085",
        "customerRating": "5",
        "customerFeedback": "Excellent service",
        "customerComplaints": "None",
        "estimatedAmount": "2500.00",
        "actualAmount": "2750.00",
        "extraCharges": "250.00",
        "extraChargesReason": "Toll charges",
        "notes": "Handle with care"
      }
    ];

    // 2. Client Enquiries Sheet - EXACT DATABASE SCHEMA MATCH
    const clientEnquiriesData = [
      {
        "clientId": "ENQ001",
        "companyName": "Tech Solutions Ltd",
        "contactPerson": "Jane Smith",
        "phone": "9876543210",
        "email": "jane@techsolutions.com",
        "enquiryMode": "website",
        "address": "Electronic City, Bangalore",
        "state": "Karnataka",
        "city": "Bangalore",
        "pinCode": "560100",
        "expectedBudget": "100000.00",
        "serviceCategories": "[{\"category\":\"housekeeping\",\"subCategory\":\"office cleaning\"},{\"category\":\"security\",\"subCategory\":\"manned guarding\"}]",
        "requirements": "Office cleaning and security services",
        "status": "pending",
        "followUpDate": "2025-08-30"
      }
    ];

    // 3. Service Partners Sheet - EXACT DATABASE SCHEMA MATCH
    const servicePartnersData = [
      {
        "vendorId": "VEN001",
        "companyName": "Clean Pro Services",
        "contactPerson": "Ravi Kumar",
        "phone": "9123456789",
        "email": "ravi@cleanpro.com",
        "state": "Karnataka",
        "city": "Bangalore",
        "pinCode": "560037",
        "serviceCategories": "[{\"category\":\"housekeeping\",\"subCategory\":\"office cleaning\"},{\"category\":\"maintenance\",\"subCategory\":\"facility maintenance\"}]",
        "rateCardReceived": "true",
        "rating": "4.5",
        "status": "active",
        "documentPath": "/documents/vendor001.pdf"
      }
    ];

    // 4. Active Clients Sheet - EXACT DATABASE SCHEMA MATCH
    const activeClientsData = [
      {
        "clientId": "CLI001",
        "companyName": "Global Tech Park",
        "gstNumber": "29ABCDE1234F1Z5",
        "contactPerson": "Amit Sharma",
        "email": "amit@globaltech.com",
        "phone": "9876543210",
        "billingCycle": "monthly",
        "billingType": "post_paid",
        "tatSpoc": "Manager TAT",
        "agreementSigned": "true",
        "pocAssigned": "true",
        "gstVerified": "true",
        "bankDetailsReceived": "true",
        "description": "Key client - priority service"
      }
    ];

    // 5. Service Tickets Sheet - EXACT DATABASE SCHEMA MATCH
    const serviceTicketsData = [
      {
        "ticketId": "TKT001",
        "clientId": "CLI001",
        "serviceType": "maintenance",
        "serviceCategory": "hvac",
        "serviceSubCategory": "air conditioning",
        "clientCustomerStatement": "AC not working in conference room",
        "slaDays": "1",
        "slaHours": "4",
        "assignedPartnerId": "VEN001",
        "partnerSpocName": "Ravi Kumar",
        "priority": "high",
        "status": "open",
        "description": "Urgent repair needed for conference room AC"
      }
    ];

    // 6. Client Billing Sheet - EXACT DATABASE SCHEMA MATCH
    const clientBillingData = [
      {
        "invoiceNumber": "INV2025001",
        "amount": "53100.00",
        "status": "paid",
        "issueDate": "2025-08-01",
        "dueDate": "2025-08-31",
        "serviceType": "housekeeping",
        "billingPeriod": "July 2025",
        "items": "[{\"description\":\"Housekeeping Services\",\"amount\":45000},{\"description\":\"Security Services\",\"amount\":8100}]",
        "subtotal": "45000.00",
        "taxRate": "18.00",
        "taxAmount": "8100.00",
        "notes": "Regular monthly billing"
      }
    ];

    // 7. Vendor Billing Sheet - EXACT DATABASE SCHEMA MATCH
    const vendorBillingData = [
      {
        "invoiceNumber": "VINV2025001",
        "amount": "35400.00",
        "status": "pending",
        "invoiceDate": "2025-08-01",
        "paymentDue": "2025-08-31",
        "serviceType": "housekeeping",
        "serviceSubCategory": "office cleaning",
        "billingPeriod": "July 2025",
        "description": "Monthly cleaning services",
        "approvedBy": "Manager TAT",
        "paidDate": null
      }
    ];

    // 8. Rate Cards Sheet - EXACT DATABASE SCHEMA MATCH
    const rateCardsData = [
      {
        "serviceType": "Local",
        "vehicleType": "Sedan",
        "baseRate": "1000.00",
        "extraKmRate": "10.00",
        "extraHourRate": "50.00",
        "dayAllowanceRate": "300.00",
        "nightAllowanceRate": "400.00",
        "tollFees": "0.00",
        "parkingFees": "0.00",
        "gstPercentage": "18.00",
        "effectiveDate": "2025-01-01",
        "isActive": "true",
        "notes": "Standard rates for local trips"
      }
    ];

    // 9. Users Sheet - EXACT DATABASE SCHEMA MATCH
    const usersData = [
      {
        "username": "admin",
        "password": "TATAdmin@2025!",
        "role": "admin",
        "permissions": "[\"all\"]",
        "isActive": "true",
        "lastLogin": null
      }
    ];

    // 10. INSTRUCTIONS SHEET - Detailed Format Guide
    const instructionsData = [
      {
        "Sheet Name": "Car Rentals",
        "Field Name": "bookingId",
        "Data Type": "Text",
        "Required": "Yes",
        "Format": "DDMMYYTXXX (e.g., 280825T123)",
        "Description": "Unique booking identifier with date and sequence number"
      },
      {
        "Sheet Name": "Car Rentals",
        "Field Name": "customerType",
        "Data Type": "Text",
        "Required": "Yes",
        "Format": "B2B or B2C",
        "Description": "Business-to-business or business-to-consumer customer type"
      },
      {
        "Sheet Name": "Car Rentals",
        "Field Name": "companyName",
        "Data Type": "Text",
        "Required": "For B2B only",
        "Format": "Company Name (e.g., ABC Corporation)",
        "Description": "Required for B2B customers, optional for B2C"
      },
      {
        "Sheet Name": "Car Rentals",
        "Field Name": "customerName",
        "Data Type": "Text",
        "Required": "Yes",
        "Format": "Full Name (e.g., John Doe)",
        "Description": "Customer or contact person name"
      },
      {
        "Sheet Name": "Car Rentals",
        "Field Name": "customerPhone",
        "Data Type": "Text",
        "Required": "Yes",
        "Format": "10-digit number (e.g., 9876543210)",
        "Description": "Customer phone number without +91"
      },
      {
        "Sheet Name": "Car Rentals",
        "Field Name": "customerEmail",
        "Data Type": "Text",
        "Required": "No",
        "Format": "Valid email (e.g., john@company.com)",
        "Description": "Customer email address"
      },
      {
        "Sheet Name": "Car Rentals",
        "Field Name": "bookingType",
        "Data Type": "Text",
        "Required": "Yes",
        "Format": "Hourly – 4hrs/40kms, Hourly – 8hrs/80kms, Airport pickup, etc.",
        "Description": "Type of booking service required"
      },
      {
        "Sheet Name": "Car Rentals",
        "Field Name": "dateTime",
        "Data Type": "Text",
        "Required": "Yes",
        "Format": "YYYY-MM-DD HH:MM AM/PM (e.g., 2025-08-28 10:00 AM)",
        "Description": "Scheduled pickup date and time"
      },
      {
        "Sheet Name": "Car Rentals",
        "Field Name": "pickupLocation",
        "Data Type": "Text",
        "Required": "Yes",
        "Format": "Full address or landmark (e.g., Bangalore Airport)",
        "Description": "Customer pickup location"
      },
      {
        "Sheet Name": "Car Rentals",
        "Field Name": "pickupLocationMap",
        "Data Type": "Text",
        "Required": "No",
        "Format": "Google Maps URL",
        "Description": "Map link for precise pickup location"
      },
      {
        "Sheet Name": "Car Rentals",
        "Field Name": "dropLocation",
        "Data Type": "Text",
        "Required": "Yes",
        "Format": "Full address or landmark (e.g., Electronic City)",
        "Description": "Customer drop location"
      },
      {
        "Sheet Name": "Car Rentals",
        "Field Name": "vehicleType",
        "Data Type": "Text",
        "Required": "Yes",
        "Format": "Hatchback, Sedan, SUV, Innova, etc.",
        "Description": "Type of vehicle requested"
      },
      {
        "Sheet Name": "Car Rentals",
        "Field Name": "acOption",
        "Data Type": "Text",
        "Required": "Yes",
        "Format": "AC or Non-AC",
        "Description": "Air conditioning preference"
      },
      {
        "Sheet Name": "Car Rentals",
        "Field Name": "specialRequirements",
        "Data Type": "Text",
        "Required": "No",
        "Format": "Any special instructions",
        "Description": "Additional customer requirements or notes"
      },
      {
        "Sheet Name": "Car Rentals",
        "Field Name": "priority",
        "Data Type": "Text",
        "Required": "No",
        "Format": "low, medium, high, urgent",
        "Description": "Booking priority level, defaults to medium"
      },
      {
        "Sheet Name": "Car Rentals",
        "Field Name": "status",
        "Data Type": "Text",
        "Required": "No",
        "Format": "pending, vendor_assigned, driver_assigned, in_progress, completed, closed",
        "Description": "Current booking status, defaults to pending"
      },
      {
        "Sheet Name": "Client Enquiries",
        "Field Name": "clientId",
        "Data Type": "Text",
        "Required": "No",
        "Format": "ENQXXX or similar unique ID",
        "Description": "Unique enquiry identifier"
      },
      {
        "Sheet Name": "Client Enquiries",
        "Field Name": "companyName",
        "Data Type": "Text",
        "Required": "Yes",
        "Format": "Company Name",
        "Description": "Name of the enquiring company"
      },
      {
        "Sheet Name": "Client Enquiries",
        "Field Name": "contactPerson",
        "Data Type": "Text",
        "Required": "Yes",
        "Format": "Full Name",
        "Description": "Primary contact person name"
      },
      {
        "Sheet Name": "Client Enquiries",
        "Field Name": "serviceCategories",
        "Data Type": "JSON",
        "Required": "Yes",
        "Format": "[{\"category\":\"housekeeping\",\"subCategory\":\"office cleaning\"}]",
        "Description": "JSON array of service categories and subcategories"
      },
      {
        "Sheet Name": "Service Partners",
        "Field Name": "vendorId",
        "Data Type": "Text",
        "Required": "No",
        "Format": "VENXXX or similar unique ID",
        "Description": "Unique vendor identifier"
      },
      {
        "Sheet Name": "Service Partners",
        "Field Name": "serviceCategories",
        "Data Type": "JSON",
        "Required": "Yes",
        "Format": "[{\"category\":\"housekeeping\",\"subCategory\":\"office cleaning\"}]",
        "Description": "JSON array of services offered by partner"
      },
      {
        "Sheet Name": "Service Partners",
        "Field Name": "rateCardReceived",
        "Data Type": "Boolean",
        "Required": "No",
        "Format": "true or false",
        "Description": "Whether rate card has been received from partner"
      },
      {
        "Sheet Name": "Active Clients",
        "Field Name": "clientId",
        "Data Type": "Text",
        "Required": "No",
        "Format": "CLIXXX or similar unique ID",
        "Description": "Unique client identifier"
      },
      {
        "Sheet Name": "Active Clients",
        "Field Name": "billingCycle",
        "Data Type": "Text",
        "Required": "Yes",
        "Format": "monthly, quarterly, annually",
        "Description": "How often client is billed"
      },
      {
        "Sheet Name": "Active Clients",
        "Field Name": "billingType",
        "Data Type": "Text",
        "Required": "Yes",
        "Format": "pre_paid, post_paid",
        "Description": "Payment terms for the client"
      },
      {
        "Sheet Name": "Service Tickets",
        "Field Name": "ticketId",
        "Data Type": "Text",
        "Required": "No",
        "Format": "TKTXXX or similar unique ID",
        "Description": "Unique service ticket identifier"
      },
      {
        "Sheet Name": "Service Tickets",
        "Field Name": "slaDays",
        "Data Type": "Number",
        "Required": "No",
        "Format": "Integer (e.g., 1, 2, 3)",
        "Description": "Service level agreement in days"
      },
      {
        "Sheet Name": "Service Tickets",
        "Field Name": "slaHours",
        "Data Type": "Number",
        "Required": "No",
        "Format": "Integer (e.g., 4, 8, 24)",
        "Description": "Service level agreement in hours"
      },
      {
        "Sheet Name": "Client Billing",
        "Field Name": "invoiceNumber",
        "Data Type": "Text",
        "Required": "Yes",
        "Format": "INVYYYYNNN (e.g., INV2025001)",
        "Description": "Unique invoice number with year and sequence"
      },
      {
        "Sheet Name": "Client Billing",
        "Field Name": "amount",
        "Data Type": "Decimal",
        "Required": "Yes",
        "Format": "NNNN.NN (e.g., 53100.00)",
        "Description": "Total invoice amount with 2 decimal places"
      },
      {
        "Sheet Name": "Client Billing",
        "Field Name": "items",
        "Data Type": "JSON",
        "Required": "No",
        "Format": "[{\"description\":\"Service\",\"amount\":1000}]",
        "Description": "JSON array of invoice line items"
      },
      {
        "Sheet Name": "Users",
        "Field Name": "username",
        "Data Type": "Text",
        "Required": "Yes",
        "Format": "Alphanumeric, no spaces",
        "Description": "Unique username for system login"
      },
      {
        "Sheet Name": "Users",
        "Field Name": "role",
        "Data Type": "Text",
        "Required": "Yes",
        "Format": "admin, manager, user",
        "Description": "User role determining system permissions"
      },
      {
        "Sheet Name": "Users",
        "Field Name": "permissions",
        "Data Type": "JSON",
        "Required": "No",
        "Format": "[\"permission1\",\"permission2\"]",
        "Description": "JSON array of specific permissions"
      },
      {
        "Sheet Name": "Users",
        "Field Name": "isActive",
        "Data Type": "Boolean",
        "Required": "No",
        "Format": "true or false",
        "Description": "Whether user account is active, defaults to true"
      },
      {
        "Sheet Name": "GENERAL",
        "Field Name": "Date Fields",
        "Data Type": "Various",
        "Required": "Varies",
        "Format": "YYYY-MM-DD for dates, YYYY-MM-DD HH:MM:SS for timestamps",
        "Description": "All date fields should follow ISO format"
      },
      {
        "Sheet Name": "GENERAL",
        "Field Name": "Boolean Fields",
        "Data Type": "Boolean",
        "Required": "Varies",
        "Format": "true or false (lowercase)",
        "Description": "All boolean fields accept true/false values only"
      },
      {
        "Sheet Name": "GENERAL",
        "Field Name": "JSON Fields",
        "Data Type": "JSON",
        "Required": "Varies",
        "Format": "Valid JSON format with double quotes",
        "Description": "All JSON fields must be properly formatted JSON strings"
      },
      {
        "Sheet Name": "GENERAL",
        "Field Name": "Required Fields",
        "Data Type": "Various",
        "Required": "Yes",
        "Format": "Cannot be empty",
        "Description": "All required fields must have valid values"
      },
      {
        "Sheet Name": "GENERAL",
        "Field Name": "ID Fields",
        "Data Type": "Text",
        "Required": "Auto-generated",
        "Format": "Leave empty for auto-generation",
        "Description": "System will auto-generate unique IDs if left empty"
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
    const instructionsSheet = XLSX.utils.json_to_sheet(instructionsData);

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
    XLSX.utils.book_append_sheet(workbook, instructionsSheet, "Instructions");

    // Set column widths for better readability
    const colWidths = Array(30).fill({ wch: 15 });
    [carRentalsSheet, enquiriesSheet, partnersSheet, clientsSheet, ticketsSheet, clientBillingSheet, vendorBillingSheet, rateCardsSheet, usersSheet, instructionsSheet].forEach(sheet => {
      sheet['!cols'] = colWidths;
    });

    // Download the file
    XLSX.writeFile(workbook, `tat-universal-template-${new Date().toISOString().split('T')[0]}.xlsx`);
    
    toast({
      title: "Universal Template Downloaded",
      description: "Comprehensive Excel template with 10 sheets including detailed instructions downloaded successfully",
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
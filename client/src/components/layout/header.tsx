import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Download, Upload, Wifi, User, LogOut, Settings, Shield } from "lucide-react";
import { useSimpleAuth } from "@/components/auth/SimpleAuthProvider";
import logoImage from "@assets/jpg-01_1754366846628.jpg";

export default function Header() {
  const { user, logout } = useSimpleAuth();

  const handleExport = () => {
    // TODO: Implement Excel export functionality
    console.log("Export data");
  };

  const handleImport = () => {
    // TODO: Implement Excel import functionality
    console.log("Import data");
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
    <header className="bg-gradient-to-r from-slate-800 via-slate-700 to-slate-800 shadow-2xl sticky top-0 z-50 border-b-4 border-orange-500 header-glow">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-24 py-4">
          <div className="flex items-center space-x-6">
            <div className="flex-shrink-0 relative">
              <div className="absolute inset-0 bg-orange-500 rounded-full blur-sm opacity-30 scale-110 logo-pulse"></div>
              <img 
                src={logoImage} 
                alt="TAT Logo" 
                className="h-24 w-24 object-contain relative z-10 drop-shadow-lg logo-pulse"
              />
            </div>
            <div className="flex-shrink-0 max-w-2xl">
              <div className="leading-tight">
                <h1 className="text-xl text-white font-extrabold bg-gradient-to-r from-white to-orange-200 bg-clip-text text-transparent">
                  TAT INTEGRATED FACILITY MANAGEMENT
                </h1>
                <h1 className="text-xl text-white font-extrabold bg-gradient-to-r from-white to-orange-200 bg-clip-text text-transparent -mt-1">
                  SERVICES PRIVATE LIMITED
                </h1>
              </div>
              <div className="flex items-center space-x-2 mt-2">
                <div className="h-1 w-6 bg-gradient-to-r from-orange-500 to-amber-500 rounded-full"></div>
                <p className="text-sm text-orange-300 font-semibold tracking-wide">Tested & Trusted</p>
                <div className="h-1 w-6 bg-gradient-to-r from-amber-500 to-orange-500 rounded-full"></div>
              </div>
              <p className="text-sm text-slate-300 mt-1 font-medium">www.tatservices.in | tatifmservices@gmail.com</p>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <Button 
              onClick={handleExport}
              className="bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-semibold flex items-center text-sm px-5 py-2 rounded-lg shadow-lg transform transition hover:scale-105"
              size="sm"
            >
              <Download className="h-4 w-4 mr-2" />
              Export Data
            </Button>
            <Button 
              onClick={handleImport}
              className="bg-transparent border-2 border-orange-500 text-orange-300 hover:bg-orange-500 hover:text-white font-semibold flex items-center text-sm px-5 py-2 rounded-lg shadow-lg transform transition hover:scale-105"
              size="sm"
            >
              <Upload className="h-4 w-4 mr-2" />
              Import Data
            </Button>
            <div className="flex items-center px-4 py-2 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full shadow-lg">
              <Wifi className="h-4 w-4 text-white mr-2" />
              <span className="text-sm text-white font-semibold">Online</span>
            </div>
            
            {user && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-12 w-12 rounded-full border-2 border-orange-500 hover:border-orange-400 transition-colors">
                    <Avatar className="h-10 w-10">
                      <AvatarFallback className="bg-gradient-to-r from-orange-500 to-amber-500 text-white font-bold">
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
                  <DropdownMenuItem disabled>
                    <Settings className="mr-2 h-4 w-4" />
                    <span>Settings</span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={logout} className="text-red-600 dark:text-red-400">
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>Sign Out</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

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
    <header className="bg-gradient-to-br from-slate-900 via-slate-800 to-blue-900 shadow-2xl sticky top-0 z-50 border-b-4 border-gradient-to-r from-orange-500 to-amber-500 header-glow">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-28 py-4">
          <div className="flex items-center space-x-8">
            {/* Logo Section with Enhanced Background */}
            <div className="flex-shrink-0 relative">
              <div className="absolute inset-0 bg-gradient-to-br from-orange-400 to-amber-500 rounded-xl blur-md opacity-40 scale-110 logo-pulse"></div>
              <div className="relative bg-white/10 backdrop-blur-sm rounded-xl p-2 border border-white/20">
                <img 
                  src={logoImage} 
                  alt="TAT Logo" 
                  className="h-20 w-20 object-contain relative z-10 drop-shadow-2xl"
                />
              </div>
            </div>
            
            {/* Company Information Section */}
            <div className="flex-shrink-0 max-w-2xl ml-4">
              <div className="leading-tight mb-3">
                <h1 className="text-2xl font-black bg-gradient-to-r from-white via-orange-100 to-amber-200 bg-clip-text text-transparent tracking-tight leading-tight company-name-glow">
                  TAT INTEGRATED FACILITY
                </h1>
                <h1 className="text-2xl font-black bg-gradient-to-r from-white via-orange-100 to-amber-200 bg-clip-text text-transparent tracking-tight -mt-1 company-name-glow">
                  MANAGEMENT SERVICES
                </h1>
                <h2 className="text-lg font-bold text-orange-300 tracking-wider -mt-1 company-name-glow">
                  PRIVATE LIMITED
                </h2>
              </div>
              
              {/* Tagline with Better Visual Separation */}
              <div className="flex items-center justify-center space-x-3 mb-2 bg-gradient-to-r from-transparent via-white/10 to-transparent rounded-full py-1 px-4 tagline-shimmer">
                <div className="h-0.5 w-8 bg-gradient-to-r from-transparent to-orange-400 rounded-full"></div>
                <p className="text-sm text-orange-200 font-bold tracking-widest uppercase">Tested & Trusted</p>
                <div className="h-0.5 w-8 bg-gradient-to-l from-transparent to-orange-400 rounded-full"></div>
              </div>
              
              {/* Contact Information with Better Layout */}
              <div className="flex flex-col space-y-1 text-center">
                <div className="flex items-center justify-center space-x-4 text-sm">
                  <span className="text-blue-200 font-medium">🌐 www.tatservices.in</span>
                  <span className="text-blue-300">|</span>
                  <span className="text-blue-200 font-medium">✉️ tatifmservices@gmail.com</span>
                </div>
                <p className="text-xs text-slate-400 font-medium">Bangalore | Karnataka | India</p>
              </div>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <Button 
              onClick={handleExport}
              className="bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-semibold flex items-center text-sm px-6 py-3 rounded-xl shadow-xl transform transition hover:scale-105 backdrop-blur-sm border border-orange-400/20"
              size="sm"
            >
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
            <Button 
              onClick={handleImport}
              className="bg-white/10 backdrop-blur-sm border-2 border-orange-400 text-orange-200 hover:bg-orange-500 hover:text-white font-semibold flex items-center text-sm px-6 py-3 rounded-xl shadow-xl transform transition hover:scale-105"
              size="sm"
            >
              <Upload className="h-4 w-4 mr-2" />
              Import
            </Button>
            <div className="flex items-center px-5 py-3 bg-gradient-to-r from-emerald-500 to-green-500 rounded-xl shadow-xl backdrop-blur-sm border border-emerald-400/20">
              <Wifi className="h-4 w-4 text-white mr-2" />
              <span className="text-sm text-white font-bold">Live</span>
            </div>
            
            {user && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-14 w-14 rounded-xl border-2 border-orange-400 hover:border-orange-300 transition-all duration-300 bg-white/10 backdrop-blur-sm shadow-xl hover:shadow-2xl">
                    <Avatar className="h-12 w-12">
                      <AvatarFallback className="bg-gradient-to-br from-orange-500 to-amber-500 text-white font-black text-lg">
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

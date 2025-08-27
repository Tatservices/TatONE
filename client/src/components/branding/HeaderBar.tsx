import { Bell, Upload, Download, LogOut, Settings, Shield, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useSimpleAuth } from "@/components/auth/SimpleAuthProvider";
import GlobalSearch from "@/components/common/global-search";
import logoImage from "@assets/jpg-01_1754366846628.jpg";

export default function HeaderBar() {
  const { user, logout } = useSimpleAuth();

  const handleExport = () => {
    console.log("Export data");
  };

  const handleImport = () => {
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
    <header className="w-full bg-gradient-to-r from-blue-700 via-indigo-700 to-sky-600 text-white sticky top-0 z-50 shadow-xl">
      <div className="mx-auto max-w-7xl px-5 py-4 flex items-center justify-between">
        {/* Left: brand - Enhanced and More Visible */}
        <div className="flex items-center">
          <div>
            <div className="flex items-baseline gap-3">
              <span className="text-3xl font-black leading-none tracking-wide">
                Tat<span className="text-[#16A34A] font-extrabold" style={{ fontFamily: 'Inter, system-ui, sans-serif' }}>ONE</span>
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
          <HeaderBtn 
            icon={<Download className="h-4 w-4" />} 
            label="Export" 
            onClick={handleExport}
          />
          <HeaderBtn 
            icon={<Upload className="h-4 w-4" />} 
            label="Import" 
            onClick={handleImport}
          />
          <button
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/15 hover:bg-white/25 transition"
            aria-label="Notifications"
          >
            <Bell className="h-4 w-4" />
            <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-blue-700" />
          </button>
          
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

function HeaderBtn({ icon, label, onClick }: { icon: React.ReactNode; label: string; onClick?: () => void }) {
  return (
    <button 
      onClick={onClick}
      className="inline-flex items-center gap-2 rounded-lg bg-white/15 px-3 py-1.5 text-[13px] font-medium hover:bg-white/25 transition"
    >
      {icon}
      {label}
    </button>
  );
}
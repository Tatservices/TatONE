import { useEffect, useState, createContext, useContext } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Users,
  FileText,
  Building2,
  Ticket,
  TrendingUp,
  DollarSign,
  Activity,
  BarChart3,
  Receipt,
  Settings,
  Car,
  UserCheck,
  Workflow,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Sun,
  Moon,
  User,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Bell,
  Search,
  Calendar,
  Filter,
  Plus
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

// Mock data for demonstration
const mockStats = [
  { title: "Active Clients", value: "247", change: "+12%", icon: UserCheck, trend: "up", color: "bg-blue-500" },
  { title: "Open Tickets", value: "18", change: "-3%", icon: Ticket, trend: "down", color: "bg-orange-500" },
  { title: "Monthly Revenue", value: "$45,230", change: "+8%", icon: DollarSign, trend: "up", color: "bg-green-500" },
  { title: "Service Partners", value: "34", change: "+2", icon: Building2, trend: "up", color: "bg-purple-500" }
];

const recentActivities = [
  { id: 1, type: "enquiry", message: "New enquiry from ABC Corp", time: "2 mins ago", priority: "high" },
  { id: 2, type: "ticket", message: "Service ticket #1234 resolved", time: "15 mins ago", priority: "medium" },
  { id: 3, type: "billing", message: "Invoice #INV-001 paid", time: "1 hour ago", priority: "low" },
  { id: 4, type: "partner", message: "New service partner onboarded", time: "3 hours ago", priority: "medium" }
];

/***********************
 * AUTH CONTEXT (simplified for demo)
 ***********************/
type UserType = { id: string; name: string; email: string; avatar?: string } | null;
const AuthCtx = createContext<{ 
  user: UserType; 
  loading: boolean; 
  login: (u: string, p: string, remember?: boolean) => Promise<void>; 
  logout: () => Promise<void>; 
}>(null as any);
const useAuth = () => useContext(AuthCtx);

function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserType>({ 
    id: "1", 
    name: "John Anderson", 
    email: "john@tatifm.com",
    avatar: "JA" 
  });
  const [loading, setLoading] = useState(false);
  
  const login = async () => { 
    setUser({ id: "1", name: "John Anderson", email: "john@tatifm.com", avatar: "JA" }); 
  };
  const logout = async () => { setUser(null); };
  
  return <AuthCtx.Provider value={{ user, loading, login, logout }}>{children}</AuthCtx.Provider>;
}

/***********************
 * ENHANCED DASHBOARD
 ***********************/
function EnhancedDashboard() {
  const { logout, user } = useAuth();
  const [dark, setDark] = useState(localStorage.getItem("tat_theme") === "dark");
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [currentPage, setCurrentPage] = useState("dashboard");

  useEffect(() => {
    if (dark) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("tat_theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("tat_theme", "light");
    }
  }, [dark]);

  const navigation = [
    { id: "dashboard", label: "Dashboard", icon: BarChart3, path: "/" },
    { id: "enquiries", label: "Client Enquiries", icon: FileText, path: "/client-enquiries", badge: "5" },
    { id: "partners", label: "Service Partners", icon: Building2, path: "/service-partners" },
    { id: "clients", label: "Active Clients", icon: UserCheck, path: "/active-clients" },
    { id: "client-billing", label: "Client Billing", icon: Receipt, path: "/client-billing" },
    { id: "vendor-billing", label: "Vendor Billing", icon: Receipt, path: "/vendor-billing" },
    { id: "tickets", label: "Service Tickets", icon: Ticket, path: "/service-tickets", badge: "18" },
    { id: "rentals", label: "Car Rentals", icon: Car, path: "/car-rentals" },
    { id: "analytics", label: "Analytics", icon: Activity, path: "/analytics" },
    { id: "admin", label: "Admin", icon: Settings, path: "/admin" }
  ];

  const workflowSteps = [
    { step: "Enquiry Received", status: "completed", count: 15 },
    { step: "Review in Progress", status: "current", count: 8 },
    { step: "Converted", status: "upcoming", count: 3 }
  ];

  const handleNavigation = (id: string) => {
    setCurrentPage(id);
    // In real app, you'd use router navigation here
  };

  return (
    <div className="flex bg-gray-50 dark:bg-gray-900 min-h-screen text-gray-900 dark:text-gray-100">
      {/* Enhanced Sidebar */}
      <motion.aside 
        animate={{ width: collapsed ? 80 : 280 }} 
        transition={{ duration: 0.3, ease: "easeInOut" }}
        className="bg-gradient-to-b from-blue-900 via-blue-800 to-blue-700 text-white flex flex-col shadow-2xl relative overflow-hidden"
      >
        {/* Decorative background pattern */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 left-0 w-32 h-32 bg-white rounded-full -translate-x-16 -translate-y-16"></div>
          <div className="absolute bottom-0 right-0 w-24 h-24 bg-white rounded-full translate-x-12 translate-y-12"></div>
        </div>
        
        <div className="relative z-10 p-4 flex items-center justify-between border-b border-blue-600/50">
          <motion.div 
            animate={{ opacity: collapsed ? 0 : 1 }}
            transition={{ duration: 0.2 }}
            className="flex items-center gap-2"
          >
            <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center">
              <span className="text-blue-900 font-bold text-sm">T</span>
            </div>
            {!collapsed && <h1 className="text-lg font-bold">TAT IFM</h1>}
          </motion.div>
          <motion.button 
            whileHover={{ scale: 1.1 }} 
            whileTap={{ scale: 0.9 }}
            onClick={() => setCollapsed(c => !c)}
            className="p-1.5 hover:bg-blue-600 rounded-lg transition-colors"
          >
            {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
          </motion.button>
        </div>
        
        <nav className="flex-1 p-4 space-y-2 relative z-10">
          {navigation.map((item) => (
            <motion.button
              key={item.id}
              whileHover={{ scale: 1.02, x: 4 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => handleNavigation(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all text-sm relative ${
                currentPage === item.id 
                  ? "bg-white/20 shadow-lg backdrop-blur-sm" 
                  : "hover:bg-white/10"
              }`}
            >
              <item.icon size={18} />
              <AnimatePresence>
                {!collapsed && (
                  <motion.span
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    transition={{ duration: 0.2 }}
                    className="flex-1 text-left"
                  >
                    {item.label}
                  </motion.span>
                )}
              </AnimatePresence>
              {item.badge && !collapsed && (
                <span className="bg-red-500 text-white text-xs px-2 py-0.5 rounded-full min-w-[20px] text-center">
                  {item.badge}
                </span>
              )}
              {item.badge && collapsed && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs w-5 h-5 rounded-full flex items-center justify-center">
                  {item.badge}
                </span>
              )}
            </motion.button>
          ))}
        </nav>
      </motion.aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Enhanced Header */}
        <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-4">
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Dashboard</h1>
              <div className="hidden md:flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                <Calendar size={16} />
                <span>{new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
              </div>
            </div>
            
            <div className="flex items-center gap-4">
              {/* Search */}
              <div className="hidden md:flex items-center gap-2 bg-gray-100 dark:bg-gray-700 rounded-lg px-3 py-2">
                <Search size={16} className="text-gray-400" />
                <input 
                  type="text" 
                  placeholder="Search..." 
                  className="bg-transparent border-none outline-none text-sm w-48"
                />
              </div>
              
              {/* Notifications */}
              <div className="relative">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setNotificationsOpen(!notificationsOpen)}
                  className="relative p-2 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                >
                  <Bell size={18} />
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">3</span>
                </motion.button>
                
                <AnimatePresence>
                  {notificationsOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -10, scale: 0.95 }}
                      className="absolute right-0 mt-2 w-80 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 z-50"
                    >
                      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
                        <h3 className="font-semibold">Notifications</h3>
                      </div>
                      <div className="max-h-64 overflow-y-auto">
                        {recentActivities.slice(0, 3).map((activity) => (
                          <div key={activity.id} className="p-4 hover:bg-gray-50 dark:hover:bg-gray-700 border-b border-gray-100 dark:border-gray-600">
                            <p className="text-sm">{activity.message}</p>
                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{activity.time}</p>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
              
              {/* Theme Toggle */}
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setDark(d => !d)}
                className="p-2 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
              >
                {dark ? <Sun size={18} /> : <Moon size={18} />}
              </motion.button>
              
              {/* Profile Dropdown */}
              <div className="relative">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setProfileOpen(!profileOpen)}
                  className="flex items-center gap-3 px-3 py-2 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                >
                  <div className="w-8 h-8 bg-blue-500 text-white rounded-full flex items-center justify-center text-sm font-semibold">
                    {user?.avatar || user?.name?.split(' ').map(n => n[0]).join('') || 'A'}
                  </div>
                  <div className="hidden md:block text-left">
                    <div className="text-sm font-medium">{user?.name || 'Admin'}</div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">{user?.email}</div>
                  </div>
                </motion.button>
                
                <AnimatePresence>
                  {profileOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -10, scale: 0.95 }}
                      className="absolute right-0 mt-2 w-48 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 z-50"
                    >
                      <div className="p-2">
                        <button className="w-full flex items-center gap-3 px-3 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700 rounded">
                          <User size={16} />
                          Profile Settings
                        </button>
                        <button
                          onClick={logout}
                          className="w-full flex items-center gap-3 px-3 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700 rounded text-red-600 dark:text-red-400"
                        >
                          <LogOut size={16} />
                          Sign Out
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 p-6 overflow-y-auto">
          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {mockStats.map((stat, index) => (
              <motion.div
                key={stat.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
              >
                <Card className="bg-white dark:bg-gray-800 hover:shadow-lg transition-shadow border-0 shadow-sm">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-600 dark:text-gray-400 font-medium">{stat.title}</p>
                        <p className="text-2xl font-bold text-gray-900 dark:text-white mt-2">{stat.value}</p>
                        <div className="flex items-center mt-2">
                          <span className={`text-sm font-semibold ${stat.trend === 'up' ? 'text-green-600' : 'text-red-600'}`}>
                            {stat.change}
                          </span>
                          <span className="text-xs text-gray-500 dark:text-gray-400 ml-2">vs last month</span>
                        </div>
                      </div>
                      <div className={`p-3 rounded-xl ${stat.color}`}>
                        <stat.icon size={24} className="text-white" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Enhanced Workflow */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.4 }}
            >
              <Card className="bg-white dark:bg-gray-800 border-0 shadow-sm">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Workflow Progress</h2>
                    <Button variant="outline" size="sm">
                      <Eye size={16} className="mr-2" />
                      View All
                    </Button>
                  </div>
                  
                  <div className="space-y-6">
                    {workflowSteps.map((step, index) => (
                      <div key={step.step} className="flex items-center">
                        <div className="flex items-center min-w-0 flex-1">
                          <motion.div
                            whileHover={{ scale: 1.1 }}
                            animate={step.status === "current" ? { scale: [1, 1.1, 1] } : {}}
                            transition={step.status === "current" ? { repeat: Infinity, duration: 2 } : {}}
                            className={`w-12 h-12 rounded-full flex items-center justify-center font-semibold text-sm mr-4 ${
                              step.status === "completed"
                                ? "bg-green-500 text-white shadow-lg"
                                : step.status === "current"
                                ? "bg-blue-500 text-white shadow-lg"
                                : "bg-gray-200 dark:bg-gray-600 text-gray-600 dark:text-gray-300"
                            }`}
                          >
                            {index + 1}
                          </motion.div>
                          
                          <div className="min-w-0 flex-1">
                            <h3 className="font-medium text-gray-900 dark:text-white">{step.step}</h3>
                            <p className="text-sm text-gray-500 dark:text-gray-400 capitalize">{step.status}</p>
                          </div>
                          
                          <div className="flex items-center gap-2">
                            <span className="bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 px-3 py-1 rounded-full text-sm font-medium">
                              {step.count}
                            </span>
                          </div>
                        </div>
                        
                        {index < workflowSteps.length - 1 && (
                          <div className="absolute left-10 mt-8 w-0.5 h-8 bg-gray-200 dark:bg-gray-600"></div>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Recent Activities */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.5 }}
            >
              <Card className="bg-white dark:bg-gray-800 border-0 shadow-sm">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Recent Activities</h2>
                    <Button variant="outline" size="sm">
                      <Filter size={16} className="mr-2" />
                      Filter
                    </Button>
                  </div>
                  
                  <div className="space-y-4">
                    {recentActivities.map((activity, index) => (
                      <motion.div
                        key={activity.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.3, delay: index * 0.1 }}
                        className="flex items-center p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                      >
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center mr-3 ${
                          activity.priority === 'high' ? 'bg-red-100 text-red-600' :
                          activity.priority === 'medium' ? 'bg-yellow-100 text-yellow-600' :
                          'bg-green-100 text-green-600'
                        }`}>
                          {activity.type === 'enquiry' ? <FileText size={16} /> :
                           activity.type === 'ticket' ? <Ticket size={16} /> :
                           activity.type === 'billing' ? <Receipt size={16} /> :
                           <Building2 size={16} />}
                        </div>
                        
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 dark:text-white">{activity.message}</p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">{activity.time}</p>
                        </div>
                        
                        <div className={`w-2 h-2 rounded-full ${
                          activity.priority === 'high' ? 'bg-red-500' :
                          activity.priority === 'medium' ? 'bg-yellow-500' :
                          'bg-green-500'
                        }`}></div>
                      </motion.div>
                    ))}
                  </div>
                  
                  <Button variant="ghost" className="w-full mt-4">
                    View All Activities
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <EnhancedDashboard />
    </AuthProvider>
  );
}
import { Switch, Route, useLocation } from "wouter";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SimpleAuthProvider, useAuth } from "@/components/auth/SimpleAuthProvider";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { ErrorBoundary } from "@/components/ui/error-boundary";
import { CommandPalette } from "@/components/ui/command-palette";
import { GlobalErrorBoundary } from "@/components/common/error-boundary";
import { observability } from "@/lib/observability";
import Dashboard from "@/pages/dashboard";
import GSTInvoicePage from "@/pages/gst-invoice";
import AdminManagement from "@/pages/admin-management";
import AdminAuditLog from "@/pages/admin-audit-log";
import VendorManagement from "@/pages/vendor-management";
import FreshPartnersPage from "@/pages/fresh-partners";
import LoginPage from "@/pages/login";
import PremiumLoginPage from "@/pages/premium-login";
import DirectAuth from "@/pages/direct-auth";
import DashboardDirect from "@/pages/dashboard-direct";
// import TestAuth from "@/pages/test-auth"; // Removed for production
import NotFound from "@/pages/not-found";
import ServiceTicketsManagement from "@/components/service-tickets/service-tickets-management";
import EnhancedTicketsInterface from "@/components/tickets/enhanced-tickets-interface";
import EnquiriesPage from "@/pages/enquiries";
import PartnersPage from "@/pages/partners";
import ClientsPage from "@/pages/clients";
import BillingPage from "@/pages/billing";
import CarRentalsManagement from "@/components/rentals/car-rentals-management";
import SixSigmaFlow from "@/components/six-sigma/six-sigma-flow";
import SixSigmaCompact from "@/components/six-sigma/six-sigma-compact";
import HealthDashboard from "@/features/health/HealthDashboard";

function Router() {
  const { isAuthenticated, isLoading } = useAuth();
  const [commandOpen, setCommandOpen] = useState(false);
  const [location, setLocation] = useLocation();

  // Global keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen(true);
      }
      if (e.key === 'Escape') {
        setCommandOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Handle redirect to dashboard after login - must be at top level
  useEffect(() => {
    if (isAuthenticated && (location === "/login" || location === "/premium-login" || location === "/direct-auth")) {
      setLocation("/");
    }
  }, [isAuthenticated, location, setLocation]);

  // Force dashboard as default for all authenticated users
  useEffect(() => {
    if (isAuthenticated && !isLoading) {
      // Only redirect from login pages and empty routes to dashboard
      if (location === "/login" || location === "/premium-login" || location === "/direct-auth" || !location || location === "") {
        setLocation("/");
      }
    }
  }, [isAuthenticated, isLoading, location, setLocation]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <PremiumLoginPage />;
  }

  return (
    <>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/service-tickets">
          <ProtectedRoute>
            <ServiceTicketsManagement />
          </ProtectedRoute>
        </Route>
        <Route path="/admin">
          <ProtectedRoute requirePermission="system_admin">
            <AdminManagement />
          </ProtectedRoute>
        </Route>
        
        <Route path="/admin/audit">
          <ProtectedRoute requirePermission="system_admin">
            <AdminAuditLog />
          </ProtectedRoute>
        </Route>
        
        <Route path="/vendor-management">
          <ProtectedRoute>
            <VendorManagement />
          </ProtectedRoute>
        </Route>
        <Route path="/gst-invoice">
          <ProtectedRoute requirePermission="view_client_billing">
            <GSTInvoicePage />
          </ProtectedRoute>
        </Route>
        {/* Main Business Module Routes */}
        <Route path="/enquiries">
          <ProtectedRoute>
            <EnquiriesPage />
          </ProtectedRoute>
        </Route>
        <Route path="/partners">
          <ProtectedRoute>
            <PartnersPage />
          </ProtectedRoute>
        </Route>
        <Route path="/fresh-partners">
          <ProtectedRoute>
            <FreshPartnersPage />
          </ProtectedRoute>
        </Route>
        <Route path="/clients">
          <ProtectedRoute>
            <ClientsPage />
          </ProtectedRoute>
        </Route>
        <Route path="/billing">
          <ProtectedRoute requirePermission="view_client_billing">
            <BillingPage />
          </ProtectedRoute>
        </Route>
        <Route path="/vendor-billing">
          <ProtectedRoute requirePermission="view_vendor_billing">
            <BillingPage />
          </ProtectedRoute>
        </Route>
        <Route path="/tickets">
          <ProtectedRoute>
            <EnhancedTicketsInterface />
          </ProtectedRoute>
        </Route>
        <Route path="/car-rentals">
          <ProtectedRoute>
            <CarRentalsManagement />
          </ProtectedRoute>
        </Route>
        <Route path="/rentals">
          <ProtectedRoute>
            <CarRentalsManagement />
          </ProtectedRoute>
        </Route>
        <Route path="/vendor-management">
          <ProtectedRoute>
            <VendorManagement />
          </ProtectedRoute>
        </Route>
        <Route path="/six-sigma">
          <ProtectedRoute>
            <SixSigmaFlow />
          </ProtectedRoute>
        </Route>
        <Route path="/six-sigma-compact">
          <ProtectedRoute>
            <SixSigmaCompact />
          </ProtectedRoute>
        </Route>
        <Route path="/health">
          <ProtectedRoute>
            <HealthDashboard />
          </ProtectedRoute>
        </Route>
        <Route path="/analytics">
          <ProtectedRoute>
            <SixSigmaFlow />
          </ProtectedRoute>
        </Route>
        <Route component={NotFound} />
      </Switch>
      
      <CommandPalette open={commandOpen} onClose={() => setCommandOpen(false)} />
    </>
  );
}

function App() {
  // Initialize observability on app start
  useEffect(() => {
    observability.initialize();
  }, []);

  return (
    <GlobalErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <SimpleAuthProvider>
          <ErrorBoundary>
            <TooltipProvider>
              <Toaster />
              <Router />
            </TooltipProvider>
          </ErrorBoundary>
        </SimpleAuthProvider>
      </QueryClientProvider>
    </GlobalErrorBoundary>
  );
}

export default App;

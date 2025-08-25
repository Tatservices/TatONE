import { Switch, Route } from "wouter";
import { useState, useEffect } from "react";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SimpleAuthProvider, useAuth } from "@/components/auth/SimpleAuthProvider";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { ErrorBoundary } from "@/components/ui/error-boundary";
import { CommandPalette } from "@/components/ui/command-palette";
import Dashboard from "@/pages/dashboard";
import GSTInvoicePage from "@/pages/gst-invoice";
import AdminManagement from "@/pages/admin-management";
import LoginPage from "@/pages/login";
import DirectAuth from "@/pages/direct-auth";
import DashboardDirect from "@/pages/dashboard-direct";
import TestAuth from "@/pages/test-auth";
import NotFound from "@/pages/not-found";
import ServiceTicketsManagement from "@/components/service-tickets/service-tickets-management";

// Placeholder pages for navigation
function PlaceholderPage({ title }: { title: string }) {
  return (
    <div className="min-h-screen p-10 bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100">
      <h1 className="text-2xl font-semibold mb-2">{title}</h1>
      <p className="text-sm opacity-70">Build the {title} module here.</p>
    </div>
  );
}

function Router() {
  const { isAuthenticated, isLoading } = useAuth();
  const [commandOpen, setCommandOpen] = useState(false);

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

  return (
    <>
      <Switch>
        {/* Public SLA Interface - No authentication required */}
        <Route path="/service-tickets">
          <ServiceTicketsManagement />
        </Route>
        
        {/* Protected routes requiring authentication */}
        {!isAuthenticated ? (
          <>
            <Route path="/" component={LoginPage} />
            <Route component={LoginPage} />
          </>
        ) : (
          <>
            <Route path="/" component={Dashboard} />
            <Route path="/admin" component={AdminManagement} />
            <Route path="/gst-invoice">
              <ProtectedRoute requirePermission="view_client_billing">
                <GSTInvoicePage />
              </ProtectedRoute>
            </Route>
            {/* Placeholder routes for navigation */}
            <Route path="/enquiries">
              <PlaceholderPage title="Client Enquiries" />
            </Route>
            <Route path="/partners">
              <PlaceholderPage title="Service Partners" />
            </Route>
            <Route path="/clients">
              <PlaceholderPage title="Active Clients" />
            </Route>
            <Route path="/billing">
              <PlaceholderPage title="Client Billing" />
            </Route>
            <Route path="/vendor-billing">
              <PlaceholderPage title="Vendor Billing" />
            </Route>
            <Route path="/tickets">
              <ServiceTicketsManagement />
            </Route>
            <Route path="/tatgo">
              <PlaceholderPage title="TatGo Services" />
            </Route>
            <Route path="/analytics">
              <PlaceholderPage title="Analytics" />
            </Route>
            <Route path="/profile">
              <PlaceholderPage title="Profile" />
            </Route>
            <Route component={NotFound} />
          </>
        )}
      </Switch>
      
      <CommandPalette open={commandOpen} onClose={() => setCommandOpen(false)} />
    </>
  );
}

function App() {
  return (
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
  );
}

export default App;

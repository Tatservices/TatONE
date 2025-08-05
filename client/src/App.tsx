import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SimpleAuthProvider } from "@/components/auth/SimpleAuthProvider";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import Dashboard from "@/pages/dashboard";
import GSTInvoicePage from "@/pages/gst-invoice";
import LoginPage from "@/pages/login";
import DirectAuth from "@/pages/direct-auth";
import DashboardDirect from "@/pages/dashboard-direct";
import TestAuth from "@/pages/test-auth";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/login" component={DirectAuth} />
      <Route path="/old-login" component={LoginPage} />
      <Route path="/dashboard" component={DashboardDirect} />
      <Route path="/test-auth" component={TestAuth} />
      <Route path="/">
        <ProtectedRoute>
          <Dashboard />
        </ProtectedRoute>
      </Route>
      <Route path="/gst-invoice">
        <ProtectedRoute requirePermission="view_client_billing">
          <GSTInvoicePage />
        </ProtectedRoute>
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <SimpleAuthProvider>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </SimpleAuthProvider>
    </QueryClientProvider>
  );
}

export default App;

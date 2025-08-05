import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function DashboardDirect() {
  const [user, setUser] = useState<any>(null);
  const [authStatus, setAuthStatus] = useState("Checking...");

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const token = localStorage.getItem('auth-token');
    if (!token) {
      setAuthStatus("No token found");
      return;
    }

    try {
      const response = await fetch('/api/auth/me', {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const data = await response.json();
        setUser(data.user);
        setAuthStatus("Authenticated");
      } else {
        setAuthStatus("Authentication failed");
      }
    } catch (error) {
      setAuthStatus(`Error: ${error}`);
    }
  };

  const logout = () => {
    localStorage.removeItem('auth-token');
    localStorage.removeItem('user');
    window.location.href = '/login';
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-4xl mx-auto">
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>TAT Facility Management Dashboard</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <strong>Auth Status:</strong> {authStatus}
              </div>
              
              {user && (
                <div>
                  <strong>Logged in as:</strong> {user.username} ({user.role})
                  <br />
                  <strong>Permissions:</strong> {user.permissions?.length || 0} permissions
                </div>
              )}
              
              <Button onClick={logout} variant="outline">
                Logout
              </Button>
              
              <Button onClick={checkAuth}>
                Refresh Auth Status
              </Button>
            </div>
          </CardContent>
        </Card>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Client Enquiries</CardTitle>
            </CardHeader>
            <CardContent>
              <p>Manage client enquiries and requests</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>Service Partners</CardTitle>
            </CardHeader>
            <CardContent>
              <p>Manage service partner relationships</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>Active Clients</CardTitle>
            </CardHeader>
            <CardContent>
              <p>View and manage active client accounts</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
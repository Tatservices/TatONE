import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Lock } from "lucide-react";

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState("");

  const directLogin = async () => {
    setStatus("Logging in...");
    
    try {
      // Step 1: Login and get token
      const loginResponse = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      if (loginResponse.ok) {
        const loginData = await loginResponse.json();
        setStatus(`Login successful! Token: ${loginData.token?.substring(0, 10)}...`);
        
        // Step 2: Store token
        localStorage.setItem('auth-token', loginData.token);
        localStorage.setItem('user', JSON.stringify(loginData.user));
        
        // Step 3: Verify auth works
        const authResponse = await fetch('/api/auth/me', {
          headers: { 'Authorization': `Bearer ${loginData.token}` }
        });
        
        if (authResponse.ok) {
          setStatus("Authentication verified! Redirecting...");
          // Step 4: Force redirect
          setTimeout(() => {
            window.location.replace("/dashboard");
          }, 1000);
        } else {
          setStatus("Auth verification failed!");
        }
      } else {
        const error = await loginResponse.json();
        setStatus(`Login failed: ${error.message}`);
      }
    } catch (error) {
      setStatus(`Error: ${error}`);
    }
  };

  const goToDashboard = () => {
    window.location.replace("/dashboard");
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 px-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto w-12 h-12 bg-blue-600 rounded-lg flex items-center justify-center mb-4">
            <Lock className="w-6 h-6 text-white" />
          </div>
          <CardTitle className="text-2xl font-bold">TAT Facility Management</CardTitle>
          <CardDescription>Working Login System - Direct Authentication</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="username" className="text-sm font-medium">Username</label>
            <Input
              id="username"
              placeholder="Enter username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>
          
          <div className="space-y-2">
            <label htmlFor="password" className="text-sm font-medium">Password</label>
            <Input
              id="password"
              type="password"
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          
          <Button onClick={directLogin} className="w-full bg-blue-600 hover:bg-blue-700">
            🔧 Direct Login
          </Button>
          
          <Button onClick={goToDashboard} variant="outline" className="w-full">
            Go to Dashboard (bypass auth)
          </Button>
          
          {status && (
            <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded text-sm border border-blue-200 dark:border-blue-800">
              <strong>Status:</strong> {status}
            </div>
          )}
          
          <div className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
            <div className="text-sm text-gray-600 dark:text-gray-400 text-center">
              <p className="font-medium mb-2">Default Credentials:</p>
              <div className="space-y-1 text-xs">
                <p><strong>Admin:</strong> admin / TATAdmin@2025!</p>
                <p><strong>Manager:</strong> manager / TATAdmin@2025!</p>
                <p><strong>User:</strong> user / TATAdmin@2025!</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
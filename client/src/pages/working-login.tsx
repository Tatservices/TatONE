import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Lock } from "lucide-react";

export default function WorkingLoginPage() {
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
    <div className="min-h-screen flex items-center justify-center bg-gray-100 px-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto w-12 h-12 bg-blue-600 rounded-lg flex items-center justify-center mb-4">
            <Lock className="w-6 h-6 text-white" />
          </div>
          <CardTitle>Working Login System</CardTitle>
          <CardDescription>Direct authentication test</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Input
            placeholder="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
          <Input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          
          <Button onClick={directLogin} className="w-full">
            Direct Login
          </Button>
          
          <Button onClick={goToDashboard} variant="outline" className="w-full">
            Go to Dashboard (bypass auth)
          </Button>
          
          {status && (
            <div className="p-3 bg-gray-100 rounded text-sm">
              Status: {status}
            </div>
          )}
          
          <div className="text-xs text-gray-600 text-center">
            <p>Try: admin / TATAdmin@2025!</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, Lock, User } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

const loginSchema = z.object({
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [error, setError] = useState<string>("");

  // Test authentication function
  const testDirectAuth = async () => {
    try {
      console.log('Testing direct authentication...');
      
      // First clear any existing auth
      await fetch('/api/auth/clear-all', { method: 'POST' });
      
      // Try login
      const loginResponse = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'admin', password: 'TATAdmin@2025!' }),
        credentials: 'include'
      });
      
      console.log('Login response:', loginResponse.status);
      const loginData = await loginResponse.json();
      console.log('Login data:', loginData);
      
      // Test auth immediately
      const authResponse = await fetch('/api/auth/me', { credentials: 'include' });
      console.log('Auth response:', authResponse.status);
      const authData = await authResponse.json();
      console.log('Auth data:', authData);
      
      if (authResponse.ok) {
        alert('SUCCESS! Authentication working. Redirecting to dashboard...');
        window.location.href = '/';
      } else {
        alert('FAILED: Authentication not working. Check console for details.');
      }
    } catch (error) {
      console.error('Test failed:', error);
      alert('Test failed - check console');
    }
  };

  // Clear cookies on mount
  useEffect(() => {
    console.log('Login page loaded - clearing cookies');
  }, []);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  const loginMutation = useMutation({
    mutationFn: async (data: LoginForm) => {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(data),
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Login failed");
      }
      
      return response.json();
    },
    onSuccess: (data) => {
      console.log('Login successful, data:', data);
      
      toast({
        title: "Login Successful",
        description: `Welcome back, ${data.user.username}!`,
      });
      
      // Force a complete page reload to ensure proper authentication state
      window.location.href = "/";
    },
    onError: (error: Error) => {
      setError(error.message);
      toast({
        title: "Login Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onSubmit = async (data: LoginForm) => {
    setError("");
    
    // Add direct test functionality when using admin credentials
    if (data.username === 'admin' && data.password === 'TATAdmin@2025!') {
      try {
        console.log('Testing direct authentication for admin...');
        
        // Clear any existing sessions
        await fetch('/api/auth/clear-all', { method: 'POST' });
        
        // Try login directly
        const loginResponse = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
          credentials: 'include'
        });
        
        console.log('Direct login response:', loginResponse.status);
        const loginData = await loginResponse.json();
        console.log('Direct login data:', loginData);
        
        if (loginResponse.ok) {
          // Test auth immediately
          const authResponse = await fetch('/api/auth/me', { credentials: 'include' });
          console.log('Direct auth check:', authResponse.status);
          
          if (authResponse.ok) {
            const authData = await authResponse.json();
            console.log('Direct auth data:', authData);
            alert('SUCCESS! Direct authentication working. Dashboard should load...');
            // Force reload to dashboard
            window.location.href = '/';
            return;
          } else {
            alert('FAILED: Login succeeded but auth check failed. Cookie issue detected.');
            console.error('Auth check failed after successful login');
          }
        }
      } catch (error) {
        console.error('Direct test failed:', error);
        alert('Direct test failed - check console');
      }
    }
    
    // Fall back to normal login mutation
    loginMutation.mutate(data);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 px-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1 text-center">
          <div className="mx-auto w-12 h-12 bg-blue-600 dark:bg-blue-500 rounded-lg flex items-center justify-center mb-4">
            <Lock className="w-6 h-6 text-white" />
          </div>
          <CardTitle className="text-2xl font-bold">Welcome Back</CardTitle>
          <CardDescription>
            Sign in to TAT Facility Management System
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error && (
            <Alert variant="destructive" className="mb-4">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="username">Username</Label>
              <div className="relative">
                <User className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  id="username"
                  type="text"
                  placeholder="Enter your username"
                  className="pl-10"
                  {...register("username")}
                />
              </div>
              {errors.username && (
                <p className="text-sm text-red-600 dark:text-red-400">
                  {errors.username.message}
                </p>
              )}
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  id="password"
                  type="password"
                  placeholder="Enter your password"
                  className="pl-10"
                  {...register("password")}
                />
              </div>
              {errors.password && (
                <p className="text-sm text-red-600 dark:text-red-400">
                  {errors.password.message}
                </p>
              )}
            </div>
            
            <Button
              type="submit"
              className="w-full mb-2"
              disabled={loginMutation.isPending}
            >
              {loginMutation.isPending && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Sign In
            </Button>
            

          </form>
          
          <div className="mt-4">
            <Button 
              type="button" 
              variant="outline"
              className="w-full mb-4" 
              onClick={testDirectAuth}
            >
              🔧 Test Direct Auth
            </Button>
          </div>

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
import { createContext, useContext, ReactNode } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

interface User {
  id: string;
  username: string;
  role: string;
  permissions: string[];
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  logout: () => void;
  hasPermission: (permission: string) => boolean;
  hasRole: (role: string) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const queryClient = useQueryClient();

  const {
    data: authData,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: async () => {
      const token = localStorage.getItem('auth-token');
      console.log('AuthProvider checking token:', token ? token.substring(0, 10) + '...' : 'NO TOKEN');
      
      if (!token) {
        console.log('No token found, user not authenticated');
        throw new Error('No token found');
      }

      console.log('Making auth request with token...');
      const response = await fetch('/api/auth/me', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Cache-Control': 'no-cache'
        }
      });
      
      console.log('Auth response status:', response.status);
      
      if (!response.ok) {
        console.log('Token invalid, clearing localStorage');
        // Token invalid, clear localStorage
        localStorage.removeItem('auth-token');
        localStorage.removeItem('user');
        throw new Error('Not authenticated');
      }
      
      const data = await response.json();
      console.log('Auth successful, user data:', data.user?.username);
      return data;
    },
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: 0,
    gcTime: 0
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      const token = localStorage.getItem('auth-token');
      if (token) {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ token })
        });
      }
      
      // Clear localStorage
      localStorage.removeItem('auth-token');
      localStorage.removeItem('user');
      
      return { message: 'Logged out' };
    },
    onSuccess: () => {
      queryClient.clear();
      window.location.href = '/login';
    },
  });

  const user = authData?.user || null;
  const isAuthenticated = !!user && !isError;

  const hasPermission = (permission: string): boolean => {
    if (!user) return false;
    return user.permissions.includes(permission) || user.permissions.includes('system_admin');
  };

  const hasRole = (role: string): boolean => {
    if (!user) return false;
    return user.role === role;
  };

  const logout = () => {
    logoutMutation.mutate();
  };

  const value: AuthContextType = {
    user,
    isAuthenticated,
    isLoading,
    logout,
    hasPermission,
    hasRole,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
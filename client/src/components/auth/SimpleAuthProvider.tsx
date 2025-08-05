import { createContext, useContext, useState } from "react";

interface User {
  id: string;
  username: string;
  role: string;
  permissions: string[];
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function SimpleAuthProvider({ children }: { children: React.ReactNode }) {
  // Always authenticated - no login required
  const [user] = useState<User>({
    id: 'admin',
    username: 'admin',
    role: 'admin',
    permissions: ['system_admin']
  });
  const [isLoading] = useState(false);

  const logout = () => {
    // No logout functionality needed
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

// Alias for backward compatibility
export const useSimpleAuth = useAuth;
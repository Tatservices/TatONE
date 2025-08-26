import { useSimpleAuth } from "@/components/auth/SimpleAuthProvider";

// Hook to check if current user is admin
export function useIsAdmin() {
  const { user } = useSimpleAuth();
  return user?.role === 'admin' || user?.role === 'super_admin';
}

// Utility function to check admin permissions
export function isAdminUser(user: any) {
  return user?.role === 'admin' || user?.role === 'super_admin';
}
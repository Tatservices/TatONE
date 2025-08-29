import { useQuery } from "@tanstack/react-query";

export interface User {
  id: string;
  username: string;
  role: "admin" | "manager" | "user" | "super_admin";
  permissions: string[];
}

export function useAuth() {
  const { data: user, isLoading } = useQuery<User>({
    queryKey: ["/api/auth/me"],
    retry: false,
  });

  const isAuthenticated = !!user;

  // Permission checking functions
  const canExport = () => ["admin", "manager", "super_admin"].includes(user?.role || "");
  const canImport = () => ["admin", "manager", "user", "super_admin"].includes(user?.role || "");
  const canDelete = () => ["admin", "super_admin"].includes(user?.role || "");
  const canViewAudit = () => ["admin", "super_admin"].includes(user?.role || "");
  const canManageUsers = () => ["admin", "super_admin"].includes(user?.role || "");

  return {
    user,
    isLoading,
    isAuthenticated,
    canExport,
    canImport,
    canDelete,
    canViewAudit,
    canManageUsers,
  };
}
import { useAuth } from "./useAuth";

export interface UserPermissions {
  // Service Partners permissions
  view_service_partners: boolean;
  create_service_partners: boolean;
  edit_service_partners: boolean;
  delete_service_partners: boolean;
  
  // Admin permissions
  view_users: boolean;
  create_users: boolean;
  edit_users: boolean;
  delete_users: boolean;
  system_admin: boolean;
  
  // Other module permissions
  view_dashboard: boolean;
  view_enquiries: boolean;
  create_enquiries: boolean;
  edit_enquiries: boolean;
  delete_enquiries: boolean;
  view_active_clients: boolean;
  create_active_clients: boolean;
  edit_active_clients: boolean;
  delete_active_clients: boolean;
}

export function usePermissions() {
  const { user, isAuthenticated } = useAuth();

  const hasPermission = (permission: keyof UserPermissions): boolean => {
    if (!isAuthenticated || !user?.permissions) {
      return false;
    }
    
    return user.permissions.includes(permission);
  };

  const hasAnyPermission = (permissions: (keyof UserPermissions)[]): boolean => {
    return permissions.some(permission => hasPermission(permission));
  };

  const hasAllPermissions = (permissions: (keyof UserPermissions)[]): boolean => {
    return permissions.every(permission => hasPermission(permission));
  };

  const canViewServicePartners = hasPermission('view_service_partners');
  const canCreateServicePartners = hasPermission('create_service_partners');
  const canEditServicePartners = hasPermission('edit_service_partners');
  const canDeleteServicePartners = hasPermission('delete_service_partners');
  
  const isAdmin = hasPermission('system_admin');
  const isManager = user?.role === 'admin' || user?.role === 'manager';
  const isUser = user?.role === 'user';
  const canViewAudit = hasPermission('system_admin') || user?.role === 'admin';

  return {
    user,
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    canViewServicePartners,
    canCreateServicePartners,
    canEditServicePartners,
    canDeleteServicePartners,
    canViewAudit,
    isAdmin,
    isManager,
    isUser,
    userRole: user?.role || 'guest',
  };
}
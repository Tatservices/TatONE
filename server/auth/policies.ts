// Role-based access control policies for TatONE platform

type Role = "admin" | "manager" | "user" | "super_admin";

// Permission matrix
export const canImport = (role: Role): boolean => {
  return ["admin", "manager", "user", "super_admin"].includes(role);
};

export const canExport = (role: Role): boolean => {
  return ["admin", "manager", "super_admin"].includes(role);
};

export const canDelete = (role: Role): boolean => {
  return ["admin", "super_admin"].includes(role);
};

export const canViewAuditLog = (role: Role): boolean => {
  return ["admin", "super_admin"].includes(role);
};

export const canManageUsers = (role: Role): boolean => {
  return ["admin", "super_admin"].includes(role);
};

export const canViewClientBilling = (role: Role): boolean => {
  return ["admin", "manager", "super_admin"].includes(role);
};

export const canViewVendorBilling = (role: Role): boolean => {
  return ["admin", "manager", "super_admin"].includes(role);
};

// Get all permissions for a role
export const getRolePermissions = (role: Role) => {
  return {
    canImport: canImport(role),
    canExport: canExport(role),
    canDelete: canDelete(role),
    canViewAuditLog: canViewAuditLog(role),
    canManageUsers: canManageUsers(role),
    canViewClientBilling: canViewClientBilling(role),
    canViewVendorBilling: canViewVendorBilling(role),
  };
};
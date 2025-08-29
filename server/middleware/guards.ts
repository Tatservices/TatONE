// Role-based permission middleware guards

import type { Request, Response, NextFunction } from "express";
import { canImport, canExport, canDelete, canViewAuditLog, canManageUsers } from "../auth/policies";

// Extended request type with user
interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    username: string;
    role: "admin" | "manager" | "user" | "super_admin";
    permissions: string[];
  };
}

// Guard factory for role-based permissions
export const requireRoleFor = (permission: "import" | "export" | "delete" | "audit" | "users") => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const { role } = req.user;
    let hasPermission = false;

    switch (permission) {
      case "import":
        hasPermission = canImport(role);
        break;
      case "export":
        hasPermission = canExport(role);
        break;
      case "delete":
        hasPermission = canDelete(role);
        break;
      case "audit":
        hasPermission = canViewAuditLog(role);
        break;
      case "users":
        hasPermission = canManageUsers(role);
        break;
      default:
        hasPermission = false;
    }

    if (!hasPermission) {
      return res.status(403).json({ 
        error: "Forbidden", 
        message: `${role} role does not have permission to ${permission}`,
        requiredPermission: permission
      });
    }

    next();
  };
};

// Specific guards for common operations
export const requireImportPermission = requireRoleFor("import");
export const requireExportPermission = requireRoleFor("export");
export const requireDeletePermission = requireRoleFor("delete");
export const requireAuditPermission = requireRoleFor("audit");
export const requireUserManagementPermission = requireRoleFor("users");

// Admin-only guard
export const requireAdmin = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  if (!req.user) {
    return res.status(401).json({ error: "Authentication required" });
  }

  if (req.user.role !== "admin" && req.user.role !== "super_admin") {
    return res.status(403).json({ 
      error: "Forbidden", 
      message: "Admin access required",
      userRole: req.user.role
    });
  }

  next();
};
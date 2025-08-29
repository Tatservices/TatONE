import React from "react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Shield } from "lucide-react";

interface RoleBasedButtonProps {
  action: "export" | "import" | "delete" | "audit" | "users";
  children: React.ReactNode;
  className?: string;
  variant?: "default" | "destructive" | "outline" | "secondary" | "ghost" | "link";
  size?: "default" | "sm" | "lg" | "icon";
  onClick?: () => void;
  disabled?: boolean;
  "data-testid"?: string;
}

export function RoleBasedButton({ 
  action, 
  children, 
  className, 
  variant = "default", 
  size = "default",
  onClick,
  disabled = false,
  "data-testid": testId,
  ...props 
}: RoleBasedButtonProps) {
  const { canExport, canImport, canDelete, canViewAudit, canManageUsers, user } = useAuth();

  const hasPermission = () => {
    switch (action) {
      case "export":
        return canExport();
      case "import":
        return canImport();
      case "delete":
        return canDelete();
      case "audit":
        return canViewAudit();
      case "users":
        return canManageUsers();
      default:
        return false;
    }
  };

  const getPermissionMessage = () => {
    const roleRequired = {
      export: "Manager or Admin",
      import: "Any authenticated user",
      delete: "Admin only",
      audit: "Admin only",
      users: "Admin only"
    };
    
    return `${action.charAt(0).toUpperCase() + action.slice(1)} requires ${roleRequired[action]} access. Current role: ${user?.role || 'unknown'}`;
  };

  if (!hasPermission()) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="inline-block">
            <Button
              variant="outline"
              size={size}
              disabled={true}
              className={`opacity-50 cursor-not-allowed ${className}`}
              data-testid={testId}
              {...props}
            >
              <Shield className="h-4 w-4 mr-2" />
              {children}
            </Button>
          </div>
        </TooltipTrigger>
        <TooltipContent>
          <p className="text-xs">{getPermissionMessage()}</p>
        </TooltipContent>
      </Tooltip>
    );
  }

  return (
    <Button
      variant={variant}
      size={size}
      onClick={onClick}
      disabled={disabled}
      className={className}
      data-testid={testId}
      {...props}
    >
      {children}
    </Button>
  );
}
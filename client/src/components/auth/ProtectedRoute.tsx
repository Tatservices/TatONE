interface ProtectedRouteProps {
  children: React.ReactNode;
  requirePermission?: string;
}

export function ProtectedRoute({ children, requirePermission }: ProtectedRouteProps) {
  // Bypass authentication - allow direct access to dashboard
  return <>{children}</>;
}
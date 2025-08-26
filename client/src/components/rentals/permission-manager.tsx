import { useQuery } from "@tanstack/react-query";

interface PermissionManagerProps {
  children: React.ReactNode;
  booking: any;
  action: "edit" | "view";
}

export default function PermissionManager({ children, booking, action }: PermissionManagerProps) {
  const { data: user } = useQuery<any>({
    queryKey: ["/api/auth/me"],
  });

  const isAdmin = user?.role === "admin" || user?.role === "super_admin";
  const isCompleted = ["completed", "closed", "billing_pending"].includes(booking.status);

  // Non-admin users can only view (not edit) completed bookings
  if (!isAdmin && isCompleted && action === "edit") {
    return (
      <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
        <p className="text-yellow-800 text-sm">
          📋 <strong>View Only:</strong> This booking is completed. Only administrators can make changes to completed bookings.
        </p>
      </div>
    );
  }

  // Non-admin users can only view details after driver assignment
  if (!isAdmin && action === "edit" && 
      !["pending", "vendor_assigned", "driver_assigned"].includes(booking.status)) {
    return (
      <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <p className="text-blue-800 text-sm">
          👁️ <strong>View Only:</strong> You can view booking details but cannot edit after driver assignment.
        </p>
        <div className="mt-2 opacity-50 pointer-events-none">
          {children}
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
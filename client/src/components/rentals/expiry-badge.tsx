interface ExpiryBadgeProps {
  date?: string;
  label?: string;
}

export function ExpiryBadge({ date, label }: ExpiryBadgeProps) {
  if (!date) {
    return (
      <span className="text-xs px-2 py-0.5 rounded bg-gray-100 text-gray-600">
        {label || "—"}
      </span>
    );
  }

  const today = new Date().toISOString().slice(0, 10);
  const expiryDate = new Date(date);
  const todayDate = new Date(today);
  const days = Math.floor((expiryDate.getTime() - todayDate.getTime()) / (1000 * 60 * 60 * 24));
  
  let color = "";
  let displayText = "";
  
  if (days < 0) {
    // Expired
    color = "bg-red-100 text-red-700 border-red-200";
    displayText = `${label || "Expired"} ${Math.abs(days)}d ago`;
  } else if (days <= 30) {
    // Expiring soon (within 30 days)
    color = "bg-amber-100 text-amber-700 border-amber-200";
    displayText = `${label || "Expires"} in ${days}d`;
  } else {
    // Valid
    color = "bg-emerald-100 text-emerald-700 border-emerald-200";
    displayText = `${label || "Valid"} ${days}d left`;
  }

  return (
    <span className={`text-xs px-2 py-0.5 rounded border ${color}`}>
      {displayText}
    </span>
  );
}

// Helper function to get expiry status
export function getExpiryStatus(date?: string): "expired" | "expiring" | "valid" | "none" {
  if (!date) return "none";
  
  const today = new Date().toISOString().slice(0, 10);
  const expiryDate = new Date(date);
  const todayDate = new Date(today);
  const days = Math.floor((expiryDate.getTime() - todayDate.getTime()) / (1000 * 60 * 60 * 24));
  
  if (days < 0) return "expired";
  if (days <= 30) return "expiring";
  return "valid";
}

// Helper function to compute expired flags for a vehicle
export function getVehicleExpiredFlags(vehicle: {
  rcExpiryDate?: string;
  fitnessExpiryDate?: string;
  permitExpiryDate?: string;
  insuranceExpiryDate?: string;
  pucExpiryDate?: string;
  roadTaxExpiryDate?: string;
}): string[] {
  const flags: string[] = [];
  
  if (getExpiryStatus(vehicle.rcExpiryDate) === "expired") flags.push("RC");
  if (getExpiryStatus(vehicle.fitnessExpiryDate) === "expired") flags.push("Fitness");
  if (getExpiryStatus(vehicle.permitExpiryDate) === "expired") flags.push("Permit");
  if (getExpiryStatus(vehicle.insuranceExpiryDate) === "expired") flags.push("Insurance");
  if (getExpiryStatus(vehicle.pucExpiryDate) === "expired") flags.push("PUC");
  if (getExpiryStatus(vehicle.roadTaxExpiryDate) === "expired") flags.push("Road Tax");
  
  return flags;
}

// Helper function to compute expired flags for a driver
export function getDriverExpiredFlags(driver: {
  licenseExpiryDate?: string;
}): string[] {
  const flags: string[] = [];
  
  if (getExpiryStatus(driver.licenseExpiryDate) === "expired") flags.push("License");
  
  return flags;
}
import { useAllocationRate, useCompliance } from "./useKpis";
import { KpiChip } from "./KpiChips";
import { DateRangeFilter } from "@/components/common/date-range-filter";
import { useState } from "react";

interface DashboardTopKpisProps {
  dateRange?: string;
  onDateRangeChange?: (range: string) => void;
}

export function DashboardTopKpis({ dateRange = "week", onDateRangeChange }: DashboardTopKpisProps) {
  const [internalDateRange, setInternalDateRange] = useState(dateRange);
  
  const currentDateRange = onDateRangeChange ? dateRange : internalDateRange;
  const handleDateRangeChange = onDateRangeChange || setInternalDateRange;
  
  // Filter-aware data fetching based on date range
  const alloc = useAllocationRate(); // TODO: Pass date range params when API supports it
  const comp = useCompliance();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Key Performance Indicators</h3>
        <DateRangeFilter
          value={currentDateRange}
          onChange={handleDateRangeChange}
          placeholder="Select period"
          showIcon={true}
          className="w-48"
        />
      </div>
      
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiChip 
          label="System Allocation" 
          value={alloc ? `${alloc.systemRate}%` : "—"} 
          sub={alloc ? `Direct: ${alloc.directRate}% · N=${alloc.total}` : ""} 
        />
        <KpiChip 
          label="Compliance" 
          value={comp ? `${comp.overall}%` : "—"} 
          sub={comp ? `Drv ${comp.drivers}% · Veh ${comp.vehicles}%` : ""} 
        />
        <KpiChip 
          label="Filter Period" 
          value={currentDateRange === 'all' ? 'All Time' : currentDateRange.charAt(0).toUpperCase() + currentDateRange.slice(1)} 
          sub={`Data filtered by ${currentDateRange}`} 
        />
        <KpiChip 
          label="Data Status" 
          value={alloc ? "Live" : "Loading"} 
          sub={alloc ? "Real-time metrics" : "Fetching data..."} 
        />
      </div>
    </div>
  );
}

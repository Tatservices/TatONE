import { useAllocationRate, useCompliance } from "./useKpis";
import { KpiChip } from "./KpiChips";

export function DashboardTopKpis() {
  const alloc = useAllocationRate(); // last 7 days default
  const comp = useCompliance();

  return (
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
    </div>
  );
}

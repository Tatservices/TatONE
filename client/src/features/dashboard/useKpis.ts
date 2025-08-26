import { useEffect, useState } from "react";

export function useAllocationRate(range: {from?: string; to?: string} = {}) {
  const [data, setData] = useState<{systemRate:number; directRate:number; total:number} | null>(null);
  useEffect(() => {
    const params = new URLSearchParams();
    if (range.from) params.set("from", range.from);
    if (range.to) params.set("to", range.to);
    fetch(`/api/analytics/allocations?${params.toString()}`)
      .then(r=>r.json()).then(setData).catch(()=>setData(null));
  }, [range.from, range.to]);
  return data;
}

export function useCompliance() {
  const [data, setData] = useState<{overall:number; drivers:number; vehicles:number} | null>(null);
  useEffect(() => {
    fetch(`/api/analytics/compliance`)
      .then(r=>r.json()).then((j)=>setData({ overall:j.overall, drivers:j.drivers, vehicles:j.vehicles }))
      .catch(()=>setData(null));
  }, []);
  return data;
}

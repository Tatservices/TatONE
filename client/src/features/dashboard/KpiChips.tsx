import { Card } from "@/components/ui/card";

export function KpiChip({ label, value, sub }: { label:string; value:string; sub?:string }) {
  return (
    <Card className="p-3">
      <div className="text-xs opacity-60">{label}</div>
      <div className="text-2xl font-semibold leading-tight">{value}</div>
      {sub && <div className="text-xs opacity-60">{sub}</div>}
    </Card>
  );
}

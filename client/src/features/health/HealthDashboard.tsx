import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { apiFetch } from "@/lib/api";

type Check = { name: string; status: "ok" | "fail"; ms: number; error?: string };
type Report = { overall: "ok" | "degraded" | "fail"; elapsedMs: number; checks: Check[]; startedAt: string };

const color = (s: "ok" | "degraded" | "fail") =>
  s === "ok" ? "bg-emerald-100 text-emerald-800"
    : s === "degraded" ? "bg-amber-100 text-amber-800"
      : "bg-rose-100 text-rose-800";

export default function HealthDashboard() {
  const [data, setData] = useState<Report | null>(null);
  const [loading, setLoading] = useState(false);

  const run = async () => {
    setLoading(true);
    try {
      const response = await apiFetch("/api/health/full");
      setData(await response.json());
    } catch (error) {
      console.error("Health check failed:", error);
    } finally { 
      setLoading(false); 
    }
  };

  useEffect(() => { 
    run(); 
  }, []);

  const groups = useMemo(() => {
    if (!data) return {};
    const g: Record<string, Check[]> = {};
    for (const c of data.checks) {
      const key =
        c.name.startsWith("auth:") ? "Authentication" :
          c.name.startsWith("bookings:") || c.name.endsWith(":list") ? "Core Data" :
            c.name.startsWith("report:") ? "Reports" :
              c.name.startsWith("ai:") ? "AI" :
                c.name.startsWith("db:") ? "Database" : "Other";
      (g[key] ||= []).push(c);
    }
    return g;
  }, [data]);

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">System Health</h1>
          <p className="text-sm opacity-60">Quick pre-deployment check of critical system components</p>
        </div>
        <div className="flex items-center gap-3">
          <span className={`px-3 py-1 rounded ${color(data?.overall || "fail")}`}>
            {data?.overall?.toUpperCase() || "…"}
          </span>
          <Button variant="outline" onClick={run} disabled={loading}>
            {loading ? "Running…" : "Run checks"}
          </Button>
        </div>
      </div>

      {data && (
        <>
          <div className="text-sm text-muted-foreground">
            Total check time: {data.elapsedMs}ms • Started: {new Date(data.startedAt).toLocaleTimeString()}
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {Object.entries(groups).map(([title, checks]) => (
              <Card key={title} className="border-0 shadow-sm">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="font-medium">{title}</div>
                    <div className="text-xs opacity-60">
                      {checks.length} check{checks.length !== 1 ? 's' : ''}
                    </div>
                  </div>
                  <div className="space-y-2">
                    {checks.map(c => (
                      <div key={c.name} className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-2">
                          <span className={`inline-block w-2 h-2 rounded-full ${c.status === "ok" ? "bg-emerald-500" : "bg-rose-500"}`} />
                          <span>{c.name}</span>
                        </div>
                        <div className="text-xs opacity-70">{c.ms}ms</div>
                      </div>
                    ))}
                  </div>
                  {checks.some(c => c.error) && (
                    <details className="mt-3">
                      <summary className="text-xs cursor-pointer text-red-600">View Errors</summary>
                      <ul className="text-xs mt-2 space-y-1 bg-red-50 p-2 rounded">
                        {checks.filter(c => c.error).map(c => (
                          <li key={c.name}>
                            <span className="font-mono text-red-800">{c.name}</span>: {c.error}
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}

      {!data && (
        <div className="text-center py-8">
          <div className="text-sm opacity-70">No health data available. Click "Run checks" to start.</div>
        </div>
      )}
    </div>
  );
}
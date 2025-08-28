import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { PieChart, Loader2 } from "lucide-react";
import { useEffect, useRef } from "react";

// Chart.js types will be handled by dynamic import

export default function ServiceDistributionChart() {
  const chartRef = useRef<HTMLCanvasElement>(null);
  const chartInstanceRef = useRef<any>(null);

  const { data: chartData, isLoading } = useQuery({
    queryKey: ["/api/analytics/service-distribution"],
    staleTime: 5 * 60 * 1000, // 5 minutes cache
  });

  useEffect(() => {
    if (!chartData || !chartRef.current) return;

    // Import Chart.js dynamically
    import('chart.js/auto').then((Chart) => {
      // Destroy existing chart if it exists
      if (chartInstanceRef.current) {
        chartInstanceRef.current.destroy();
      }

      const ctx = chartRef.current!.getContext('2d')!;
      
      chartInstanceRef.current = new Chart.default(ctx, {
        type: 'doughnut',
        data: chartData as any,
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: 'bottom',
              labels: {
                usePointStyle: true,
                padding: 20
              }
            }
          }
        }
      });
    });

    return () => {
      if (chartInstanceRef.current) {
        chartInstanceRef.current.destroy();
      }
    };
  }, [chartData]);

  if (isLoading) {
    return (
      <Card className="rounded-2xl shadow-md bg-white" data-testid="card-service-distribution">
        <CardContent className="p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Service Distribution</h3>
          <div className="h-64 flex items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="rounded-2xl shadow-md bg-white" data-testid="card-service-distribution">
      <CardContent className="p-6">
        <div className="flex items-center gap-2 mb-4">
          <PieChart className="h-5 w-5 text-blue-500" />
          <h3 className="text-lg font-medium text-gray-900">Service Distribution</h3>
        </div>
        <div className="h-64">
          <canvas ref={chartRef}></canvas>
        </div>
      </CardContent>
    </Card>
  );
}
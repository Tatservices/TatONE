import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { TrendingUp, Users, FileText, DollarSign } from "lucide-react";
import { DashboardCardSkeleton } from "@/components/ui/skeleton";

interface MetricsData {
  totalRevenue: string;
  serviceCompletion: string;
  clientSatisfaction: string;
  avgResponseTime: string;
  revenueGrowth: string;
}

export default function RealTimeMetrics() {
  const { data: metrics, isLoading } = useQuery<MetricsData>({
    queryKey: ["/api/analytics/metrics"],
    refetchInterval: 30000, // Auto-refresh every 30 seconds
    staleTime: 10 * 1000, // Consider data stale after 10 seconds
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {[1,2,3,4].map(i => (
          <DashboardCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  const metricsData = [
    {
      title: "Total Revenue",
      value: `₹${parseFloat(metrics?.totalRevenue || '0').toLocaleString()}`,
      bgColor: "bg-green-100",
      textColor: "text-green-600",
      icon: DollarSign,
      trend: metrics?.revenueGrowth
    },
    {
      title: "Service Completion",
      value: metrics?.serviceCompletion || '0%',
      bgColor: "bg-purple-100",
      textColor: "text-purple-600",
      icon: FileText
    },
    {
      title: "Client Satisfaction",
      value: metrics?.clientSatisfaction || '0%',
      bgColor: "bg-blue-100",
      textColor: "text-blue-600",
      icon: Users
    },
    {
      title: "Avg Response Time",
      value: metrics?.avgResponseTime || '0h',
      bgColor: "bg-yellow-100",
      textColor: "text-yellow-600",
      icon: TrendingUp
    }
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
      {metricsData.map((metric, index) => (
        <Card key={index} className="shadow-lg rounded-2xl border-none bg-white" data-testid={`card-metric-${metric.title.toLowerCase().replace(/\s+/g, '-')}`}>
          <CardContent className="flex items-center gap-4 p-6">
            <div className={`p-3 rounded-full ${metric.bgColor}`}>
              <metric.icon size={24} className={metric.textColor} />
            </div>
            <div className="flex-1">
              <p className="text-gray-500 text-sm">{metric.title}</p>
              <h2 className={`text-xl font-semibold ${metric.textColor}`}>
                {metric.value}
              </h2>
              {metric.trend && (
                <p className="text-xs text-green-600 mt-1">
                  {metric.trend} growth
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
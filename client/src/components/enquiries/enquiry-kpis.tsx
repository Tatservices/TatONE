import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Enquiry } from "@shared/schema";
import { 
  FileText, 
  CheckCircle, 
  Phone, 
  TrendingUp, 
  Users, 
  Target,
  Calendar,
  ArrowUpRight,
  ArrowDownRight
} from "lucide-react";
import { useMemo } from "react";
import { motion } from "framer-motion";
import { DashboardCardSkeleton } from "@/components/ui/skeleton";

export default function EnquiryKPIs() {
  const { data: enquiries = [], isLoading } = useQuery<Enquiry[]>({
    queryKey: ["/api/enquiries"],
    queryFn: async () => {
      const response = await fetch("/api/enquiries");
      if (!response.ok) throw new Error("Failed to fetch enquiries");
      return response.json();
    },
  });

  const kpis = useMemo(() => {
    if (!enquiries.length) {
      return {
        totalReceived: 0,
        converted: 0,
        followedUp: 0,
        conversionRate: 0,
        followUpRate: 0,
        recentTrend: 0
      };
    }

    const totalReceived = enquiries.length;
    const converted = enquiries.filter(e => e.status === 'converted').length;
    const followedUp = enquiries.filter(e => 
      e.status === 'in_progress' || 
      e.status === 'converted' || 
      e.status === 'quoted'
    ).length;
    
    const conversionRate = totalReceived > 0 ? (converted / totalReceived) * 100 : 0;
    const followUpRate = totalReceived > 0 ? (followedUp / totalReceived) * 100 : 0;

    // Calculate trend based on recent enquiries (last 30 days vs previous 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const sixtyDaysAgo = new Date();
    sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60);

    const recentEnquiries = enquiries.filter(e => 
      new Date(e.createdAt || '') >= thirtyDaysAgo
    ).length;
    const previousEnquiries = enquiries.filter(e => {
      const date = new Date(e.createdAt || '');
      return date >= sixtyDaysAgo && date < thirtyDaysAgo;
    }).length;

    const recentTrend = previousEnquiries > 0 
      ? ((recentEnquiries - previousEnquiries) / previousEnquiries) * 100 
      : 0;

    return {
      totalReceived,
      converted,
      followedUp,
      conversionRate: Math.round(conversionRate * 10) / 10,
      followUpRate: Math.round(followUpRate * 10) / 10,
      recentTrend: Math.round(recentTrend * 10) / 10
    };
  }, [enquiries]);

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
        {[1,2,3,4].map(i => (
          <DashboardCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  const kpiData = [
    { 
      title: "Total Enquiries", 
      value: kpis.totalReceived, 
      bgColor: "bg-blue-100", 
      textColor: "text-blue-600", 
      icon: FileText,
      trend: kpis.recentTrend,
      cardBg: "bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20",
      border: "border-blue-200 dark:border-blue-800"
    },
    { 
      title: "Converted", 
      value: kpis.converted, 
      bgColor: "bg-green-100", 
      textColor: "text-green-600", 
      icon: CheckCircle,
      badge: `${kpis.conversionRate}% conversion rate`,
      cardBg: "bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20",
      border: "border-green-200 dark:border-green-800"
    },
    { 
      title: "Followed Up", 
      value: kpis.followedUp, 
      bgColor: "bg-yellow-100", 
      textColor: "text-yellow-600", 
      icon: Phone,
      badge: `${kpis.followUpRate}% follow-up rate`,
      cardBg: "bg-gradient-to-br from-yellow-50 to-yellow-100 dark:from-yellow-900/20 dark:to-yellow-800/20",
      border: "border-yellow-200 dark:border-yellow-800"
    },
    { 
      title: "Lead-to-Client Ratio", 
      value: `${kpis.conversionRate}%`, 
      bgColor: "bg-purple-100", 
      textColor: "text-purple-600", 
      icon: Target,
      description: `${kpis.converted} of ${kpis.totalReceived} leads converted`,
      cardBg: "bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20",
      border: "border-purple-200 dark:border-purple-800"
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6" data-testid="enquiry-kpi-cards">
      {kpiData.map((kpi, index) => (
        <motion.div 
          key={index} 
          initial={{ opacity: 0, y: 20 }} 
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.1 }}
          className="w-full"
        >
          <Card className={`shadow-lg rounded-2xl border-none ${kpi.cardBg} hover:shadow-xl transition-all duration-300`}>
            <CardContent className="flex items-center gap-4 p-6">
              <div className={`p-3 rounded-full ${kpi.bgColor}`}>
                <kpi.icon className={`h-6 w-6 ${kpi.textColor}`} />
              </div>
              <div className="flex-1">
                <p className="text-gray-500 text-xs font-medium">{kpi.title}</p>
                <h2 className="text-2xl font-bold text-gray-800">{kpi.value}</h2>
                {kpi.trend !== undefined && (
                  <div className="flex items-center gap-1 mt-1">
                    {kpi.trend > 0 ? (
                      <ArrowUpRight className="h-4 w-4 text-green-600" />
                    ) : (
                      <ArrowDownRight className="h-4 w-4 text-red-600" />
                    )}
                    <span className={`text-sm ${kpi.trend > 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {Math.abs(kpi.trend)}% vs last month
                    </span>
                  </div>
                )}
                {kpi.badge && (
                  <div className="mt-1">
                    <Badge variant="secondary" className="text-xs">
                      {kpi.badge}
                    </Badge>
                  </div>
                )}
                {kpi.description && (
                  <div className="text-sm text-gray-600 mt-1">
                    {kpi.description}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      ))}
    </div>
  );
}
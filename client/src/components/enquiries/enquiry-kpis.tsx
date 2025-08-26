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
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardHeader className="pb-3">
              <div className="h-4 bg-gray-200 rounded w-3/4"></div>
            </CardHeader>
            <CardContent>
              <div className="h-8 bg-gray-200 rounded w-1/2 mb-2"></div>
              <div className="h-4 bg-gray-200 rounded w-full"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
      {/* Total Enquiries Received */}
      <Card className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 border-blue-200 dark:border-blue-800">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium text-blue-700 dark:text-blue-300 flex items-center gap-2">
            <FileText className="h-4 w-4" />
            Total Enquiries
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-blue-900 dark:text-blue-100">
            {kpis.totalReceived}
          </div>
          <div className="flex items-center gap-1 mt-1">
            {kpis.recentTrend > 0 ? (
              <ArrowUpRight className="h-4 w-4 text-green-600" />
            ) : (
              <ArrowDownRight className="h-4 w-4 text-red-600" />
            )}
            <span className={`text-sm ${kpis.recentTrend > 0 ? 'text-green-600' : 'text-red-600'}`}>
              {Math.abs(kpis.recentTrend)}% vs last month
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Converted Enquiries */}
      <Card className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20 border-green-200 dark:border-green-800">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium text-green-700 dark:text-green-300 flex items-center gap-2">
            <CheckCircle className="h-4 w-4" />
            Converted
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-green-900 dark:text-green-100">
            {kpis.converted}
          </div>
          <div className="flex items-center gap-2 mt-1">
            <Badge variant="secondary" className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
              {kpis.conversionRate}% conversion rate
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Followed Up Enquiries */}
      <Card className="bg-gradient-to-br from-yellow-50 to-yellow-100 dark:from-yellow-900/20 dark:to-yellow-800/20 border-yellow-200 dark:border-yellow-800">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium text-yellow-700 dark:text-yellow-300 flex items-center gap-2">
            <Phone className="h-4 w-4" />
            Followed Up
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-yellow-900 dark:text-yellow-100">
            {kpis.followedUp}
          </div>
          <div className="flex items-center gap-2 mt-1">
            <Badge variant="secondary" className="bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200">
              {kpis.followUpRate}% follow-up rate
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Lead Conversion Ratio */}
      <Card className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20 border-purple-200 dark:border-purple-800">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium text-purple-700 dark:text-purple-300 flex items-center gap-2">
            <Target className="h-4 w-4" />
            Lead-to-Client Ratio
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-purple-900 dark:text-purple-100">
            {kpis.conversionRate}%
          </div>
          <div className="text-sm text-purple-600 dark:text-purple-400 mt-1">
            {kpis.converted} of {kpis.totalReceived} leads converted
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
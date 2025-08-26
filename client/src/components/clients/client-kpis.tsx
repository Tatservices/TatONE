import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ActiveClient } from "@shared/schema";
import { 
  Users, 
  TrendingUp, 
  DollarSign, 
  Crown, 
  Minus,
  Building,
  Calculator,
  BarChart3
} from "lucide-react";
import { useMemo } from "react";

interface ClientBilling {
  id: string;
  clientId: string;
  companyName: string;
  totalAmount: number;
  billingCycle: string;
  lastBillDate: string;
}

export default function ClientKPIs() {
  const { data: clients = [], isLoading: clientsLoading } = useQuery<ActiveClient[]>({
    queryKey: ["/api/active-clients"],
    queryFn: async () => {
      const response = await fetch("/api/active-clients");
      if (!response.ok) throw new Error("Failed to fetch active clients");
      return response.json();
    },
  });

  const { data: billingData = [], isLoading: billingLoading } = useQuery<ClientBilling[]>({
    queryKey: ["/api/client-billing"],
    queryFn: async () => {
      const response = await fetch("/api/client-billing");
      if (!response.ok) throw new Error("Failed to fetch billing data");
      return response.json();
    },
  });

  const kpis = useMemo(() => {
    if (!clients.length) {
      return {
        totalClients: 0,
        businessProvidingClients: 0,
        mostBilledClient: null,
        leastBilledClient: null,
        averageBilling: 0,
        businessProvidingPercentage: 0
      };
    }

    const totalClients = clients.length;
    
    // Create a map of client billing totals
    const clientBillingMap = new Map<string, number>();
    billingData.forEach(bill => {
      const currentTotal = clientBillingMap.get(bill.clientId) || 0;
      clientBillingMap.set(bill.clientId, currentTotal + bill.totalAmount);
    });

    // Count clients providing business (have billing records)
    const businessProvidingClients = clientBillingMap.size;
    const businessProvidingPercentage = totalClients > 0 
      ? (businessProvidingClients / totalClients) * 100 
      : 0;

    // Find most and least billed clients
    let mostBilledClient: (ActiveClient & { billingAmount: number }) | null = null;
    let leastBilledClient: (ActiveClient & { billingAmount: number }) | null = null;
    let maxBilling = 0;
    let minBilling = Infinity;
    let totalBilling = 0;

    clientBillingMap.forEach((amount, clientId) => {
      const client = clients.find(c => c.clientId === clientId);
      if (client) {
        totalBilling += amount;
        
        if (amount > maxBilling) {
          maxBilling = amount;
          mostBilledClient = { ...client, billingAmount: amount };
        }
        
        if (amount < minBilling) {
          minBilling = amount;
          leastBilledClient = { ...client, billingAmount: amount };
        }
      }
    });

    const averageBilling = businessProvidingClients > 0 
      ? totalBilling / businessProvidingClients 
      : 0;

    return {
      totalClients,
      businessProvidingClients,
      mostBilledClient: mostBilledClient as (ActiveClient & { billingAmount: number }) | null,
      leastBilledClient: leastBilledClient as (ActiveClient & { billingAmount: number }) | null,
      averageBilling: Math.round(averageBilling * 100) / 100,
      businessProvidingPercentage: Math.round(businessProvidingPercentage * 10) / 10
    };
  }, [clients, billingData]);

  if (clientsLoading || billingLoading) {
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
    <div className="space-y-6 mb-6">
      {/* Primary KPIs Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Total Clients */}
        <Card className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 border-blue-200 dark:border-blue-800">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-blue-700 dark:text-blue-300 flex items-center gap-2">
              <Users className="h-4 w-4" />
              Total Active Clients
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-900 dark:text-blue-100">
              {kpis.totalClients}
            </div>
            <div className="text-sm text-blue-600 dark:text-blue-400 mt-1">
              Registered clients
            </div>
          </CardContent>
        </Card>

        {/* Business Providing Clients */}
        <Card className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20 border-green-200 dark:border-green-800">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-green-700 dark:text-green-300 flex items-center gap-2">
              <Building className="h-4 w-4" />
              Business Providing
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-900 dark:text-green-100">
              {kpis.businessProvidingClients}
            </div>
            <div className="flex items-center gap-2 mt-1">
              <Badge variant="secondary" className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                {kpis.businessProvidingPercentage}% of clients
              </Badge>
            </div>
          </CardContent>
        </Card>

        {/* Average Billing */}
        <Card className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20 border-purple-200 dark:border-purple-800">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-purple-700 dark:text-purple-300 flex items-center gap-2">
              <Calculator className="h-4 w-4" />
              Average Billing
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-900 dark:text-purple-100">
              ₹{kpis.averageBilling.toLocaleString('en-IN')}
            </div>
            <div className="text-sm text-purple-600 dark:text-purple-400 mt-1">
              Per client average
            </div>
          </CardContent>
        </Card>

        {/* Billing Analytics */}
        <Card className="bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-900/20 dark:to-orange-800/20 border-orange-200 dark:border-orange-800">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-orange-700 dark:text-orange-300 flex items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              Billing Insights
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-lg font-bold text-orange-900 dark:text-orange-100">
              Revenue Active
            </div>
            <div className="text-sm text-orange-600 dark:text-orange-400 mt-1">
              {kpis.businessProvidingClients} generating revenue
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Billing Insights Row */}
      {(kpis.mostBilledClient || kpis.leastBilledClient) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Highest Billing Client */}
          {kpis.mostBilledClient && (
            <Card className="bg-gradient-to-br from-emerald-50 to-emerald-100 dark:from-emerald-900/20 dark:to-emerald-800/20 border-emerald-200 dark:border-emerald-800">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
                  <Crown className="h-4 w-4" />
                  Highest Billed Client
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-lg font-bold text-emerald-900 dark:text-emerald-100">
                  {kpis.mostBilledClient!.companyName}
                </div>
                <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-300 mt-1">
                  ₹{kpis.mostBilledClient!.billingAmount.toLocaleString('en-IN')}
                </div>
                <div className="text-sm text-emerald-600 dark:text-emerald-400 mt-1">
                  Total billing amount
                </div>
              </CardContent>
            </Card>
          )}

          {/* Lowest Billing Client */}
          {kpis.leastBilledClient && (
            <Card className="bg-gradient-to-br from-amber-50 to-amber-100 dark:from-amber-900/20 dark:to-amber-800/20 border-amber-200 dark:border-amber-800">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-amber-700 dark:text-amber-300 flex items-center gap-2">
                  <Minus className="h-4 w-4" />
                  Lowest Billed Client
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-lg font-bold text-amber-900 dark:text-amber-100">
                  {kpis.leastBilledClient!.companyName}
                </div>
                <div className="text-2xl font-bold text-amber-700 dark:text-amber-300 mt-1">
                  ₹{kpis.leastBilledClient!.billingAmount.toLocaleString('en-IN')}
                </div>
                <div className="text-sm text-amber-600 dark:text-amber-400 mt-1">
                  Total billing amount
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
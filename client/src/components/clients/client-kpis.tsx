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
import { motion } from "framer-motion";
import { DashboardCardSkeleton } from "@/components/ui/skeleton";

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
        {[1,2,3,4].map(i => (
          <DashboardCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  const primaryKpiData = [
    { 
      title: "Total Active Clients", 
      value: kpis.totalClients, 
      bgColor: "bg-blue-100", 
      textColor: "text-blue-600", 
      icon: Users,
      description: "Registered clients"
    },
    { 
      title: "Business Providing", 
      value: kpis.businessProvidingClients, 
      bgColor: "bg-green-100", 
      textColor: "text-green-600", 
      icon: Building,
      badge: `${kpis.businessProvidingPercentage}% of clients`
    },
    { 
      title: "Average Billing", 
      value: `₹${kpis.averageBilling.toLocaleString('en-IN')}`, 
      bgColor: "bg-purple-100", 
      textColor: "text-purple-600", 
      icon: Calculator,
      description: "Per client average"
    },
    { 
      title: "Revenue Active", 
      value: kpis.businessProvidingClients, 
      bgColor: "bg-orange-100", 
      textColor: "text-orange-600", 
      icon: BarChart3,
      description: "Clients generating revenue"
    }
  ];

  return (
    <div className="space-y-6 mb-6">
      {/* Primary KPIs Row with Animation */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6" data-testid="client-primary-kpi-cards">
        {primaryKpiData.map((kpi, index) => (
          <motion.div 
            key={index} 
            initial={{ opacity: 0, y: 20 }} 
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="w-full"
          >
            <Card className="shadow-lg rounded-2xl border-none bg-white hover:shadow-xl transition-all duration-300">
              <CardContent className="flex items-center gap-4 p-6">
                <div className={`p-3 rounded-full ${kpi.bgColor}`}>
                  <kpi.icon className={`h-6 w-6 ${kpi.textColor}`} />
                </div>
                <div className="flex-1">
                  <p className="text-gray-500 text-xs font-medium">{kpi.title}</p>
                  <h2 className="text-2xl font-bold text-gray-800">{kpi.value}</h2>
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


      {/* Billing Insights Row with Animation */}
      {(kpis.mostBilledClient || kpis.leastBilledClient) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Highest Billing Client */}
          {kpis.mostBilledClient && (
            <motion.div 
              initial={{ opacity: 0, x: -20 }} 
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 }}
              className="w-full"
            >
              <Card className="shadow-lg rounded-2xl border-none bg-gradient-to-br from-emerald-50 to-emerald-100 hover:shadow-xl transition-all duration-300">
                <CardContent className="flex items-center gap-4 p-6">
                  <div className="p-3 rounded-full bg-emerald-100">
                    <Crown className="h-6 w-6 text-emerald-600" />
                  </div>
                  <div className="flex-1">
                    <p className="text-gray-500 text-xs font-medium">Highest Billed Client</p>
                    <h3 className="text-lg font-bold text-gray-800 truncate">{kpis.mostBilledClient.companyName}</h3>
                    <div className="text-xl font-bold text-emerald-700 mt-1">
                      ₹{kpis.mostBilledClient.billingAmount.toLocaleString('en-IN')}
                    </div>
                    <div className="text-sm text-gray-600 mt-1">Total billing amount</div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Lowest Billing Client */}
          {kpis.leastBilledClient && (
            <motion.div 
              initial={{ opacity: 0, x: 20 }} 
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.5 }}
              className="w-full"
            >
              <Card className="shadow-lg rounded-2xl border-none bg-gradient-to-br from-amber-50 to-amber-100 hover:shadow-xl transition-all duration-300">
                <CardContent className="flex items-center gap-4 p-6">
                  <div className="p-3 rounded-full bg-amber-100">
                    <Minus className="h-6 w-6 text-amber-600" />
                  </div>
                  <div className="flex-1">
                    <p className="text-gray-500 text-xs font-medium">Lowest Billed Client</p>
                    <h3 className="text-lg font-bold text-gray-800 truncate">{kpis.leastBilledClient.companyName}</h3>
                    <div className="text-xl font-bold text-amber-700 mt-1">
                      ₹{kpis.leastBilledClient.billingAmount.toLocaleString('en-IN')}
                    </div>
                    <div className="text-sm text-gray-600 mt-1">Total billing amount</div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </div>
      )}
    </div>
  );
}
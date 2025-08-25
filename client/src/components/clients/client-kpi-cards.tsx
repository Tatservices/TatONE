import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { ActiveClient } from "@shared/schema";

export default function ClientKPICards() {
  const { data: clients } = useQuery<ActiveClient[]>({
    queryKey: ["/api/active-clients"],
    queryFn: async () => {
      const response = await fetch("/api/active-clients");
      if (!response.ok) throw new Error("Failed to fetch active clients");
      return response.json();
    },
  });

  const totalClients = clients?.length || 0;
  const agreementSigned = clients?.filter(c => c.agreementSigned)?.length || 0;
  const gstVerified = clients?.filter(c => c.gstVerified)?.length || 0;
  const pendingClients = clients?.filter(c => !c.agreementSigned || !c.gstVerified)?.length || 0;

  const kpiData = [
    {
      title: "Total Clients",
      value: totalClients,
      bgColor: "bg-blue-100",
      textColor: "text-blue-600",
      icon: "people"
    },
    {
      title: "Agreement Signed",
      value: agreementSigned,
      bgColor: "bg-green-100", 
      textColor: "text-green-600",
      icon: "assignment_turned_in"
    },
    {
      title: "GST Verified",
      value: gstVerified,
      bgColor: "bg-purple-100",
      textColor: "text-purple-600", 
      icon: "verified"
    },
    {
      title: "Pending Setup",
      value: pendingClients,
      bgColor: "bg-orange-100",
      textColor: "text-orange-600",
      icon: "pending_actions"
    }
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6" data-testid="client-kpi-cards">
      {kpiData.map((kpi, index) => (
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
                <span className={`material-icons ${kpi.textColor}`}>{kpi.icon}</span>
              </div>
              <div>
                <p className="text-gray-500 text-sm font-medium">{kpi.title}</p>
                <h2 className="text-2xl font-bold text-gray-800">{kpi.value}</h2>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      ))}
    </div>
  );
}
import { useState, useEffect, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { 
  AlertTriangle, 
  Clock, 
  Car, 
  User, 
  Receipt, 
  CheckCircle, 
  XCircle, 
  Timer, 
  AlertCircle,
  Bell,
  Zap
} from "lucide-react";
import { CarRental } from "@shared/schema";

interface SLACategory {
  type: "pickup_delay" | "trip_overdue" | "billing_delay" | "vendor_assignment";
  title: string;
  description: string;
  icon: any;
  color: string;
  alertLevel: "at_risk" | "breached";
}

interface SLAMetrics {
  totalBookings: number;
  onTrack: number;
  atRisk: number;
  breached: number;
  averageResponseTime: number;
  slaCompliance: number;
}

export default function SLAMonitoringDashboard() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [autoRefresh, setAutoRefresh] = useState(true);

  // Fetch all bookings for SLA analysis
  const { data: allBookings = [], isLoading } = useQuery<CarRental[]>({
    queryKey: ["/api/car-rentals"],
    refetchInterval: autoRefresh ? 30000 : false, // Auto-refresh every 30 seconds
  });

  // Auto-trigger SLA breach notifications
  const notifyBreachMutation = useMutation({
    mutationFn: async (bookingIds: string[]) => {
      const response = await apiRequest("POST", "/api/car-rentals/sla-breach-notify", {
        bookingIds
      });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "SLA Breach Notifications Sent",
        description: "Admin and vendor notifications have been dispatched",
      });
    }
  });

  // Calculate SLA status for a booking
  const calculateSLAStatus = (booking: CarRental) => {
    if (!booking.createdAt || !booking.slaHours) {
      return { status: "unknown", severity: 0, timeRemaining: 0, percentage: 0 };
    }

    const createdTime = new Date(booking.createdAt).getTime();
    const currentTime = Date.now();
    const slaTimeLimit = booking.slaHours * 60 * 60 * 1000; // Convert to milliseconds
    const elapsedTime = currentTime - createdTime;
    const timeRemaining = slaTimeLimit - elapsedTime;
    const percentage = Math.max(0, (timeRemaining / slaTimeLimit) * 100);

    // Check if booking is completed
    if (["closed", "billing_pending"].includes(booking.status)) {
      return {
        status: "completed",
        severity: 0,
        timeRemaining: timeRemaining,
        percentage: 100
      };
    }

    // Determine SLA status based on remaining time
    if (timeRemaining <= 0) {
      return {
        status: "breached",
        severity: 4,
        timeRemaining: Math.abs(timeRemaining),
        percentage: 0
      };
    } else if (percentage <= 10) {
      return {
        status: "critical",
        severity: 3,
        timeRemaining: timeRemaining,
        percentage: percentage
      };
    } else if (percentage <= 30) {
      return {
        status: "at_risk",
        severity: 2,
        timeRemaining: timeRemaining,
        percentage: percentage
      };
    } else {
      return {
        status: "on_track",
        severity: 1,
        timeRemaining: timeRemaining,
        percentage: percentage
      };
    }
  };

  // Categorize SLA issues
  const categorizeBookings = useMemo(() => {
    const categories = {
      pickup_delay: [] as CarRental[],
      trip_overdue: [] as CarRental[],
      billing_delay: [] as CarRental[],
      vendor_assignment: [] as CarRental[]
    };

    allBookings.forEach(booking => {
      const slaStatus = calculateSLAStatus(booking);
      
      if (slaStatus.severity >= 2) { // At risk or breached
        if (booking.status === "pending") {
          categories.vendor_assignment.push(booking);
        } else if (["vendor_assigned", "driver_assigned"].includes(booking.status)) {
          categories.pickup_delay.push(booking);
        } else if (booking.status === "in_progress") {
          categories.trip_overdue.push(booking);
        } else if (["completed", "feedback_pending"].includes(booking.status)) {
          categories.billing_delay.push(booking);
        }
      }
    });

    return categories;
  }, [allBookings]);

  // Calculate overall SLA metrics
  const slaMetrics = useMemo((): SLAMetrics => {
    const metrics = allBookings.reduce((acc, booking) => {
      const slaStatus = calculateSLAStatus(booking);
      
      acc.totalBookings++;
      
      switch (slaStatus.status) {
        case "on_track":
        case "completed":
          acc.onTrack++;
          break;
        case "at_risk":
          acc.atRisk++;
          break;
        case "critical":
        case "breached":
          acc.breached++;
          break;
      }
      
      return acc;
    }, {
      totalBookings: 0,
      onTrack: 0,
      atRisk: 0,
      breached: 0,
      averageResponseTime: 0,
      slaCompliance: 0
    });

    // Calculate compliance percentage
    metrics.slaCompliance = metrics.totalBookings > 0 
      ? ((metrics.onTrack / metrics.totalBookings) * 100) 
      : 100;

    return metrics;
  }, [allBookings]);

  // Get status badge configuration
  const getStatusBadge = (status: string, severity: number) => {
    const configs = {
      on_track: {
        color: "bg-green-100 text-green-800 border-green-300",
        icon: CheckCircle,
        label: "On Track"
      },
      at_risk: {
        color: "bg-yellow-100 text-yellow-800 border-yellow-300",
        icon: AlertTriangle,
        label: "At Risk"
      },
      critical: {
        color: "bg-orange-100 text-orange-800 border-orange-300",
        icon: Timer,
        label: "Critical"
      },
      breached: {
        color: "bg-red-100 text-red-800 border-red-300",
        icon: XCircle,
        label: "Breached"
      },
      completed: {
        color: "bg-blue-100 text-blue-800 border-blue-300",
        icon: CheckCircle,
        label: "Completed"
      }
    };
    
    return configs[status as keyof typeof configs] || configs.on_track;
  };

  // Format time remaining
  const formatTimeRemaining = (milliseconds: number, isOverdue: boolean = false) => {
    const hours = Math.floor(Math.abs(milliseconds) / (1000 * 60 * 60));
    const minutes = Math.floor((Math.abs(milliseconds) % (1000 * 60 * 60)) / (1000 * 60));
    
    const timeStr = hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
    return isOverdue ? `${timeStr} overdue` : `${timeStr} remaining`;
  };

  // Auto-detect and notify SLA breaches
  useEffect(() => {
    const breachedBookings = allBookings.filter(booking => {
      const slaStatus = calculateSLAStatus(booking);
      return slaStatus.status === "breached";
    });

    if (breachedBookings.length > 0 && autoRefresh) {
      // Automatically notify about breaches
      const bookingIds = breachedBookings.map(b => b.id);
      // Only notify once per session to avoid spam
      const notifiedKey = `sla_notified_${Date.now().toString().slice(0, -5)}`;
      if (!sessionStorage.getItem(notifiedKey)) {
        notifyBreachMutation.mutate(bookingIds);
        sessionStorage.setItem(notifiedKey, "true");
      }
    }
  }, [allBookings, autoRefresh]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600 mx-auto"></div>
          <p className="mt-2 text-gray-600">Loading SLA monitoring...</p>
        </div>
      </div>
    );
  }

  const categoryConfigs: SLACategory[] = [
    {
      type: "vendor_assignment",
      title: "Vendor Assignment Delays",
      description: "Bookings pending vendor assignment beyond SLA",
      icon: User,
      color: "border-yellow-300 bg-yellow-50",
      alertLevel: "at_risk"
    },
    {
      type: "pickup_delay",
      title: "Delayed Pickups",
      description: "Assigned bookings with delayed pickup times",
      icon: Car,
      color: "border-orange-300 bg-orange-50",
      alertLevel: "breached"
    },
    {
      type: "trip_overdue",
      title: "Overdue Trips",
      description: "Active trips exceeding expected duration",
      icon: AlertTriangle,
      color: "border-red-300 bg-red-50",
      alertLevel: "breached"
    },
    {
      type: "billing_delay",
      title: "Billing Delays",
      description: "Completed trips with delayed billing",
      icon: Receipt,
      color: "border-purple-300 bg-purple-50",
      alertLevel: "at_risk"
    }
  ];

  return (
    <div className="space-y-6">
      {/* SLA Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-600">Total Bookings</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{slaMetrics.totalBookings}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-green-600">On Track</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{slaMetrics.onTrack}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-orange-600">At Risk</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{slaMetrics.atRisk}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-red-600">Breached</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{slaMetrics.breached}</div>
          </CardContent>
        </Card>
      </div>

      {/* SLA Compliance Gauge */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Timer className="w-5 h-5" />
            SLA Compliance Rate
          </CardTitle>
          <CardDescription>Overall SLA performance across all bookings</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Compliance Rate</span>
              <span className="text-2xl font-bold">{slaMetrics.slaCompliance.toFixed(1)}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-3">
              <div 
                className="bg-blue-600 h-3 rounded-full transition-all" 
                style={{ width: `${slaMetrics.slaCompliance}%` }}
              ></div>
            </div>
            <div className="flex justify-between text-xs text-gray-500">
              <span>0%</span>
              <span>Target: 95%</span>
              <span>100%</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Auto Refresh Toggle */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-blue-600" />
              <span className="font-medium">Real-time Monitoring</span>
              <Badge variant="outline" className="text-xs">
                Auto-refresh: {autoRefresh ? "ON" : "OFF"}
              </Badge>
            </div>
            <Button
              variant={autoRefresh ? "default" : "outline"}
              size="sm"
              onClick={() => setAutoRefresh(!autoRefresh)}
            >
              {autoRefresh ? "Disable" : "Enable"} Auto-refresh
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Category Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {categoryConfigs.map(category => {
          const bookings = categorizeBookings[category.type];
          const Icon = category.icon;
          
          return (
            <Card key={category.type} className={category.color}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Icon className="w-5 h-5" />
                  {category.title}
                  <Badge variant="outline" className="ml-auto">
                    {bookings.length}
                  </Badge>
                </CardTitle>
                <CardDescription>{category.description}</CardDescription>
              </CardHeader>
              <CardContent>
                {bookings.length === 0 ? (
                  <div className="text-center py-4 text-gray-500">
                    <CheckCircle className="w-8 h-8 mx-auto mb-2 text-green-500" />
                    All clear! No {category.title.toLowerCase()} detected.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {bookings.slice(0, 3).map(booking => {
                      const slaStatus = calculateSLAStatus(booking);
                      const badge = getStatusBadge(slaStatus.status, slaStatus.severity);
                      const BadgeIcon = badge.icon;
                      
                      return (
                        <div key={booking.id} className="flex items-center justify-between p-2 bg-white rounded border">
                          <div className="flex items-center gap-2">
                            <Badge className={badge.color}>
                              <BadgeIcon className="w-3 h-3 mr-1" />
                              {badge.label}
                            </Badge>
                            <span className="font-medium text-sm">{booking.bookingId}</span>
                            <span className="text-xs text-gray-500">{booking.customerName}</span>
                          </div>
                          <div className="text-xs text-gray-600">
                            {formatTimeRemaining(slaStatus.timeRemaining, slaStatus.status === "breached")}
                          </div>
                        </div>
                      );
                    })}
                    {bookings.length > 3 && (
                      <div className="text-center pt-2">
                        <Badge variant="outline">+{bookings.length - 3} more</Badge>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Critical Alerts */}
      {slaMetrics.breached > 0 && (
        <Alert className="border-red-300 bg-red-50">
          <AlertCircle className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-800">
            <strong>Critical Alert:</strong> {slaMetrics.breached} booking(s) have breached SLA limits and require immediate attention.
            {autoRefresh && (
              <span className="ml-2 text-xs bg-red-100 px-2 py-1 rounded">
                Auto-notifications enabled
              </span>
            )}
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}
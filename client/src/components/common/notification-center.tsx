import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { 
  Bell, 
  FileText, 
  Ticket, 
  Car, 
  Users, 
  AlertCircle, 
  CheckCircle2,
  Trash2,
  X
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface NotificationItem {
  id: string;
  type: 'enquiry' | 'ticket' | 'rental' | 'client' | 'alert';
  title: string;
  message: string;
  timestamp: Date;
  priority: 'low' | 'medium' | 'high';
  read: boolean;
  actionUrl?: string;
}

const getNotificationIcon = (type: string) => {
  switch (type) {
    case 'enquiry': return <FileText className="h-4 w-4 text-blue-500" />;
    case 'ticket': return <Ticket className="h-4 w-4 text-orange-500" />;
    case 'rental': return <Car className="h-4 w-4 text-green-500" />;
    case 'client': return <Users className="h-4 w-4 text-purple-500" />;
    case 'alert': return <AlertCircle className="h-4 w-4 text-red-500" />;
    default: return <Bell className="h-4 w-4 text-gray-500" />;
  }
};

const getPriorityColor = (priority: string) => {
  switch (priority) {
    case 'high': return 'bg-red-100 border-red-200';
    case 'medium': return 'bg-yellow-100 border-yellow-200';
    case 'low': return 'bg-green-100 border-green-200';
    default: return 'bg-gray-100 border-gray-200';
  }
};

export default function NotificationCenter() {
  const [dismissedNotifications, setDismissedNotifications] = useState<string[]>([]);
  const [isOpen, setIsOpen] = useState(false);

  // Fetch dashboard stats to generate notifications
  const { data: stats } = useQuery<any>({
    queryKey: ["/api/dashboard"],
    queryFn: async () => {
      const token = localStorage.getItem("auth-token");
      const headers: Record<string, string> = { "accept": "application/json" };
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }
      
      const response = await fetch("/api/dashboard", { 
        headers,
        credentials: "include" 
      });
      if (!response.ok) throw new Error("Failed to fetch dashboard stats");
      return response.json();
    },
  });

  // Fetch recent enquiries for notifications
  const { data: enquiries } = useQuery<any[]>({
    queryKey: ["/api/client-enquiries"],
    queryFn: async () => {
      const token = localStorage.getItem("auth-token");
      const headers: Record<string, string> = { "accept": "application/json" };
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }
      
      const response = await fetch("/api/client-enquiries", { 
        headers,
        credentials: "include" 
      });
      if (!response.ok) throw new Error("Failed to fetch enquiries");
      return response.json();
    },
  });

  // Fetch recent service tickets for notifications
  const { data: tickets } = useQuery<any[]>({
    queryKey: ["/api/service-tickets"],
    queryFn: async () => {
      const token = localStorage.getItem("auth-token");
      const headers: Record<string, string> = { "accept": "application/json" };
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }
      
      const response = await fetch("/api/service-tickets", { 
        headers,
        credentials: "include" 
      });
      if (!response.ok) throw new Error("Failed to fetch tickets");
      return response.json();
    },
  });

  // Generate individual notifications from data
  const generateNotifications = (): NotificationItem[] => {
    const notifications: NotificationItem[] = [];
    const now = new Date();

    // Add enquiry notifications (recent ones from last 7 days)
    if (enquiries && enquiries.length > 0) {
      enquiries
        .filter(enquiry => {
          const enquiryDate = new Date(enquiry.createdAt);
          const daysDiff = Math.floor((now.getTime() - enquiryDate.getTime()) / (1000 * 60 * 60 * 24));
          return daysDiff <= 7 && enquiry.status !== 'converted'; // Recent and not converted
        })
        .slice(0, 5) // Limit to 5 most recent
        .forEach(enquiry => {
          const companyName = enquiry.companyName || 'Unknown Company';
          const services = enquiry.serviceCategories?.join(', ') || 'services';
          notifications.push({
            id: `enquiry-${enquiry.id}`,
            type: 'enquiry',
            title: 'New Client Enquiry',
            message: `${companyName} requested ${services}`,
            timestamp: new Date(enquiry.createdAt),
            priority: 'medium',
            read: false,
            actionUrl: '/enquiries'
          });
        });
    }

    // Add service ticket notifications (open tickets)
    if (tickets && tickets.length > 0) {
      tickets
        .filter(ticket => ticket.status === 'open' || ticket.status === 'in_progress')
        .slice(0, 5) // Limit to 5 most recent
        .forEach(ticket => {
          const priority = ticket.priority === 'critical' ? 'high' : ticket.priority === 'high' ? 'medium' : 'low';
          const ticketMessage = ticket.issue || ticket.description || 'No description available';
          notifications.push({
            id: `ticket-${ticket.id}`,
            type: 'ticket',
            title: 'Service Ticket Requires Attention',
            message: `${ticket.ticketId || 'N/A'}: ${ticketMessage.substring(0, 50)}${ticketMessage.length > 50 ? '...' : ''}`,
            timestamp: new Date(ticket.createdAt),
            priority,
            read: false,
            actionUrl: '/service-tickets'
          });
        });
    }

    // Add system alerts based on stats
    if (stats) {
      if (stats.openTickets > 10) {
        notifications.push({
          id: 'alert-high-tickets',
          type: 'alert',
          title: 'High Number of Open Tickets',
          message: `You have ${stats.openTickets} open tickets that need attention`,
          timestamp: new Date(),
          priority: 'high',
          read: false,
          actionUrl: '/service-tickets'
        });
      }

      if (stats.totalEnquiries > 20) {
        notifications.push({
          id: 'alert-pending-enquiries',
          type: 'alert',
          title: 'Pending Enquiries Need Follow-up',
          message: `${stats.totalEnquiries} enquiries are awaiting follow-up`,
          timestamp: new Date(),
          priority: 'medium',
          read: false,
          actionUrl: '/enquiries'
        });
      }
    }

    // Filter out dismissed notifications
    return notifications.filter(n => !dismissedNotifications.includes(n.id));
  };

  const notifications = generateNotifications();
  const unreadCount = notifications.filter(n => !n.read).length;

  const dismissNotification = (notificationId: string) => {
    setDismissedNotifications(prev => [...prev, notificationId]);
  };

  const clearAllNotifications = () => {
    const allIds = notifications.map(n => n.id);
    setDismissedNotifications(prev => [...prev, ...allIds]);
  };

  const handleNotificationClick = (notification: NotificationItem) => {
    if (notification.actionUrl) {
      window.location.href = notification.actionUrl;
    }
  };

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button 
          variant="ghost" 
          size="sm" 
          className="relative text-white hover:bg-blue-600"
          data-testid="notification-bell"
        >
          <Bell size={20} />
          {unreadCount > 0 && (
            <Badge 
              className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full min-w-5 h-5 flex items-center justify-center p-0"
              data-testid="notification-badge"
            >
              {unreadCount > 99 ? '99+' : unreadCount}
            </Badge>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-96 p-0" align="end" side="bottom" data-testid="notification-popup">
        <div className="p-4 border-b">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-lg">Notifications</h3>
            {notifications.length > 0 && (
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={clearAllNotifications}
                className="text-red-500 hover:text-red-700 hover:bg-red-50"
                data-testid="clear-all-notifications"
              >
                <Trash2 className="h-4 w-4 mr-1" />
                Clear All
              </Button>
            )}
          </div>
          {unreadCount > 0 && (
            <p className="text-sm text-gray-500 mt-1">
              {unreadCount} unread notification{unreadCount !== 1 ? 's' : ''}
            </p>
          )}
        </div>
        
        <ScrollArea className="max-h-96">
          {notifications.length === 0 ? (
            <div className="p-8 text-center">
              <CheckCircle2 className="h-12 w-12 text-green-500 mx-auto mb-3" />
              <p className="text-gray-500 font-medium">All caught up!</p>
              <p className="text-gray-400 text-sm">No new notifications</p>
            </div>
          ) : (
            <div className="divide-y">
              {notifications.map((notification, index) => (
                <div 
                  key={notification.id}
                  className={`p-4 hover:bg-gray-50 cursor-pointer transition-colors ${getPriorityColor(notification.priority)} ${!notification.read ? 'bg-blue-50' : ''}`}
                  onClick={() => handleNotificationClick(notification)}
                  data-testid={`notification-item-${index}`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start space-x-3 flex-1">
                      {getNotificationIcon(notification.type)}
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-900 text-sm">
                          {notification.title}
                        </p>
                        <p className="text-gray-600 text-sm mt-1 line-clamp-2">
                          {notification.message}
                        </p>
                        <p className="text-gray-400 text-xs mt-2">
                          {formatDistanceToNow(notification.timestamp, { addSuffix: true })}
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        dismissNotification(notification.id);
                      }}
                      className="text-gray-400 hover:text-gray-600 p-1"
                      data-testid={`dismiss-notification-${index}`}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}
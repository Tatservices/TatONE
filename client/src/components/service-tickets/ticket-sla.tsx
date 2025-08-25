import React, { useState, useEffect } from 'react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import DataTable from '@/components/ui/data-table';
import { Clock, AlertTriangle, CheckCircle, XCircle, Filter } from 'lucide-react';
import { formatINR } from '@/lib/format';

interface Ticket {
  id: string;
  subject: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  status: 'open' | 'in-progress' | 'resolved' | 'closed';
  createdAt: string;
  slaHours: number;
  assignedTo?: string;
  clientName: string;
  category: string;
  description: string;
}

const SAMPLE_TICKETS: Ticket[] = [
  {
    id: 'T-2025-001',
    subject: 'AC not cooling in Conference Room A',
    priority: 'high',
    status: 'open',
    createdAt: new Date(Date.now() - 6 * 3600 * 1000).toISOString(), // 6 hours ago
    slaHours: 8,
    assignedTo: 'Raj Kumar',
    clientName: 'Tech Solutions Ltd',
    category: 'HVAC',
    description: 'Air conditioning unit in conference room not providing adequate cooling'
  },
  {
    id: 'T-2025-002',
    subject: 'Weekly housekeeping service',
    priority: 'medium',
    status: 'in-progress',
    createdAt: new Date(Date.now() - 26 * 3600 * 1000).toISOString(), // 26 hours ago
    slaHours: 24,
    assignedTo: 'Priya Sharma',
    clientName: 'ABC Corporation',
    category: 'Housekeeping',
    description: 'Regular weekly cleaning and housekeeping services'
  },
  {
    id: 'T-2025-003',
    subject: 'Elevator maintenance check',
    priority: 'low',
    status: 'open',
    createdAt: new Date(Date.now() - 55 * 3600 * 1000).toISOString(), // 55 hours ago
    slaHours: 48,
    assignedTo: 'Vikram Singh',
    clientName: 'Metro Office Complex',
    category: 'Maintenance',
    description: 'Routine maintenance and safety check for elevator systems'
  },
  {
    id: 'T-2025-004',
    subject: 'Security camera malfunction',
    priority: 'critical',
    status: 'open',
    createdAt: new Date(Date.now() - 2 * 3600 * 1000).toISOString(), // 2 hours ago
    slaHours: 4,
    assignedTo: 'Amit Patel',
    clientName: 'Financial Services Inc',
    category: 'Security',
    description: 'CCTV camera in lobby area is not functioning properly'
  },
  {
    id: 'T-2025-005',
    subject: 'Pest control service request',
    priority: 'medium',
    status: 'resolved',
    createdAt: new Date(Date.now() - 72 * 3600 * 1000).toISOString(), // 72 hours ago
    slaHours: 48,
    assignedTo: 'Ravi Kumar',
    clientName: 'Retail Plaza',
    category: 'Pest Control',
    description: 'Monthly pest control treatment required'
  }
];

export default function ServiceTicketsSLA() {
  const [tickets, setTickets] = useState<Ticket[]>(SAMPLE_TICKETS);
  const [currentTime, setCurrentTime] = useState(Date.now());
  const [sortBy, setSortBy] = useState<'age' | 'sla' | 'priority'>('age');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterPriority, setFilterPriority] = useState<string>('all');

  // Update current time every minute
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(Date.now());
    }, 60000);
    return () => clearInterval(interval);
  }, []);

  const calculateAge = (createdAt: string): number => {
    return Math.floor((currentTime - new Date(createdAt).getTime()) / 3600000);
  };

  const getSLAStatus = (ticket: Ticket) => {
    const ageHours = calculateAge(ticket.createdAt);
    const remainingHours = ticket.slaHours - ageHours;
    
    if (ticket.status === 'resolved' || ticket.status === 'closed') {
      return {
        label: 'Completed',
        className: 'bg-green-100 text-green-800 border-green-300',
        icon: CheckCircle,
        severity: 0
      };
    }
    
    if (remainingHours <= 0) {
      return {
        label: 'Breached',
        className: 'bg-red-100 text-red-800 border-red-300',
        icon: XCircle,
        severity: 3
      };
    }
    
    if (remainingHours <= ticket.slaHours * 0.2) { // Less than 20% time remaining
      return {
        label: 'Critical',
        className: 'bg-orange-100 text-orange-800 border-orange-300',
        icon: AlertTriangle,
        severity: 2
      };
    }
    
    if (remainingHours <= ticket.slaHours * 0.5) { // Less than 50% time remaining
      return {
        label: 'At Risk',
        className: 'bg-yellow-100 text-yellow-800 border-yellow-300',
        icon: Clock,
        severity: 1
      };
    }
    
    return {
      label: 'On Track',
      className: 'bg-blue-100 text-blue-800 border-blue-300',
      icon: CheckCircle,
      severity: 0
    };
  };

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case 'critical':
        return <Badge className="bg-red-500 text-white">Critical</Badge>;
      case 'high':
        return <Badge className="bg-orange-500 text-white">High</Badge>;
      case 'medium':
        return <Badge className="bg-yellow-500 text-white">Medium</Badge>;
      case 'low':
        return <Badge className="bg-green-500 text-white">Low</Badge>;
      default:
        return <Badge variant="secondary">{priority}</Badge>;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'open':
        return <Badge className="bg-blue-100 text-blue-800">Open</Badge>;
      case 'in-progress':
        return <Badge className="bg-purple-100 text-purple-800">In Progress</Badge>;
      case 'resolved':
        return <Badge className="bg-green-100 text-green-800">Resolved</Badge>;
      case 'closed':
        return <Badge className="bg-gray-100 text-gray-800">Closed</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  // Filter tickets
  const filteredTickets = tickets.filter(ticket => {
    if (filterStatus !== 'all' && ticket.status !== filterStatus) return false;
    if (filterPriority !== 'all' && ticket.priority !== filterPriority) return false;
    return true;
  });

  // Sort tickets
  const sortedTickets = [...filteredTickets].sort((a, b) => {
    switch (sortBy) {
      case 'age':
        return calculateAge(b.createdAt) - calculateAge(a.createdAt);
      case 'sla':
        return getSLAStatus(b).severity - getSLAStatus(a).severity;
      case 'priority':
        const priorityOrder = { critical: 4, high: 3, medium: 2, low: 1 };
        return priorityOrder[b.priority] - priorityOrder[a.priority];
      default:
        return 0;
    }
  });

  // Calculate summary stats
  const summaryStats = {
    total: tickets.length,
    breached: tickets.filter(t => getSLAStatus(t).label === 'Breached').length,
    atRisk: tickets.filter(t => getSLAStatus(t).label === 'At Risk' || getSLAStatus(t).label === 'Critical').length,
    onTrack: tickets.filter(t => getSLAStatus(t).label === 'On Track').length,
    completed: tickets.filter(t => getSLAStatus(t).label === 'Completed').length
  };

  const tableColumns = [
    { 
      key: 'id', 
      label: 'Ticket ID',
      render: (value: string) => <span className="font-mono text-sm">{value}</span>
    },
    { 
      key: 'subject', 
      label: 'Subject',
      render: (value: string, row: any) => (
        <div>
          <div className="font-medium">{value}</div>
          <div className="text-sm text-gray-500">{row.clientName}</div>
        </div>
      )
    },
    { 
      key: 'priority', 
      label: 'Priority',
      render: (value: string) => getPriorityBadge(value)
    },
    { 
      key: 'status', 
      label: 'Status',
      render: (value: string) => getStatusBadge(value)
    },
    { 
      key: 'assignedTo', 
      label: 'Assigned To',
      render: (value: string) => value || 'Unassigned'
    }
  ];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Service Tickets</h1>
            <p className="text-gray-600 dark:text-gray-400 mt-1">
              Monitor SLA compliance and ticket escalation
            </p>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Tickets</p>
                  <p className="text-2xl font-bold text-gray-900">{summaryStats.total}</p>
                </div>
                <div className="h-8 w-8 bg-blue-100 rounded-full flex items-center justify-center">
                  <Clock className="h-4 w-4 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">SLA Breached</p>
                  <p className="text-2xl font-bold text-red-600">{summaryStats.breached}</p>
                </div>
                <div className="h-8 w-8 bg-red-100 rounded-full flex items-center justify-center">
                  <XCircle className="h-4 w-4 text-red-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">At Risk</p>
                  <p className="text-2xl font-bold text-orange-600">{summaryStats.atRisk}</p>
                </div>
                <div className="h-8 w-8 bg-orange-100 rounded-full flex items-center justify-center">
                  <AlertTriangle className="h-4 w-4 text-orange-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">On Track</p>
                  <p className="text-2xl font-bold text-blue-600">{summaryStats.onTrack}</p>
                </div>
                <div className="h-8 w-8 bg-blue-100 rounded-full flex items-center justify-center">
                  <CheckCircle className="h-4 w-4 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Completed</p>
                  <p className="text-2xl font-bold text-green-600">{summaryStats.completed}</p>
                </div>
                <div className="h-8 w-8 bg-green-100 rounded-full flex items-center justify-center">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters and Controls */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-gray-500" />
                <span className="text-sm font-medium">Filters:</span>
              </div>
              
              <div className="flex items-center gap-2">
                <span className="text-sm">Sort by:</span>
                <Select value={sortBy} onValueChange={(value: 'age' | 'sla' | 'priority') => setSortBy(value)}>
                  <SelectTrigger className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="age">Age</SelectItem>
                    <SelectItem value="sla">SLA Status</SelectItem>
                    <SelectItem value="priority">Priority</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-sm">Status:</span>
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    <SelectItem value="open">Open</SelectItem>
                    <SelectItem value="in-progress">In Progress</SelectItem>
                    <SelectItem value="resolved">Resolved</SelectItem>
                    <SelectItem value="closed">Closed</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-sm">Priority:</span>
                <Select value={filterPriority} onValueChange={setFilterPriority}>
                  <SelectTrigger className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    <SelectItem value="critical">Critical</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="low">Low</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* SLA Status Table */}
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              SLA Status Dashboard
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 dark:bg-gray-800 border-b">
                    <th className="text-left p-3 font-medium">Ticket ID</th>
                    <th className="text-left p-3 font-medium">Subject</th>
                    <th className="text-left p-3 font-medium">Age</th>
                    <th className="text-left p-3 font-medium">SLA Limit</th>
                    <th className="text-left p-3 font-medium">Time Remaining</th>
                    <th className="text-left p-3 font-medium">SLA Status</th>
                    <th className="text-left p-3 font-medium">Priority</th>
                    <th className="text-left p-3 font-medium">Assigned To</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                  {sortedTickets.map((ticket) => {
                    const ageHours = calculateAge(ticket.createdAt);
                    const remainingHours = ticket.slaHours - ageHours;
                    const slaStatus = getSLAStatus(ticket);
                    const IconComponent = slaStatus.icon;

                    return (
                      <tr key={ticket.id} className="hover:bg-gray-50 dark:hover:bg-gray-800">
                        <td className="p-3 font-mono text-sm">{ticket.id}</td>
                        <td className="p-3">
                          <div>
                            <div className="font-medium">{ticket.subject}</div>
                            <div className="text-xs text-gray-500">{ticket.clientName}</div>
                          </div>
                        </td>
                        <td className="p-3">{ageHours}h</td>
                        <td className="p-3">{ticket.slaHours}h</td>
                        <td className="p-3">
                          {ticket.status === 'resolved' || ticket.status === 'closed' ? (
                            <span className="text-green-600">Completed</span>
                          ) : remainingHours > 0 ? (
                            <span className={remainingHours <= ticket.slaHours * 0.2 ? 'text-red-600 font-medium' : 'text-gray-900'}>
                              {remainingHours}h
                            </span>
                          ) : (
                            <span className="text-red-600 font-medium">-{Math.abs(remainingHours)}h</span>
                          )}
                        </td>
                        <td className="p-3">
                          <Badge className={`${slaStatus.className} flex items-center gap-1 w-fit`}>
                            <IconComponent className="h-3 w-3" />
                            {slaStatus.label}
                          </Badge>
                        </td>
                        <td className="p-3">{getPriorityBadge(ticket.priority)}</td>
                        <td className="p-3">{ticket.assignedTo || 'Unassigned'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Regular Service Tickets Management */}
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle>Service Tickets Management</CardTitle>
          </CardHeader>
          <CardContent>
            <DataTable
              endpoint="/api/service-tickets"
              title="All Service Tickets"
              columns={tableColumns}
              searchPlaceholder="Search tickets by ID, subject, or client..."
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
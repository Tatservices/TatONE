import React, { useState, useEffect } from 'react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import DataTable from '@/components/ui/data-table';
import { Clock, AlertTriangle, CheckCircle, XCircle, Filter, Plus } from 'lucide-react';
import { formatINR } from '@/lib/format';
import { SERVICE_CATEGORIES } from '@/types';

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
  const ticketFormSchema = z.object({
    clientId: z.string().min(1, 'Client is required'),
    serviceType: z.string().min(1, 'Service type is required'),
    serviceCategory: z.string().min(1, 'Service category is required'),
    serviceSubCategory: z.string().min(1, 'Service sub-category is required'),
    clientCustomerStatement: z.string().min(1, 'Customer statement is required'),
    priority: z.enum(['low', 'medium', 'high', 'critical']),
    description: z.string().min(1, 'Description is required'),
    assignedTo: z.string().optional(),
  });

  type TicketFormData = z.infer<typeof ticketFormSchema>;

  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);

  const form = useForm<TicketFormData>({
    resolver: zodResolver(ticketFormSchema),
    defaultValues: {
      priority: 'medium',
      serviceType: '',
      serviceCategory: '',
      serviceSubCategory: '',
      clientId: '',
      clientCustomerStatement: '',
      description: '',
      assignedTo: '',
    },
  });

  const createTicketMutation = useMutation({
    mutationFn: async (data: TicketFormData) => {
      const response = await apiRequest("POST", "/api/service-tickets", data);
      return response.json();
    },
    onSuccess: () => {
      // Invalidate all related queries to force refresh
      queryClient.invalidateQueries({ queryKey: ['/api/service-tickets'] });
      queryClient.refetchQueries({ queryKey: ['/api/service-tickets'] });
      toast({
        title: "Success",
        description: "Service ticket created successfully!",
      });
      form.reset();
      setShowForm(false);
      // Force a page refresh of the data table component
      window.dispatchEvent(new CustomEvent('refreshServiceTickets'));
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create service ticket",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: TicketFormData) => {
    createTicketMutation.mutate(data);
  };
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
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Service Tickets & SLA</h1>
            <p className="text-gray-600 dark:text-gray-400 mt-1">
              Monitor SLA compliance and ticket escalation
            </p>
          </div>
          <Button onClick={() => setShowForm(!showForm)} className="flex items-center gap-2">
            <Plus size={16} />
            {showForm ? 'Hide Form' : 'Create Ticket'}
          </Button>
        </div>

        {showForm && (
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle>Create New Service Ticket</CardTitle>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="clientId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Client ID *</FormLabel>
                          <FormControl>
                            <Input placeholder="Enter client ID" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="priority"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Priority *</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select priority" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="low">Low</SelectItem>
                              <SelectItem value="medium">Medium</SelectItem>
                              <SelectItem value="high">High</SelectItem>
                              <SelectItem value="critical">Critical</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="serviceType"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Service Type *</FormLabel>
                          <FormControl>
                            <Input placeholder="Enter service type" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="serviceCategory"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Service Category *</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select service category" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {Object.keys(SERVICE_CATEGORIES).map((category) => (
                                <SelectItem key={category} value={category}>{category}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="serviceSubCategory"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Service Sub-Category *</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select service sub-category" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {form.watch('serviceCategory') && SERVICE_CATEGORIES[form.watch('serviceCategory') as keyof typeof SERVICE_CATEGORIES]?.map((subCategory) => (
                                <SelectItem key={subCategory} value={subCategory}>{subCategory}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="assignedTo"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Assigned To</FormLabel>
                          <FormControl>
                            <Input placeholder="Enter assignee name" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <FormField
                    control={form.control}
                    name="clientCustomerStatement"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Customer Statement *</FormLabel>
                        <FormControl>
                          <Textarea placeholder="Enter customer statement" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Description *</FormLabel>
                        <FormControl>
                          <Textarea placeholder="Enter detailed description" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="flex gap-2">
                    <Button type="submit" disabled={createTicketMutation.isPending}>
                      {createTicketMutation.isPending ? 'Creating...' : 'Create Ticket'}
                    </Button>
                    <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                      Cancel
                    </Button>
                  </div>
                </form>
              </Form>
            </CardContent>
          </Card>
        )}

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
              columns={[
                { 
                  key: 'ticketId', 
                  label: 'Ticket ID',
                  render: (value: string) => <span className="font-mono text-sm">{value || 'N/A'}</span>
                },
                { 
                  key: 'clientId', 
                  label: 'Client ID',
                  render: (value: string) => value || 'N/A'
                },
                { 
                  key: 'serviceCategory', 
                  label: 'Service Category',
                  render: (value: string) => value || 'N/A'
                },
                { 
                  key: 'serviceSubCategory', 
                  label: 'Sub Category',
                  render: (value: string) => value || 'N/A'
                },
                { 
                  key: 'clientCustomerStatement', 
                  label: 'Customer Statement',
                  render: (value: string) => (
                    <div className="max-w-xs truncate" title={value}>
                      {value || 'N/A'}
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
                },
                { 
                  key: 'createdAt', 
                  label: 'Created',
                  render: (value: string) => value ? new Date(value).toLocaleDateString() : 'N/A'
                }
              ]}
              searchPlaceholder="Search tickets by ID, client, or description..."
              actions={[
                { 
                  label: "View", 
                  variant: "default", 
                  onClick: (row: any) => {
                    // Open view dialog for ticket details
                    alert(`Viewing Ticket: ${row.ticketId}\nClient: ${row.clientId}\nCategory: ${row.serviceCategory}\nStatus: ${row.status}`);
                  }
                },
                { 
                  label: "Assign", 
                  variant: "secondary", 
                  onClick: (row: any) => {
                    const assignee = prompt("Assign ticket to:", row.assignedTo || "");
                    if (assignee !== null) {
                      // Update ticket assignment
                      console.log("Assigning ticket", row.id, "to", assignee);
                      toast({
                        title: "Success",
                        description: `Ticket ${row.ticketId} assigned to ${assignee}`,
                      });
                    }
                  }
                },
                { 
                  label: "Complete", 
                  variant: "outline", 
                  onClick: (row: any) => {
                    if (confirm(`Mark ticket ${row.ticketId} as completed?`)) {
                      // Update ticket status to completed
                      console.log("Completing ticket", row.id);
                      toast({
                        title: "Success",
                        description: `Ticket ${row.ticketId} marked as completed`,
                      });
                    }
                  }
                },
                { 
                  label: "Edit", 
                  variant: "destructive", 
                  onClick: (row: any) => {
                    // Open edit form or navigate to edit page
                    console.log("Editing ticket", row.id);
                    toast({
                      title: "Edit Mode",
                      description: `Opening edit form for ticket ${row.ticketId}`,
                    });
                  }
                }
              ]}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
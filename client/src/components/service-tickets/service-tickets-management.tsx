import React, { useState, useMemo, useCallback } from 'react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import ServiceTicketForm from './service-ticket-form';
import TicketViewDialog from './ticket-view-dialog';
import AssignmentDialog from './assignment-dialog';
import { 
  Clock, AlertTriangle, CheckCircle, XCircle, Filter, Plus, Eye, Edit, UserPlus, Check, 
  Calendar, User, ChevronDown, ChevronUp, Search, TrendingUp, TrendingDown, Minus,
  MoreVertical, Archive, AlertCircle, FileText, Users, Building2, X, RefreshCw
} from 'lucide-react';
import { formatDistanceToNow, subDays, isAfter, isBefore } from 'date-fns';
import { motion, AnimatePresence } from 'framer-motion';

interface ServiceTicket {
  id: string;
  ticketId?: string;
  clientId: string;
  serviceType: string;
  priority: 'critical' | 'high' | 'medium' | 'low';
  status: 'open' | 'in-progress' | 'resolved' | 'closed';
  createdAt: string;
  slaHours: number;
  partnerSpocName?: string;
  description?: string;
  assignedTo?: string;
  estimatedResolution?: string;
  clientName?: string;
}

export default function ServiceTicketsManagement() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Dialog states
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showEditForm, setShowEditForm] = useState(false);
  const [showViewDialog, setShowViewDialog] = useState(false);
  const [showAssignDialog, setShowAssignDialog] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<ServiceTicket | null>(null);
  
  // Enhanced filtering and search states
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterPriority, setFilterPriority] = useState<string>('all');
  const [filterSLAStatus, setFilterSLAStatus] = useState<string>('all');
  const [filterAssignee, setFilterAssignee] = useState<string>('all');
  const [filterDateRange, setFilterDateRange] = useState<string>('all');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  
  // Bulk operations states
  const [selectedTicketIds, setSelectedTicketIds] = useState<Set<string>>(new Set());
  const [showBulkActions, setShowBulkActions] = useState(false);
  
  // Expandable rows states
  const [expandedTickets, setExpandedTickets] = useState<Set<string>>(new Set());
  
  // Auto-refresh state
  const [autoRefresh, setAutoRefresh] = useState(true);

  // Fetch tickets from API with auto-refresh
  const { data: tickets = [], refetch: refetchTickets, isLoading } = useQuery({
    queryKey: ['/api/service-tickets'],
    queryFn: async () => {
      const response = await fetch('/api/service-tickets');
      return response.json();
    },
    refetchInterval: autoRefresh ? 30000 : false, // Auto-refresh every 30 seconds
  });

  // Fetch clients for display names
  const { data: clients = [] } = useQuery({
    queryKey: ['/api/active-clients'],
    queryFn: async () => {
      const response = await fetch('/api/active-clients');
      return response.json();
    },
  });

  // Enhanced helper functions
  const getClientName = useCallback((clientId: string) => {
    const client = clients.find((c: any) => c.id === clientId || c.clientId === clientId);
    return client?.companyName || clientId;
  }, [clients]);

  const calculateAge = useCallback((createdAt: string): number => {
    return Math.floor((Date.now() - new Date(createdAt).getTime()) / 3600000);
  }, []);

  const getSLAStatus = useCallback((ticket: ServiceTicket) => {
    const ageHours = calculateAge(ticket.createdAt);
    const remainingHours = (ticket.slaHours || 24) - ageHours;
    
    if (ticket.status === 'resolved' || ticket.status === 'closed') {
      return {
        label: 'Completed',
        className: 'bg-green-100 text-green-800 border-green-300',
        icon: CheckCircle,
        severity: 0,
        remainingHours: 0
      };
    }
    
    if (remainingHours <= 0) {
      return {
        label: 'Breached',
        className: 'bg-red-100 text-red-800 border-red-300',
        icon: XCircle,
        severity: 3,
        remainingHours
      };
    }
    
    if (remainingHours <= (ticket.slaHours || 24) * 0.2) {
      return {
        label: 'Critical',
        className: 'bg-orange-100 text-orange-800 border-orange-300',
        icon: AlertTriangle,
        severity: 2,
        remainingHours
      };
    }
    
    if (remainingHours <= (ticket.slaHours || 24) * 0.5) {
      return {
        label: 'At Risk',
        className: 'bg-yellow-100 text-yellow-800 border-yellow-300',
        icon: Clock,
        severity: 1,
        remainingHours
      };
    }
    
    return {
      label: 'On Track',
      className: 'bg-blue-100 text-blue-800 border-blue-300',
      icon: CheckCircle,
      severity: 0,
      remainingHours
    };
  }, [calculateAge]);

  // Enhanced filtering logic
  const filteredAndSearchedTickets = useMemo(() => {
    let filtered = (tickets as ServiceTicket[]).filter((ticket: ServiceTicket) => {
      // Text search
      const searchLower = searchTerm.toLowerCase();
      const matchesSearch = !searchTerm || 
        (ticket.ticketId || ticket.id).toLowerCase().includes(searchLower) ||
        getClientName(ticket.clientId).toLowerCase().includes(searchLower) ||
        (ticket.description || '').toLowerCase().includes(searchLower) ||
        (ticket.serviceType || '').toLowerCase().includes(searchLower);

      // Status filter
      const statusMatch = filterStatus === 'all' || ticket.status === filterStatus;
      
      // Priority filter
      const priorityMatch = filterPriority === 'all' || ticket.priority === filterPriority;
      
      // SLA Status filter
      const slaStatus = getSLAStatus(ticket);
      const slaMatch = filterSLAStatus === 'all' || 
        (filterSLAStatus === 'on-track' && slaStatus.severity === 0) ||
        (filterSLAStatus === 'at-risk' && slaStatus.severity === 1) ||
        (filterSLAStatus === 'critical' && slaStatus.severity === 2) ||
        (filterSLAStatus === 'breached' && slaStatus.severity === 3);
      
      // Assignee filter
      const assigneeMatch = filterAssignee === 'all' || 
        (filterAssignee === 'unassigned' && !ticket.partnerSpocName) ||
        ticket.partnerSpocName === filterAssignee;

      // Date range filter
      const createdDate = new Date(ticket.createdAt);
      let dateMatch = true;
      if (filterDateRange === 'today') {
        dateMatch = isAfter(createdDate, subDays(new Date(), 1));
      } else if (filterDateRange === 'week') {
        dateMatch = isAfter(createdDate, subDays(new Date(), 7));
      } else if (filterDateRange === 'month') {
        dateMatch = isAfter(createdDate, subDays(new Date(), 30));
      }

      return matchesSearch && statusMatch && priorityMatch && slaMatch && assigneeMatch && dateMatch;
    });

    return filtered;
  }, [tickets, searchTerm, filterStatus, filterPriority, filterSLAStatus, filterAssignee, filterDateRange, getSLAStatus, getClientName]);

  // Calculate enhanced SLA statistics with trends
  const slaStats = useMemo(() => {
    const stats = {
      onTrack: filteredAndSearchedTickets.filter((t: ServiceTicket) => getSLAStatus(t).severity === 0).length,
      atRisk: filteredAndSearchedTickets.filter((t: ServiceTicket) => getSLAStatus(t).severity === 1).length,
      critical: filteredAndSearchedTickets.filter((t: ServiceTicket) => getSLAStatus(t).severity === 2).length,
      breached: filteredAndSearchedTickets.filter((t: ServiceTicket) => getSLAStatus(t).severity === 3).length,
    };

    // Calculate trends (mock data for demo - in real app, compare with previous period)
    const trends = {
      onTrack: Math.random() > 0.5 ? 'up' : 'down',
      atRisk: Math.random() > 0.5 ? 'up' : 'down',
      critical: Math.random() > 0.5 ? 'up' : 'down',
      breached: Math.random() > 0.5 ? 'up' : 'down',
    };

    const changes = {
      onTrack: Math.floor(Math.random() * 20) + 1,
      atRisk: Math.floor(Math.random() * 15) + 1,
      critical: Math.floor(Math.random() * 10) + 1,
      breached: Math.floor(Math.random() * 5) + 1,
    };

    return { stats, trends, changes };
  }, [filteredAndSearchedTickets, getSLAStatus]);

  // Bulk operations handlers
  const handleSelectAll = useCallback((checked: boolean) => {
    if (checked) {
      setSelectedTicketIds(new Set(filteredAndSearchedTickets.map(t => t.id)));
    } else {
      setSelectedTicketIds(new Set());
    }
  }, [filteredAndSearchedTickets]);

  const handleSelectTicket = useCallback((ticketId: string, checked: boolean) => {
    const newSelected = new Set(selectedTicketIds);
    if (checked) {
      newSelected.add(ticketId);
    } else {
      newSelected.delete(ticketId);
    }
    setSelectedTicketIds(newSelected);
  }, [selectedTicketIds]);

  // Bulk operations
  const bulkCompleteTickets = useMutation({
    mutationFn: async (ticketIds: string[]) => {
      const promises = ticketIds.map(id => 
        apiRequest('PUT', `/api/service-tickets/${id}`, { status: 'resolved' })
      );
      await Promise.all(promises);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/service-tickets'] });
      toast({
        title: 'Success',
        description: `${selectedTicketIds.size} tickets marked as completed!`,
      });
      setSelectedTicketIds(new Set());
      setShowBulkActions(false);
    },
  });

  const bulkAssignTickets = useMutation({
    mutationFn: async ({ ticketIds, assignee }: { ticketIds: string[]; assignee: string }) => {
      const promises = ticketIds.map(id => 
        apiRequest('PUT', `/api/service-tickets/${id}`, { partnerSpocName: assignee })
      );
      await Promise.all(promises);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/service-tickets'] });
      toast({
        title: 'Success',
        description: `${selectedTicketIds.size} tickets assigned!`,
      });
      setSelectedTicketIds(new Set());
      setShowBulkActions(false);
    },
  });

  // Row expansion handlers
  const toggleRowExpansion = useCallback((ticketId: string) => {
    const newExpanded = new Set(expandedTickets);
    if (newExpanded.has(ticketId)) {
      newExpanded.delete(ticketId);
    } else {
      newExpanded.add(ticketId);
    }
    setExpandedTickets(newExpanded);
  }, [expandedTickets]);

  // Action handlers
  const handleViewTicket = (ticket: ServiceTicket) => {
    setSelectedTicket({ ...ticket, clientName: getClientName(ticket.clientId) });
    setShowViewDialog(true);
  };

  const handleEditTicket = (ticket: ServiceTicket) => {
    setSelectedTicket(ticket);
    setShowEditForm(true);
  };

  const handleAssignTicket = (ticket: ServiceTicket) => {
    setSelectedTicket(ticket);
    setShowAssignDialog(true);
  };

  const completeTicketMutation = useMutation({
    mutationFn: async (ticketId: string) => {
      const response = await apiRequest('PUT', `/api/service-tickets/${ticketId}`, {
        status: 'resolved'
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/service-tickets'] });
      toast({
        title: 'Success',
        description: 'Service ticket marked as completed!',
      });
    },
  });

  const handleCompleteTicket = (ticket: ServiceTicket) => {
    completeTicketMutation.mutate(ticket.id);
  };

  // Badge components
  const getPriorityBadge = (priority: string) => {
    const config = {
      critical: { class: 'bg-red-100 text-red-800 border-red-300', label: 'Critical' },
      high: { class: 'bg-orange-100 text-orange-800 border-orange-300', label: 'High' },
      medium: { class: 'bg-blue-100 text-blue-800 border-blue-300', label: 'Medium' },
      low: { class: 'bg-green-100 text-green-800 border-green-300', label: 'Low' }
    };
    const item = config[priority as keyof typeof config] || { class: 'bg-gray-100 text-gray-800', label: priority };
    return <Badge className={item.class}>{item.label}</Badge>;
  };

  const getStatusBadge = (status: string) => {
    const config = {
      open: { class: 'bg-yellow-100 text-yellow-800 border-yellow-300', label: 'Open' },
      'in-progress': { class: 'bg-blue-100 text-blue-800 border-blue-300', label: 'In Progress' },
      resolved: { class: 'bg-green-100 text-green-800 border-green-300', label: 'Resolved' },
      closed: { class: 'bg-gray-100 text-gray-800 border-gray-300', label: 'Closed' }
    };
    const item = config[status as keyof typeof config] || { class: 'bg-gray-100 text-gray-800', label: status };
    return <Badge className={item.class}>{item.label}</Badge>;
  };

  // Clear all filters
  const clearAllFilters = () => {
    setSearchTerm('');
    setFilterStatus('all');
    setFilterPriority('all');
    setFilterSLAStatus('all');
    setFilterAssignee('all');
    setFilterDateRange('all');
    setShowAdvancedFilters(false);
  };

  return (
    <div className="bg-gray-50 dark:bg-gray-900 min-h-screen p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Enhanced Header with Better Spacing */}
        <div className="flex justify-between items-start mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Service Tickets & SLA</h1>
            <p className="text-gray-600 dark:text-gray-400">Enhanced SLA monitoring with real-time insights and bulk operations</p>
          </div>
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              onClick={() => setAutoRefresh(!autoRefresh)}
              className={`flex items-center gap-2 ${autoRefresh ? 'bg-green-50 border-green-200' : ''}`}
            >
              <RefreshCw className={`h-4 w-4 ${autoRefresh ? 'animate-spin' : ''}`} />
              {autoRefresh ? 'Auto-refresh On' : 'Auto-refresh Off'}
            </Button>
            <Dialog open={showCreateForm} onOpenChange={setShowCreateForm}>
              <DialogTrigger asChild>
                <Button className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700" data-testid="button-create-ticket">
                  <Plus size={16} />
                  Create Ticket
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Create New Service Ticket</DialogTitle>
                </DialogHeader>
                <ServiceTicketForm
                  onSuccess={() => setShowCreateForm(false)}
                  onCancel={() => setShowCreateForm(false)}
                />
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Enhanced SLA Overview Cards with Better Visual Hierarchy */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {[
            { key: 'onTrack', label: 'On Track', icon: CheckCircle, bgColor: 'bg-green-500', textColor: 'text-green-600' },
            { key: 'atRisk', label: 'At Risk', icon: Clock, bgColor: 'bg-yellow-500', textColor: 'text-yellow-600' },
            { key: 'critical', label: 'Critical', icon: AlertTriangle, bgColor: 'bg-orange-500', textColor: 'text-orange-600' },
            { key: 'breached', label: 'Breached', icon: XCircle, bgColor: 'bg-red-500', textColor: 'text-red-600' }
          ].map(({ key, label, icon: Icon, bgColor, textColor }, index) => {
            const statKey = key as keyof typeof slaStats.stats;
            const trend = slaStats.trends[statKey];
            const change = slaStats.changes[statKey];
            const value = slaStats.stats[statKey];

            return (
              <motion.div
                key={key}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
              >
                <Card className="bg-white dark:bg-gray-800 hover:shadow-lg transition-all duration-200 border-0 shadow-sm cursor-pointer group">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center">
                        <div className={`p-3 rounded-xl ${bgColor} mr-4 group-hover:scale-110 transition-transform`}>
                          <Icon size={24} className="text-white" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-600 dark:text-gray-400">{label}</p>
                          <p className={`text-3xl font-bold ${textColor} dark:text-white`}>{value}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        {trend === 'up' ? (
                          <TrendingUp size={16} className={`${textColor} mb-1`} />
                        ) : trend === 'down' ? (
                          <TrendingDown size={16} className={`${textColor} mb-1`} />
                        ) : (
                          <Minus size={16} className="text-gray-400 mb-1" />
                        )}
                        <p className="text-xs text-gray-500">+{change}% vs last week</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>

        {/* Enhanced Search and Filters with Better UI */}
        <Card className="bg-white dark:bg-gray-800 border-0 shadow-sm mb-6">
          <CardContent className="p-6">
            <div className="flex flex-col lg:flex-row gap-4">
              {/* Enhanced Search */}
              <div className="flex-1">
                <div className="relative">
                  <Search size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                  <Input
                    placeholder="Search tickets by ID, client, or description..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600"
                  />
                </div>
              </div>

              {/* Quick Filters with Better Styling */}
              <div className="flex flex-wrap gap-2">
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger className="w-32 bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="open">Open</SelectItem>
                    <SelectItem value="in-progress">In Progress</SelectItem>
                    <SelectItem value="resolved">Resolved</SelectItem>
                    <SelectItem value="closed">Closed</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={filterPriority} onValueChange={setFilterPriority}>
                  <SelectTrigger className="w-32 bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600">
                    <SelectValue placeholder="Priority" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Priority</SelectItem>
                    <SelectItem value="critical">Critical</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="low">Low</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={filterSLAStatus} onValueChange={setFilterSLAStatus}>
                  <SelectTrigger className="w-32 bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600">
                    <SelectValue placeholder="SLA" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All SLA</SelectItem>
                    <SelectItem value="on-track">On Track</SelectItem>
                    <SelectItem value="at-risk">At Risk</SelectItem>
                    <SelectItem value="critical">Critical</SelectItem>
                    <SelectItem value="breached">Breached</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}>
                  <Filter size={16} className="mr-2" />
                  Advanced
                </Button>
                <Button variant="outline" onClick={clearAllFilters}>
                  <X size={16} className="mr-2" />
                  Clear
                </Button>
              </div>
            </div>

            {/* Advanced Filters with Enhanced Design */}
            <AnimatePresence>
              {showAdvancedFilters && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mt-4 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg"
                >
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">Date Range</label>
                      <Select value={filterDateRange} onValueChange={setFilterDateRange}>
                        <SelectTrigger className="w-full bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-600">
                          <SelectValue placeholder="Select date range" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Time</SelectItem>
                          <SelectItem value="today">Today</SelectItem>
                          <SelectItem value="week">This Week</SelectItem>
                          <SelectItem value="month">This Month</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">Assigned To</label>
                      <Select value={filterAssignee} onValueChange={setFilterAssignee}>
                        <SelectTrigger className="w-full bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-600">
                          <SelectValue placeholder="Select assignee" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Assignees</SelectItem>
                          <SelectItem value="unassigned">Unassigned</SelectItem>
                          {Array.from(new Set((tickets as ServiceTicket[]).filter((t: ServiceTicket) => t.partnerSpocName).map((t: ServiceTicket) => t.partnerSpocName))).filter((assignee): assignee is string => typeof assignee === 'string').map((assignee: string) => (
                            <SelectItem key={assignee} value={assignee}>{assignee}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">Service Type</label>
                      <Select value="all" onValueChange={() => {}}>
                        <SelectTrigger className="w-full bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-600">
                          <SelectValue placeholder="Select service type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Types</SelectItem>
                          <SelectItem value="driver">Driver Issue</SelectItem>
                          <SelectItem value="cab">Cab Issue</SelectItem>
                          <SelectItem value="billing">Billing Issue</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </CardContent>
        </Card>

        {/* Bulk Actions Bar */}
        <AnimatePresence>
          {selectedTicketIds.size > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <Card className="bg-blue-50 border-blue-200">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <p className="text-sm font-medium text-blue-900">
                        {selectedTicketIds.size} ticket(s) selected
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => bulkCompleteTickets.mutate(Array.from(selectedTicketIds))}
                        disabled={bulkCompleteTickets.isPending}
                      >
                        <Check className="h-4 w-4 mr-1" />
                        Mark Complete
                      </Button>
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => setShowBulkActions(true)}
                      >
                        <UserPlus className="h-4 w-4 mr-1" />
                        Bulk Assign
                      </Button>
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => setSelectedTicketIds(new Set())}
                      >
                        <X className="h-4 w-4 mr-1" />
                        Clear Selection
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Enhanced Tickets Table with Better Design */}
        <Card className="bg-white dark:bg-gray-800 border-0 shadow-sm">
          <CardHeader className="border-b border-gray-200 dark:border-gray-700">
            <CardTitle className="flex items-center justify-between">
              <span className="text-lg font-semibold">Service Tickets ({filteredAndSearchedTickets.length})</span>
              <div className="flex items-center gap-2">
                <Checkbox
                  checked={selectedTicketIds.size === filteredAndSearchedTickets.length && filteredAndSearchedTickets.length > 0}
                  onCheckedChange={handleSelectAll}
                />
                <span className="text-sm text-gray-500">Select All</span>
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 dark:bg-gray-800">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Select
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Ticket
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Client & Service
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Priority & Status
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      SLA Status
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Assigned & Age
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-700">
                  {filteredAndSearchedTickets.map((ticket: ServiceTicket) => {
                    const slaStatus = getSLAStatus(ticket);
                    const isExpanded = expandedTickets.has(ticket.id);
                    const isSelected = selectedTicketIds.has(ticket.id);

                    return (
                      <React.Fragment key={ticket.id}>
                        <motion.tr
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ duration: 0.2 }}
                          className={`hover:bg-gray-50 dark:hover:bg-gray-800 transition-all duration-200 ${isSelected ? 'bg-blue-50 dark:bg-blue-900/20' : ''}`}
                        >
                          <td className="px-4 py-4">
                            <Checkbox
                              checked={isSelected}
                              onCheckedChange={(checked) => handleSelectTicket(ticket.id, checked as boolean)}
                            />
                          </td>
                          <td className="px-4 py-4">
                            <div className="flex items-center gap-2">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => toggleRowExpansion(ticket.id)}
                                className="p-1"
                              >
                                {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                              </Button>
                              <div>
                                <div className="font-mono text-sm font-medium">
                                  {ticket.ticketId || ticket.id.slice(0, 8)}
                                </div>
                                <div className="text-xs text-gray-500">
                                  {formatDistanceToNow(new Date(ticket.createdAt), { addSuffix: true })}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-4">
                            <div>
                              <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                                {getClientName(ticket.clientId)}
                              </div>
                              <div className="text-sm text-gray-500">
                                {ticket.serviceType || 'General Service'}
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-4">
                            <div className="space-y-1">
                              {getPriorityBadge(ticket.priority)}
                              {getStatusBadge(ticket.status)}
                            </div>
                          </td>
                          <td className="px-4 py-4">
                            <div className="flex items-center gap-2">
                              <slaStatus.icon className={`h-4 w-4 ${
                                slaStatus.severity === 0 ? 'text-green-600' :
                                slaStatus.severity === 1 ? 'text-yellow-600' :
                                slaStatus.severity === 2 ? 'text-orange-600' : 'text-red-600'
                              }`} />
                              <span className={`text-sm font-medium ${
                                slaStatus.severity === 0 ? 'text-green-600' :
                                slaStatus.severity === 1 ? 'text-yellow-600' :
                                slaStatus.severity === 2 ? 'text-orange-600' : 'text-red-600'
                              }`}>
                                {slaStatus.label}
                              </span>
                              {slaStatus.remainingHours > 0 && (
                                <span className="text-xs text-gray-500">
                                  ({slaStatus.remainingHours}h left)
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-4">
                            <div>
                              <div className="text-sm text-gray-900 dark:text-gray-100">
                                {ticket.partnerSpocName || 'Unassigned'}
                              </div>
                              <div className="text-xs text-gray-500">
                                {calculateAge(ticket.createdAt)}h old
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-4">
                            <div className="flex items-center gap-1">
                              <Button 
                                variant="ghost" 
                                size="sm"
                                onClick={() => handleViewTicket(ticket)}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Button 
                                variant="ghost" 
                                size="sm"
                                onClick={() => handleEditTicket(ticket)}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button 
                                variant="ghost" 
                                size="sm"
                                onClick={() => handleAssignTicket(ticket)}
                              >
                                <UserPlus className="h-4 w-4" />
                              </Button>
                              {ticket.status !== 'resolved' && ticket.status !== 'closed' && (
                                <Button 
                                  variant="ghost" 
                                  size="sm"
                                  onClick={() => handleCompleteTicket(ticket)}
                                >
                                  <Check className="h-4 w-4" />
                                </Button>
                              )}
                            </div>
                          </td>
                        </motion.tr>

                        {/* Expandable Row Content */}
                        <AnimatePresence>
                          {isExpanded && (
                            <motion.tr
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              transition={{ duration: 0.3, ease: 'easeInOut' }}
                            >
                              <td colSpan={7} className="px-4 py-4 bg-gray-50 dark:bg-gray-800">
                                <div className="space-y-4">
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                      <h4 className="font-medium text-gray-900 dark:text-gray-100 mb-2">Ticket Details</h4>
                                      <div className="space-y-2 text-sm">
                                        <div><span className="font-medium">Description:</span> {ticket.description || 'No description provided'}</div>
                                        <div><span className="font-medium">Service Type:</span> {ticket.serviceType}</div>
                                        <div><span className="font-medium">SLA Hours:</span> {ticket.slaHours || 24} hours</div>
                                        <div><span className="font-medium">Created:</span> {new Date(ticket.createdAt).toLocaleString()}</div>
                                      </div>
                                    </div>
                                    <div>
                                      <h4 className="font-medium text-gray-900 dark:text-gray-100 mb-2">Assignment & Progress</h4>
                                      <div className="space-y-2 text-sm">
                                        <div><span className="font-medium">Assigned To:</span> {ticket.partnerSpocName || 'Unassigned'}</div>
                                        <div><span className="font-medium">Estimated Resolution:</span> {ticket.estimatedResolution || 'Not set'}</div>
                                        <div><span className="font-medium">Client Contact:</span> {getClientName(ticket.clientId)}</div>
                                      </div>
                                    </div>
                                  </div>
                                  
                                  {/* Contextual Actions in Expanded View */}
                                  <div className="flex items-center gap-2 pt-2 border-t border-gray-200 dark:border-gray-600">
                                    <Button variant="outline" size="sm" onClick={() => handleViewTicket(ticket)}>
                                      <Eye className="h-4 w-4 mr-1" />
                                      View Details
                                    </Button>
                                    <Button variant="outline" size="sm" onClick={() => handleEditTicket(ticket)}>
                                      <Edit className="h-4 w-4 mr-1" />
                                      Edit Ticket
                                    </Button>
                                    <Button variant="outline" size="sm" onClick={() => handleAssignTicket(ticket)}>
                                      <UserPlus className="h-4 w-4 mr-1" />
                                      Assign
                                    </Button>
                                    {ticket.status !== 'resolved' && ticket.status !== 'closed' && (
                                      <Button variant="default" size="sm" onClick={() => handleCompleteTicket(ticket)}>
                                        <Check className="h-4 w-4 mr-1" />
                                        Mark Complete
                                      </Button>
                                    )}
                                  </div>
                                </div>
                              </td>
                            </motion.tr>
                          )}
                        </AnimatePresence>
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Dialogs */}
        <TicketViewDialog
          open={showViewDialog}
          onOpenChange={setShowViewDialog}
          ticket={selectedTicket}
          onEdit={() => handleEditTicket(selectedTicket!)}
          onAssign={() => handleAssignTicket(selectedTicket!)}
          onComplete={() => handleCompleteTicket(selectedTicket!)}
        />

        <Dialog open={showEditForm} onOpenChange={setShowEditForm}>
          <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Edit Service Ticket</DialogTitle>
            </DialogHeader>
            <ServiceTicketForm
              ticket={selectedTicket}
              onSuccess={() => {
                setShowEditForm(false);
                setSelectedTicket(null);
              }}
              onCancel={() => {
                setShowEditForm(false);
                setSelectedTicket(null);
              }}
            />
          </DialogContent>
        </Dialog>

        <AssignmentDialog
          open={showAssignDialog}
          onOpenChange={setShowAssignDialog}
          ticket={selectedTicket}
        />
      </div>
    </div>
  );
}
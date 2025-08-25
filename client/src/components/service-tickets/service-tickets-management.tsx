import React, { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import DataTable from '@/components/ui/data-table';
import ServiceTicketForm from './service-ticket-form';
import TicketViewDialog from './ticket-view-dialog';
import AssignmentDialog from './assignment-dialog';
import { Clock, AlertTriangle, CheckCircle, XCircle, Filter, Plus, Eye, Edit, UserPlus, Check, Calendar, User } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

export default function ServiceTicketsManagement() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Dialog states
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showEditForm, setShowEditForm] = useState(false);
  const [showViewDialog, setShowViewDialog] = useState(false);
  const [showAssignDialog, setShowAssignDialog] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<any>(null);
  
  // Filters
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterPriority, setFilterPriority] = useState<string>('all');

  // Fetch tickets from API
  const { data: tickets = [], refetch: refetchTickets } = useQuery({
    queryKey: ['/api/service-tickets'],
    queryFn: async () => {
      const response = await fetch('/api/service-tickets');
      return response.json();
    },
  });

  // Fetch clients for display names
  const { data: clients = [] } = useQuery({
    queryKey: ['/api/active-clients'],
    queryFn: async () => {
      const response = await fetch('/api/active-clients');
      return response.json();
    },
  });

  // Complete ticket mutation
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
      setShowViewDialog(false);
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to complete service ticket',
        variant: 'destructive',
      });
    },
  });

  // Helper functions
  const getClientName = (clientId: string) => {
    const client = clients.find((c: any) => c.id === clientId || c.clientId === clientId);
    return client?.companyName || clientId;
  };

  const calculateAge = (createdAt: string): number => {
    return Math.floor((Date.now() - new Date(createdAt).getTime()) / 3600000);
  };

  const getSLAStatus = (ticket: any) => {
    const ageHours = calculateAge(ticket.createdAt);
    const remainingHours = (ticket.slaHours || 24) - ageHours;
    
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
    
    if (remainingHours <= (ticket.slaHours || 24) * 0.2) {
      return {
        label: 'Critical',
        className: 'bg-orange-100 text-orange-800 border-orange-300',
        icon: AlertTriangle,
        severity: 2
      };
    }
    
    if (remainingHours <= (ticket.slaHours || 24) * 0.5) {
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

  // Action handlers
  const handleViewTicket = (ticket: any) => {
    setSelectedTicket({ ...ticket, clientName: getClientName(ticket.clientId) });
    setShowViewDialog(true);
  };

  const handleEditTicket = (ticket: any) => {
    setSelectedTicket(ticket);
    setShowEditForm(true);
    setShowViewDialog(false);
  };

  const handleAssignTicket = (ticket: any) => {
    setSelectedTicket(ticket);
    setShowAssignDialog(true);
    setShowViewDialog(false);
  };

  const handleCompleteTicket = (ticket: any) => {
    completeTicketMutation.mutate(ticket.id);
  };

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case 'critical':
        return <Badge className="bg-red-100 text-red-800 border-red-300">Critical</Badge>;
      case 'high':
        return <Badge className="bg-orange-100 text-orange-800 border-orange-300">High</Badge>;
      case 'medium':
        return <Badge className="bg-blue-100 text-blue-800 border-blue-300">Medium</Badge>;
      case 'low':
        return <Badge className="bg-green-100 text-green-800 border-green-300">Low</Badge>;
      default:
        return <Badge variant="secondary">{priority}</Badge>;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'open':
        return <Badge className="bg-yellow-100 text-yellow-800 border-yellow-300">Open</Badge>;
      case 'in-progress':
        return <Badge className="bg-blue-100 text-blue-800 border-blue-300">In Progress</Badge>;
      case 'resolved':
        return <Badge className="bg-green-100 text-green-800 border-green-300">Resolved</Badge>;
      case 'closed':
        return <Badge className="bg-gray-100 text-gray-800 border-gray-300">Closed</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  // Filter tickets based on status and priority
  const filteredTickets = tickets.filter((ticket: any) => {
    const statusMatch = filterStatus === 'all' || ticket.status === filterStatus;
    const priorityMatch = filterPriority === 'all' || ticket.priority === filterPriority;
    return statusMatch && priorityMatch;
  });

  // Data table configuration
  const columns = [
    {
      key: 'ticketId',
      label: 'Ticket ID',
      render: (value: string, row: any) => (
        <span className="font-mono text-sm">{value || row.id}</span>
      ),
    },
    {
      key: 'clientId',
      label: 'Client',
      render: (value: string) => (
        <span className="text-sm">{getClientName(value)}</span>
      ),
    },
    {
      key: 'serviceType',
      label: 'Service Type',
      render: (value: string) => (
        <span className="text-sm">{value || 'N/A'}</span>
      ),
    },
    {
      key: 'priority',
      label: 'Priority',
      render: (value: string) => getPriorityBadge(value),
    },
    {
      key: 'status',
      label: 'Status',
      render: (value: string) => getStatusBadge(value),
    },
    {
      key: 'createdAt',
      label: 'Age',
      render: (value: string) => (
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-gray-400" />
          <span className="text-sm">
            {value ? formatDistanceToNow(new Date(value), { addSuffix: true }) : 'Unknown'}
          </span>
        </div>
      ),
    },
    {
      key: 'slaHours',
      label: 'SLA Status',
      render: (value: number, row: any) => {
        const slaStatus = getSLAStatus(row);
        const Icon = slaStatus.icon;
        return (
          <div className={`flex items-center gap-2 text-sm ${slaStatus.className.includes('red') ? 'text-red-600' : slaStatus.className.includes('orange') ? 'text-orange-600' : slaStatus.className.includes('yellow') ? 'text-yellow-600' : 'text-blue-600'}`}>
            <Icon className="h-4 w-4" />
            <span>{slaStatus.label}</span>
          </div>
        );
      },
    },
    {
      key: 'partnerSpocName',
      label: 'Assigned To',
      render: (value: string, row: any) => (
        <div className="flex items-center gap-2">
          <User className="h-4 w-4 text-gray-400" />
          <span className="text-sm">{value || 'Unassigned'}</span>
        </div>
      ),
    },
  ];

  const actions = [
    {
      label: 'View',
      variant: 'outline' as const,
      onClick: handleViewTicket,
    },
    {
      label: 'Edit',
      variant: 'outline' as const,
      onClick: handleEditTicket,
    },
    {
      label: 'Assign',
      variant: 'outline' as const,
      onClick: handleAssignTicket,
    },
    {
      label: 'Complete',
      variant: 'default' as const,
      onClick: handleCompleteTicket,
    },
  ];

  // Calculate SLA statistics
  const slaStats = {
    onTrack: filteredTickets.filter((t: any) => getSLAStatus(t).severity === 0).length,
    atRisk: filteredTickets.filter((t: any) => getSLAStatus(t).severity === 1).length,
    critical: filteredTickets.filter((t: any) => getSLAStatus(t).severity === 2).length,
    breached: filteredTickets.filter((t: any) => getSLAStatus(t).severity === 3).length,
  };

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
          <Dialog open={showCreateForm} onOpenChange={setShowCreateForm}>
            <DialogTrigger asChild>
              <Button className="flex items-center gap-2" data-testid="button-create-ticket">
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

        {/* SLA Overview Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">On Track</p>
                  <p className="text-2xl font-bold text-green-600">{slaStats.onTrack}</p>
                </div>
                <CheckCircle className="h-8 w-8 text-green-600" />
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">At Risk</p>
                  <p className="text-2xl font-bold text-yellow-600">{slaStats.atRisk}</p>
                </div>
                <Clock className="h-8 w-8 text-yellow-600" />
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Critical</p>
                  <p className="text-2xl font-bold text-orange-600">{slaStats.critical}</p>
                </div>
                <AlertTriangle className="h-8 w-8 text-orange-600" />
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Breached</p>
                  <p className="text-2xl font-bold text-red-600">{slaStats.breached}</p>
                </div>
                <XCircle className="h-8 w-8 text-red-600" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4" />
                <span className="text-sm font-medium">Filters:</span>
              </div>
              
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-40" data-testid="filter-status">
                  <SelectValue placeholder="All Status" />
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
                <SelectTrigger className="w-40" data-testid="filter-priority">
                  <SelectValue placeholder="All Priority" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Priority</SelectItem>
                  <SelectItem value="critical">Critical</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                </SelectContent>
              </Select>

              <Button 
                variant="outline" 
                onClick={() => {
                  setFilterStatus('all');
                  setFilterPriority('all');
                }}
                data-testid="button-clear-filters"
              >
                Clear Filters
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Service Tickets Data Table */}
        <DataTable
          endpoint="/api/service-tickets"
          columns={columns}
          title="All Service Tickets"
          searchPlaceholder="Search tickets by ID, client, or description..."
          actions={actions}
        />

        {/* Dialogs */}
        <TicketViewDialog
          open={showViewDialog}
          onOpenChange={setShowViewDialog}
          ticket={selectedTicket}
          onEdit={() => handleEditTicket(selectedTicket)}
          onAssign={() => handleAssignTicket(selectedTicket)}
          onComplete={() => handleCompleteTicket(selectedTicket)}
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
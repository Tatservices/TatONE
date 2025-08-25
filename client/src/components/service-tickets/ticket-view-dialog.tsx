import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Clock, AlertTriangle, CheckCircle, User, Calendar, Building } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface TicketViewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ticket: any;
  onEdit?: () => void;
  onAssign?: () => void;
  onComplete?: () => void;
}

export default function TicketViewDialog({ 
  open, 
  onOpenChange, 
  ticket, 
  onEdit, 
  onAssign, 
  onComplete 
}: TicketViewDialogProps) {
  if (!ticket) return null;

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

  const getSLAStatus = () => {
    if (!ticket.createdAt || !ticket.slaHours) return null;
    
    const createdTime = new Date(ticket.createdAt).getTime();
    const currentTime = Date.now();
    const elapsedHours = (currentTime - createdTime) / (1000 * 60 * 60);
    const remainingHours = ticket.slaHours - elapsedHours;

    if (ticket.status === 'resolved' || ticket.status === 'closed') {
      return (
        <div className="flex items-center gap-2 text-green-600">
          <CheckCircle className="h-4 w-4" />
          <span className="text-sm font-medium">Completed</span>
        </div>
      );
    }

    if (remainingHours <= 0) {
      return (
        <div className="flex items-center gap-2 text-red-600">
          <AlertTriangle className="h-4 w-4" />
          <span className="text-sm font-medium">SLA Breached</span>
        </div>
      );
    }

    if (remainingHours <= ticket.slaHours * 0.2) {
      return (
        <div className="flex items-center gap-2 text-orange-600">
          <Clock className="h-4 w-4" />
          <span className="text-sm font-medium">Critical ({Math.ceil(remainingHours)}h remaining)</span>
        </div>
      );
    }

    return (
      <div className="flex items-center gap-2 text-blue-600">
        <Clock className="h-4 w-4" />
        <span className="text-sm font-medium">On Track ({Math.ceil(remainingHours)}h remaining)</span>
      </div>
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <span>Service Ticket Details</span>
            <div className="flex gap-2">
              {getPriorityBadge(ticket.priority)}
              {getStatusBadge(ticket.status)}
            </div>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Basic Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                <Building className="h-4 w-4" />
                <span>Ticket ID</span>
              </div>
              <p className="font-mono text-sm font-medium">{ticket.ticketId || ticket.id}</p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                <Calendar className="h-4 w-4" />
                <span>Created</span>
              </div>
              <p className="text-sm">
                {ticket.createdAt ? formatDistanceToNow(new Date(ticket.createdAt), { addSuffix: true }) : 'Unknown'}
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                <Building className="h-4 w-4" />
                <span>Client</span>
              </div>
              <p className="text-sm font-medium">{ticket.clientName || ticket.clientId}</p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                <User className="h-4 w-4" />
                <span>Assigned To</span>
              </div>
              <p className="text-sm">
                {ticket.partnerSpocName || ticket.assignedTo || 'Unassigned'}
              </p>
            </div>
          </div>

          {/* SLA Information */}
          <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <h4 className="text-sm font-medium mb-2">SLA Information</h4>
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  SLA: {ticket.slaHours || 24} hours ({ticket.slaDays || 1} days)
                </p>
              </div>
              {getSLAStatus()}
            </div>
          </div>

          {/* Service Information */}
          <div>
            <h4 className="text-sm font-medium mb-3">Service Information</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm text-gray-600 dark:text-gray-400">Service Type</label>
                <p className="text-sm font-medium">{ticket.serviceType || 'N/A'}</p>
              </div>
              <div>
                <label className="text-sm text-gray-600 dark:text-gray-400">Service Category</label>
                <p className="text-sm font-medium">{ticket.serviceCategory || 'N/A'}</p>
              </div>
              {ticket.serviceSubCategory && (
                <div className="md:col-span-2">
                  <label className="text-sm text-gray-600 dark:text-gray-400">Service Sub-Category</label>
                  <p className="text-sm font-medium">{ticket.serviceSubCategory}</p>
                </div>
              )}
            </div>
          </div>

          {/* Customer Statement */}
          <div>
            <h4 className="text-sm font-medium mb-2">Customer Statement</h4>
            <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <p className="text-sm">{ticket.clientCustomerStatement || 'No customer statement provided'}</p>
            </div>
          </div>

          {/* Internal Description */}
          {ticket.description && (
            <div>
              <h4 className="text-sm font-medium mb-2">Internal Description</h4>
              <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                <p className="text-sm">{ticket.description}</p>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t">
            {ticket.status !== 'resolved' && ticket.status !== 'closed' && (
              <>
                <Button 
                  variant="outline" 
                  onClick={onAssign}
                  data-testid="button-assign-from-view"
                >
                  {ticket.assignedPartnerId ? 'Reassign' : 'Assign'}
                </Button>
                <Button 
                  variant="outline" 
                  onClick={onComplete}
                  data-testid="button-complete-from-view"
                >
                  Mark Complete
                </Button>
              </>
            )}
            <Button 
              onClick={onEdit}
              data-testid="button-edit-from-view"
            >
              Edit Ticket
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
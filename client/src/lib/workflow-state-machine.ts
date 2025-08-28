// State machine for car rental workflow progression
export type WorkflowState = 
  | 'pending'
  | 'confirmed'
  | 'vendor_assigned'
  | 'vehicle_allocated'
  | 'driver_assigned'
  | 'trip_started'
  | 'trip_in_progress'
  | 'trip_completed'
  | 'feedback_pending'
  | 'closed'
  | 'cancelled';

export type WorkflowEvent = 
  | 'CONFIRM'
  | 'ASSIGN_VENDOR'
  | 'ALLOCATE_VEHICLE'
  | 'ASSIGN_DRIVER'
  | 'START_TRIP'
  | 'COMPLETE_TRIP'
  | 'SUBMIT_FEEDBACK'
  | 'CLOSE'
  | 'CANCEL';

export interface WorkflowTransition {
  from: WorkflowState;
  to: WorkflowState;
  event: WorkflowEvent;
  guard?: (data: any) => boolean;
  action?: (data: any) => Promise<void>;
}

export interface WorkflowContext {
  bookingId: string;
  vendorId?: string;
  vehicleId?: string;
  driverId?: string;
  startTime?: Date;
  endTime?: Date;
  feedback?: any;
  metadata?: Record<string, any>;
}

class WorkflowStateMachine {
  private transitions: WorkflowTransition[] = [
    // From pending
    { from: 'pending', to: 'confirmed', event: 'CONFIRM' },
    { from: 'pending', to: 'cancelled', event: 'CANCEL' },
    
    // From confirmed
    { from: 'confirmed', to: 'vendor_assigned', event: 'ASSIGN_VENDOR', 
      guard: (ctx) => !!ctx.vendorId },
    { from: 'confirmed', to: 'cancelled', event: 'CANCEL' },
    
    // From vendor_assigned
    { from: 'vendor_assigned', to: 'vehicle_allocated', event: 'ALLOCATE_VEHICLE',
      guard: (ctx) => !!ctx.vehicleId },
    { from: 'vendor_assigned', to: 'cancelled', event: 'CANCEL' },
    
    // From vehicle_allocated
    { from: 'vehicle_allocated', to: 'driver_assigned', event: 'ASSIGN_DRIVER',
      guard: (ctx) => !!ctx.driverId },
    { from: 'vehicle_allocated', to: 'cancelled', event: 'CANCEL' },
    
    // From driver_assigned
    { from: 'driver_assigned', to: 'trip_started', event: 'START_TRIP' },
    { from: 'driver_assigned', to: 'cancelled', event: 'CANCEL' },
    
    // From trip_started
    { from: 'trip_started', to: 'trip_in_progress', event: 'START_TRIP' },
    { from: 'trip_started', to: 'trip_completed', event: 'COMPLETE_TRIP' },
    
    // From trip_in_progress
    { from: 'trip_in_progress', to: 'trip_completed', event: 'COMPLETE_TRIP' },
    
    // From trip_completed
    { from: 'trip_completed', to: 'feedback_pending', event: 'SUBMIT_FEEDBACK' },
    { from: 'trip_completed', to: 'closed', event: 'CLOSE' },
    
    // From feedback_pending
    { from: 'feedback_pending', to: 'closed', event: 'CLOSE' },
    
    // Cancel is allowed from most states
  ];

  canTransition(from: WorkflowState, event: WorkflowEvent, context: WorkflowContext): boolean {
    const transition = this.transitions.find(t => t.from === from && t.event === event);
    if (!transition) return false;
    
    // Check guard condition if present
    if (transition.guard && !transition.guard(context)) {
      return false;
    }
    
    return true;
  }

  getNextState(from: WorkflowState, event: WorkflowEvent, context: WorkflowContext): WorkflowState | null {
    if (!this.canTransition(from, event, context)) {
      return null;
    }
    
    const transition = this.transitions.find(t => t.from === from && t.event === event);
    return transition?.to || null;
  }

  async executeTransition(
    from: WorkflowState, 
    event: WorkflowEvent, 
    context: WorkflowContext
  ): Promise<{ success: boolean; newState?: WorkflowState; error?: string }> {
    try {
      if (!this.canTransition(from, event, context)) {
        return { 
          success: false, 
          error: `Invalid transition: ${from} -> ${event}` 
        };
      }

      const transition = this.transitions.find(t => t.from === from && t.event === event);
      if (!transition) {
        return { 
          success: false, 
          error: `No transition found for ${from} -> ${event}` 
        };
      }

      // Execute action if present
      if (transition.action) {
        await transition.action(context);
      }

      return { 
        success: true, 
        newState: transition.to 
      };
    } catch (error) {
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      };
    }
  }

  getValidEvents(from: WorkflowState): WorkflowEvent[] {
    return this.transitions
      .filter(t => t.from === from)
      .map(t => t.event);
  }

  getStateProgress(state: WorkflowState): number {
    const progressMap: Record<WorkflowState, number> = {
      'pending': 0,
      'confirmed': 10,
      'vendor_assigned': 25,
      'vehicle_allocated': 40,
      'driver_assigned': 55,
      'trip_started': 70,
      'trip_in_progress': 80,
      'trip_completed': 90,
      'feedback_pending': 95,
      'closed': 100,
      'cancelled': 0
    };
    return progressMap[state] || 0;
  }

  getStateDisplayName(state: WorkflowState): string {
    const displayNames: Record<WorkflowState, string> = {
      'pending': 'Pending Confirmation',
      'confirmed': 'Confirmed',
      'vendor_assigned': 'Vendor Assigned',
      'vehicle_allocated': 'Vehicle Allocated',
      'driver_assigned': 'Driver Assigned',
      'trip_started': 'Trip Started',
      'trip_in_progress': 'Trip In Progress',
      'trip_completed': 'Trip Completed',
      'feedback_pending': 'Feedback Pending',
      'closed': 'Closed',
      'cancelled': 'Cancelled'
    };
    return displayNames[state] || state;
  }

  getStateColor(state: WorkflowState): string {
    const colorMap: Record<WorkflowState, string> = {
      'pending': 'bg-yellow-100 text-yellow-800',
      'confirmed': 'bg-blue-100 text-blue-800',
      'vendor_assigned': 'bg-purple-100 text-purple-800',
      'vehicle_allocated': 'bg-indigo-100 text-indigo-800',
      'driver_assigned': 'bg-cyan-100 text-cyan-800',
      'trip_started': 'bg-orange-100 text-orange-800',
      'trip_in_progress': 'bg-amber-100 text-amber-800',
      'trip_completed': 'bg-green-100 text-green-800',
      'feedback_pending': 'bg-teal-100 text-teal-800',
      'closed': 'bg-gray-100 text-gray-800',
      'cancelled': 'bg-red-100 text-red-800'
    };
    return colorMap[state] || 'bg-gray-100 text-gray-800';
  }
}

// Singleton instance
export const workflowStateMachine = new WorkflowStateMachine();

// React hook for using workflow state machine
export const useWorkflowStateMachine = () => {
  return {
    canTransition: workflowStateMachine.canTransition.bind(workflowStateMachine),
    getNextState: workflowStateMachine.getNextState.bind(workflowStateMachine),
    executeTransition: workflowStateMachine.executeTransition.bind(workflowStateMachine),
    getValidEvents: workflowStateMachine.getValidEvents.bind(workflowStateMachine),
    getStateProgress: workflowStateMachine.getStateProgress.bind(workflowStateMachine),
    getStateDisplayName: workflowStateMachine.getStateDisplayName.bind(workflowStateMachine),
    getStateColor: workflowStateMachine.getStateColor.bind(workflowStateMachine)
  };
};
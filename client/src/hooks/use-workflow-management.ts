// React hook for managing workflow state with modal controls
import { useState, useCallback } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { WorkflowState, WorkflowEvent, WorkflowContext, useWorkflowStateMachine } from '@/lib/workflow-state-machine';

interface ModalState {
  vendorAssignment: boolean;
  driverAssignment: boolean;
  tripCompletion: boolean;
  feedback: boolean;
  edit: boolean;
  billPreview: boolean;
}

interface UseWorkflowManagementOptions {
  bookingId: string;
  initialState: WorkflowState;
  onStateChange?: (newState: WorkflowState) => void;
}

export const useWorkflowManagement = ({ 
  bookingId, 
  initialState, 
  onStateChange 
}: UseWorkflowManagementOptions) => {
  const queryClient = useQueryClient();
  const stateMachine = useWorkflowStateMachine();
  
  // Modal state management
  const [modals, setModals] = useState<ModalState>({
    vendorAssignment: false,
    driverAssignment: false,
    tripCompletion: false,
    feedback: false,
    edit: false,
    billPreview: false
  });

  // Current workflow state
  const [currentState, setCurrentState] = useState<WorkflowState>(initialState);
  
  // Workflow context
  const [context, setContext] = useState<WorkflowContext>({
    bookingId
  });

  // State transition mutation
  const transitionMutation = useMutation({
    mutationFn: async ({
      event,
      newContext
    }: {
      event: WorkflowEvent;
      newContext?: Partial<WorkflowContext>;
    }) => {
      const updatedContext = { ...context, ...newContext };
      
      const result = await stateMachine.executeTransition(
        currentState,
        event,
        updatedContext
      );

      if (!result.success) {
        throw new Error(result.error || 'Transition failed');
      }

      // Update booking in database
      const response = await fetch(`/api/car-rentals/${bookingId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status: result.newState,
          metadata: updatedContext.metadata
        })
      });

      if (!response.ok) {
        throw new Error('Failed to update booking status');
      }

      return { newState: result.newState!, updatedContext };
    },
    onSuccess: ({ newState, updatedContext }) => {
      setCurrentState(newState);
      setContext(updatedContext);
      onStateChange?.(newState);
      
      // Invalidate relevant queries
      queryClient.invalidateQueries({ queryKey: ['/api/car-rentals'] });
      queryClient.invalidateQueries({ queryKey: [`/api/car-rentals/${bookingId}`] });
      
      toast({
        title: 'Status Updated',
        description: `Booking status changed to ${stateMachine.getStateDisplayName(newState)}`,
      });
    },
    onError: (error) => {
      toast({
        variant: 'destructive',
        title: 'Update Failed',
        description: error instanceof Error ? error.message : 'Failed to update booking status',
      });
    }
  });

  // Modal control functions
  const openModal = useCallback((modalName: keyof ModalState) => {
    setModals(prev => ({ ...prev, [modalName]: true }));
  }, []);

  const closeModal = useCallback((modalName: keyof ModalState) => {
    setModals(prev => ({ ...prev, [modalName]: false }));
  }, []);

  const closeAllModals = useCallback(() => {
    setModals({
      vendorAssignment: false,
      driverAssignment: false,
      tripCompletion: false,
      feedback: false,
      edit: false,
      billPreview: false
    });
  }, []);

  // Workflow action functions
  const assignVendor = useCallback(async (vendorId: string) => {
    await transitionMutation.mutateAsync({
      event: 'ASSIGN_VENDOR',
      newContext: { vendorId }
    });
    closeModal('vendorAssignment');
  }, [transitionMutation, closeModal]);

  const assignDriver = useCallback(async (driverId: string, vehicleId: string) => {
    await transitionMutation.mutateAsync({
      event: 'ASSIGN_DRIVER',
      newContext: { driverId, vehicleId }
    });
    closeModal('driverAssignment');
  }, [transitionMutation, closeModal]);

  const startTrip = useCallback(async () => {
    await transitionMutation.mutateAsync({
      event: 'START_TRIP',
      newContext: { startTime: new Date() }
    });
  }, [transitionMutation]);

  const completeTrip = useCallback(async (completionData: any) => {
    await transitionMutation.mutateAsync({
      event: 'COMPLETE_TRIP',
      newContext: { 
        endTime: new Date(),
        metadata: { ...context.metadata, completion: completionData }
      }
    });
    closeModal('tripCompletion');
  }, [transitionMutation, context.metadata, closeModal]);

  const submitFeedback = useCallback(async (feedbackData: any) => {
    await transitionMutation.mutateAsync({
      event: 'SUBMIT_FEEDBACK',
      newContext: { 
        feedback: feedbackData,
        metadata: { ...context.metadata, feedback: feedbackData }
      }
    });
    closeModal('feedback');
  }, [transitionMutation, context.metadata, closeModal]);

  const confirmBooking = useCallback(async () => {
    await transitionMutation.mutateAsync({
      event: 'CONFIRM'
    });
  }, [transitionMutation]);

  const cancelBooking = useCallback(async (reason?: string) => {
    await transitionMutation.mutateAsync({
      event: 'CANCEL',
      newContext: {
        metadata: { ...context.metadata, cancellationReason: reason }
      }
    });
  }, [transitionMutation, context.metadata]);

  // Check what actions are available
  const availableEvents = stateMachine.getValidEvents(currentState);
  const progress = stateMachine.getStateProgress(currentState);
  const displayName = stateMachine.getStateDisplayName(currentState);
  const stateColor = stateMachine.getStateColor(currentState);

  return {
    // State information
    currentState,
    displayName,
    stateColor,
    progress,
    context,
    availableEvents,
    
    // Modal state
    modals,
    openModal,
    closeModal,
    closeAllModals,
    
    // Workflow actions
    assignVendor,
    assignDriver,
    startTrip,
    completeTrip,
    submitFeedback,
    confirmBooking,
    cancelBooking,
    
    // State machine utilities
    canTransition: (event: WorkflowEvent) => 
      stateMachine.canTransition(currentState, event, context),
    getNextState: (event: WorkflowEvent) => 
      stateMachine.getNextState(currentState, event, context),
    
    // Loading state
    isTransitioning: transitionMutation.isPending,
    transitionError: transitionMutation.error,
    
    // Update context manually
    updateContext: (updates: Partial<WorkflowContext>) => {
      setContext(prev => ({ ...prev, ...updates }));
    }
  };
};
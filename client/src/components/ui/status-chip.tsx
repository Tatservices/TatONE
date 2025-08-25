import { cn } from "@/lib/utils";

interface StatusChipProps {
  status: string;
  variant?: 'default' | 'sm';
  className?: string;
}

const statusConfig = {
  // Enquiry statuses
  'new': { bg: 'bg-blue-100 dark:bg-blue-900/20', text: 'text-blue-700 dark:text-blue-300', label: 'New' },
  'pending': { bg: 'bg-yellow-100 dark:bg-yellow-900/20', text: 'text-yellow-700 dark:text-yellow-300', label: 'Pending' },
  'in_review': { bg: 'bg-purple-100 dark:bg-purple-900/20', text: 'text-purple-700 dark:text-purple-300', label: 'In Review' },
  'converted': { bg: 'bg-green-100 dark:bg-green-900/20', text: 'text-green-700 dark:text-green-300', label: 'Converted' },
  'rejected': { bg: 'bg-red-100 dark:bg-red-900/20', text: 'text-red-700 dark:text-red-300', label: 'Rejected' },
  
  // General statuses
  'active': { bg: 'bg-green-100 dark:bg-green-900/20', text: 'text-green-700 dark:text-green-300', label: 'Active' },
  'inactive': { bg: 'bg-gray-100 dark:bg-gray-900/20', text: 'text-gray-700 dark:text-gray-300', label: 'Inactive' },
  'completed': { bg: 'bg-green-100 dark:bg-green-900/20', text: 'text-green-700 dark:text-green-300', label: 'Completed' },
  
  // Ticket statuses
  'open': { bg: 'bg-red-100 dark:bg-red-900/20', text: 'text-red-700 dark:text-red-300', label: 'Open' },
  'in_progress': { bg: 'bg-blue-100 dark:bg-blue-900/20', text: 'text-blue-700 dark:text-blue-300', label: 'In Progress' },
  'resolved': { bg: 'bg-green-100 dark:bg-green-900/20', text: 'text-green-700 dark:text-green-300', label: 'Resolved' },
  'closed': { bg: 'bg-gray-100 dark:bg-gray-900/20', text: 'text-gray-700 dark:text-gray-300', label: 'Closed' },
  
  // Priority levels
  'low': { bg: 'bg-green-100 dark:bg-green-900/20', text: 'text-green-700 dark:text-green-300', label: 'Low' },
  'medium': { bg: 'bg-yellow-100 dark:bg-yellow-900/20', text: 'text-yellow-700 dark:text-yellow-300', label: 'Medium' },
  'high': { bg: 'bg-orange-100 dark:bg-orange-900/20', text: 'text-orange-700 dark:text-orange-300', label: 'High' },
  'urgent': { bg: 'bg-red-100 dark:bg-red-900/20', text: 'text-red-700 dark:text-red-300', label: 'Urgent' },
  
  // Payment statuses
  'paid': { bg: 'bg-green-100 dark:bg-green-900/20', text: 'text-green-700 dark:text-green-300', label: 'Paid' },
  'unpaid': { bg: 'bg-red-100 dark:bg-red-900/20', text: 'text-red-700 dark:text-red-300', label: 'Unpaid' },
  'overdue': { bg: 'bg-red-100 dark:bg-red-900/20', text: 'text-red-700 dark:text-red-300', label: 'Overdue' },
  'partial': { bg: 'bg-yellow-100 dark:bg-yellow-900/20', text: 'text-yellow-700 dark:text-yellow-300', label: 'Partial' },
};

export function StatusChip({ status, variant = 'default', className }: StatusChipProps) {
  const config = statusConfig[status.toLowerCase() as keyof typeof statusConfig] || statusConfig.new;
  
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full font-medium",
        variant === 'sm' ? "px-2 py-0.5 text-xs" : "px-2.5 py-1 text-sm",
        config.bg,
        config.text,
        className
      )}
    >
      {config.label}
    </span>
  );
}
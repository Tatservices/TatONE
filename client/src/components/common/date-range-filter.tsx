import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Calendar, Filter } from "lucide-react";

interface DateRangeFilterProps {
  value: string;
  onChange: (value: string) => void;
  className?: string;
  placeholder?: string;
  showIcon?: boolean;
  variant?: "default" | "compact";
}

export const DATE_RANGE_OPTIONS = [
  { value: "all", label: "All Time", description: "Show all records" },
  { value: "today", label: "Today", description: "Last 24 hours" },
  { value: "yesterday", label: "Yesterday", description: "Previous day" },
  { value: "week", label: "Last Week", description: "Last 7 days" },
  { value: "month", label: "Last Month", description: "Last 30 days" },
  { value: "quarter", label: "Last Quarter", description: "Last 90 days" },
  { value: "year", label: "Last Year", description: "Last 365 days" },
  { value: "current_week", label: "This Week", description: "Current week (Mon-Sun)" },
  { value: "current_month", label: "This Month", description: "Current calendar month" },
  { value: "current_quarter", label: "This Quarter", description: "Current business quarter" },
];

export function DateRangeFilter({ 
  value, 
  onChange, 
  className = "", 
  placeholder = "Select date range",
  showIcon = true,
  variant = "default"
}: DateRangeFilterProps) {
  const selectedOption = DATE_RANGE_OPTIONS.find(option => option.value === value);

  if (variant === "compact") {
    return (
      <div className={`flex items-center gap-2 ${className}`}>
        {showIcon && <Filter className="w-4 h-4 text-gray-500" />}
        <Select value={value} onValueChange={onChange}>
          <SelectTrigger className="w-[140px] h-8 text-xs">
            <SelectValue placeholder="Filter" />
          </SelectTrigger>
          <SelectContent>
            {DATE_RANGE_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value} className="text-xs">
                <div className="flex flex-col">
                  <span className="font-medium">{option.label}</span>
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    );
  }

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {showIcon && <Calendar className="w-4 h-4 text-gray-500" />}
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="w-[200px]">
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {DATE_RANGE_OPTIONS.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              <div className="flex flex-col">
                <span className="font-medium">{option.label}</span>
                <span className="text-xs text-muted-foreground">{option.description}</span>
              </div>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {selectedOption && selectedOption.value !== "all" && (
        <Badge variant="outline" className="text-xs">
          {selectedOption.label}
        </Badge>
      )}
    </div>
  );
}

// Utility function to filter data based on date range
export function filterByDateRange<T extends { [key: string]: any }>(
  items: T[],
  dateRange: string,
  dateField: keyof T = 'createdAt'
): T[] {
  if (dateRange === 'all' || !items || items.length === 0) return items;

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  
  return items.filter(item => {
    const dateValue = item[dateField];
    if (!dateValue) return true; // Include items without dates
    
    // Handle both Date objects and string dates
    const itemDate = new Date(dateValue);
    
    // Skip invalid dates
    if (isNaN(itemDate.getTime())) return true;
    
    switch (dateRange) {
      case 'today':
        return itemDate >= today;
        
      case 'yesterday':
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);
        return itemDate >= yesterday && itemDate < today;
        
      case 'week':
        const weekAgo = new Date(today);
        weekAgo.setDate(weekAgo.getDate() - 7);
        return itemDate >= weekAgo;
        
      case 'month':
        const monthAgo = new Date(today);
        monthAgo.setDate(monthAgo.getDate() - 30);
        return itemDate >= monthAgo;
        
      case 'quarter':
        const quarterAgo = new Date(today);
        quarterAgo.setDate(quarterAgo.getDate() - 90);
        return itemDate >= quarterAgo;
        
      case 'year':
        const yearAgo = new Date(today);
        yearAgo.setFullYear(yearAgo.getFullYear() - 1);
        return itemDate >= yearAgo;
        
      case 'current_week':
        const startOfWeek = new Date(today);
        startOfWeek.setDate(today.getDate() - today.getDay() + 1); // Monday
        return itemDate >= startOfWeek;
        
      case 'current_month':
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        return itemDate >= startOfMonth;
        
      case 'current_quarter':
        const currentQuarter = Math.floor(now.getMonth() / 3);
        const startOfQuarter = new Date(now.getFullYear(), currentQuarter * 3, 1);
        return itemDate >= startOfQuarter;
        
      default:
        return true;
    }
  });
}

// Status filter options (reusable across modules)
export const STATUS_FILTER_OPTIONS = [
  { value: "all", label: "All Status" },
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
  { value: "pending", label: "Pending" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
  { value: "confirmed", label: "Confirmed" },
  { value: "in-progress", label: "In Progress" },
  { value: "resolved", label: "Resolved" },
];
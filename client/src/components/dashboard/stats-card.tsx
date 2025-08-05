import { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface StatsCardProps {
  title: string;
  value: string | number;
  icon: ReactNode;
  loading?: boolean;
  valueColor?: string;
}

export default function StatsCard({ title, value, icon, loading, valueColor = "text-gray-900" }: StatsCardProps) {
  return (
    <div className="tat-card p-6">
      <div className="flex items-center">
        <div className="p-3 rounded-full bg-gray-100">
          {icon}
        </div>
        <div className="ml-4">
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className={cn("text-2xl font-bold", valueColor)}>
            {loading ? "..." : value}
          </p>
        </div>
      </div>
    </div>
  );
}

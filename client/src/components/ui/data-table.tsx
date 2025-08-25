import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Download } from 'lucide-react';

interface DataTableColumn {
  key: string;
  label: string;
  render?: (value: any, row: any) => React.ReactNode;
}

interface DataTableAction {
  label: string;
  variant: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link';
  onClick: (row: any) => void;
}

interface DataTableProps {
  endpoint: string;
  columns: DataTableColumn[];
  title: string;
  searchPlaceholder?: string;
  actions?: DataTableAction[];
}

export default function DataTable({
  endpoint,
  columns,
  title,
  searchPlaceholder = "Search...",
  actions = []
}: DataTableProps) {
  const [rows, setRows] = useState<any[]>([]);
  const [q, setQ] = useState(localStorage.getItem(`${endpoint}:q`) || "");
  const [page, setPage] = useState(Number(localStorage.getItem(`${endpoint}:p`) || 1));
  const [pageSize, setPageSize] = useState(Number(localStorage.getItem(`${endpoint}:ps`) || 10));
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);

  // Persist filters to localStorage
  useEffect(() => { localStorage.setItem(`${endpoint}:q`, q); }, [q, endpoint]);
  useEffect(() => { localStorage.setItem(`${endpoint}:p`, String(page)); }, [page, endpoint]);
  useEffect(() => { localStorage.setItem(`${endpoint}:ps`, String(pageSize)); }, [pageSize, endpoint]);

  // Load data
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams({
          q: q,
          page: String(page),
          pageSize: String(pageSize)
        });
        
        const response = await fetch(`${endpoint}?${params}`);
        if (!response.ok) {
          // Fallback to empty data if API fails
          setRows([]);
          setTotal(0);
          return;
        }
        
        const data = await response.json();
        // Handle both paginated and simple array responses
        if (Array.isArray(data)) {
          setRows(data);
          setTotal(data.length);
        } else {
          setRows(data.items || data.data || []);
          setTotal(data.total || data.count || 0);
        }
      } catch (error) {
        console.error('DataTable fetch error:', error);
        setRows([]);
        setTotal(0);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [endpoint, q, page, pageSize]);

  const exportCsv = () => {
    const csvHeaders = columns.map(c => c.label).join(",");
    const csvRows = rows.map(row => 
      columns.map(col => {
        const value = row[col.key] ?? "";
        // Escape quotes and wrap in quotes if contains comma
        const escaped = String(value).replace(/"/g, '""');
        return escaped.includes(',') ? `"${escaped}"` : escaped;
      }).join(",")
    );
    
    const csv = [csvHeaders, ...csvRows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement("a");
    link.href = url;
    link.download = `${title.replace(/\s+/g, "_")}_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    URL.revokeObjectURL(url);
  };

  const maxPage = Math.ceil(total / pageSize);

  return (
    <div className="bg-white dark:bg-neutral-800 rounded-2xl shadow p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{title}</h3>
        <div className="flex items-center gap-3">
          <Input 
            value={q} 
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1); // Reset to first page on search
            }} 
            placeholder={searchPlaceholder} 
            className="h-9 w-64" 
          />
          <Button variant="outline" onClick={exportCsv} size="sm">
            <Download className="h-4 w-4 mr-2" />
            Export CSV
          </Button>
        </div>
      </div>

      <div className="overflow-auto rounded-lg border border-gray-200 dark:border-gray-700">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="bg-gray-50 dark:bg-neutral-700 border-b border-gray-200 dark:border-gray-600">
              {columns.map(col => (
                <th key={col.key} className="text-left px-4 py-3 font-medium text-gray-700 dark:text-gray-200">
                  {col.label}
                </th>
              ))}
              {actions.length > 0 && (
                <th className="text-left px-4 py-3 font-medium text-gray-700 dark:text-gray-200">
                  Actions
                </th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
            {loading ? (
              <tr>
                <td colSpan={columns.length + (actions.length > 0 ? 1 : 0)} className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                  Loading...
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length + (actions.length > 0 ? 1 : 0)} className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                  No results found
                </td>
              </tr>
            ) : (
              rows.map((row, i) => (
                <tr key={i} className="hover:bg-gray-50 dark:hover:bg-neutral-700/50">
                  {columns.map(col => (
                    <td key={col.key} className="px-4 py-3 text-gray-900 dark:text-gray-100">
                      {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '')}
                    </td>
                  ))}
                  {actions.length > 0 && (
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        {actions.map((action, actionIndex) => (
                          <Button
                            key={actionIndex}
                            variant={action.variant}
                            size="sm"
                            onClick={() => action.onClick(row)}
                            className="text-xs px-2 py-1"
                          >
                            {action.label}
                          </Button>
                        ))}
                      </div>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between mt-4 text-sm text-gray-600 dark:text-gray-400">
        <div className="flex items-center gap-2">
          <span>Rows per page:</span>
          <select 
            value={pageSize} 
            onChange={e => {
              setPageSize(Number(e.target.value));
              setPage(1);
            }} 
            className="bg-transparent border border-gray-300 dark:border-gray-600 rounded px-2 py-1 text-gray-900 dark:text-gray-100"
          >
            {[10, 20, 50, 100].map(n => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
          <span className="ml-4">
            Showing {Math.min((page - 1) * pageSize + 1, total)} to {Math.min(page * pageSize, total)} of {total} entries
          </span>
        </div>
        
        <div className="flex items-center gap-2">
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page <= 1}
          >
            Previous
          </Button>
          <span>Page {page} of {maxPage || 1}</span>
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => setPage(p => Math.min(maxPage, p + 1))}
            disabled={page >= maxPage}
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}
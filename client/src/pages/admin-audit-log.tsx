import React, { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Download, Search, Filter, Shield, UserCheck } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

interface AuditEvent {
  id: string;
  occurredAt: string;
  actorId: string;
  actorName: string;
  actorRole: string;
  action: string;
  module: string;
  entityId?: string;
  fileName?: string;
  rowCount?: number;
  errorsCount?: number;
  payloadHash?: string;
  ip?: string;
  userAgent?: string;
  success: boolean;
  message?: string;
}

export default function AdminAuditLog() {
  const [searchTerm, setSearchTerm] = useState("");
  const [actionFilter, setActionFilter] = useState("all");
  const [moduleFilter, setModuleFilter] = useState("all");
  const [page, setPage] = useState(1);
  const pageSize = 50;

  const { data: auditData, isLoading, error, refetch } = useQuery<{ rows: AuditEvent[]; pagination?: any }>({
    queryKey: ["/api/admin/audit", page, pageSize],
    retry: false,
  });

  const filteredLogs = React.useMemo(() => {
    if (!auditData?.rows) return [];
    
    return (auditData.rows || []).filter((log: AuditEvent) => {
      const matchesSearch = searchTerm === "" || 
        log.actorName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (log.message && log.message.toLowerCase().includes(searchTerm.toLowerCase()));
      
      const matchesAction = actionFilter === "all" || log.action === actionFilter;
      const matchesModule = moduleFilter === "all" || log.module === moduleFilter;
      
      return matchesSearch && matchesAction && matchesModule;
    });
  }, [auditData?.rows, searchTerm, actionFilter, moduleFilter]);

  const exportCSV = () => {
    const headers = [
      "Date", "Actor", "Role", "Action", "Module", "Rows", "Errors", "File", "Message", "IP", "Success"
    ];
    
    const csvData = filteredLogs.map((log: AuditEvent) => [
      new Date(log.occurredAt).toLocaleString(),
      log.actorName,
      log.actorRole,
      log.action,
      log.module,
      log.rowCount?.toString() || "",
      log.errorsCount?.toString() || "",
      log.fileName || "",
      log.message || "",
      log.ip || "",
      log.success ? "Yes" : "No"
    ]);
    
    const csv = [headers, ...csvData].map(row => row.join(",")).join("\n");
    
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `audit-log-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const getActionBadge = (action: string, success: boolean) => {
    const colors = {
      IMPORT: success ? "bg-blue-100 text-blue-800" : "bg-red-100 text-red-800",
      EXPORT: success ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800", 
      DELETE: success ? "bg-orange-100 text-orange-800" : "bg-red-100 text-red-800",
      CREATE: success ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800",
      UPDATE: success ? "bg-yellow-100 text-yellow-800" : "bg-red-100 text-red-800",
    };
    
    const color = colors[action as keyof typeof colors] || "bg-gray-100 text-gray-800";
    return <Badge className={color}>{action}</Badge>;
  };

  const getRoleBadge = (role: string) => {
    const colors = {
      admin: "bg-purple-100 text-purple-800",
      manager: "bg-blue-100 text-blue-800", 
      user: "bg-gray-100 text-gray-800",
      super_admin: "bg-red-100 text-red-800"
    };
    
    const color = colors[role as keyof typeof colors] || "bg-gray-100 text-gray-800";
    return <Badge className={color}>{role}</Badge>;
  };

  if (error) {
    return (
      <div className="p-6">
        <div className="text-center text-red-600">
          <Shield className="mx-auto h-12 w-12 mb-4" />
          <h2 className="text-lg font-semibold mb-2">Access Denied</h2>
          <p>You don't have permission to view the audit log.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Audit Log</h1>
          <p className="text-muted-foreground">Complete system activity tracking for compliance and security</p>
        </div>
        <div className="flex items-center space-x-2">
          <UserCheck className="h-5 w-5 text-muted-foreground" />
          <span className="text-sm text-muted-foreground">Admin Access Required</span>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Filter className="h-5 w-5" />
            <span>Filters</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4 items-center">
            <div className="flex items-center space-x-2">
              <Search className="h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by actor or message..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="max-w-sm"
                data-testid="input-search"
              />
            </div>
            
            <Select value={actionFilter} onValueChange={setActionFilter}>
              <SelectTrigger className="w-[160px]" data-testid="select-action-filter">
                <SelectValue placeholder="Filter Action" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Actions</SelectItem>
                <SelectItem value="IMPORT">Import</SelectItem>
                <SelectItem value="EXPORT">Export</SelectItem>
                <SelectItem value="DELETE">Delete</SelectItem>
                <SelectItem value="CREATE">Create</SelectItem>
                <SelectItem value="UPDATE">Update</SelectItem>
              </SelectContent>
            </Select>

            <Select value={moduleFilter} onValueChange={setModuleFilter}>
              <SelectTrigger className="w-[160px]" data-testid="select-module-filter">
                <SelectValue placeholder="Filter Module" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Modules</SelectItem>
                <SelectItem value="enquiries">Enquiries</SelectItem>
                <SelectItem value="service-partners">Service Partners</SelectItem>
                <SelectItem value="active-clients">Active Clients</SelectItem>
                <SelectItem value="vendor-billing">Vendor Billing</SelectItem>
                <SelectItem value="client-billing">Client Billing</SelectItem>
                <SelectItem value="users">User Management</SelectItem>
              </SelectContent>
            </Select>
            
            <Button variant="outline" onClick={() => refetch()} data-testid="button-refresh">
              Refresh
            </Button>
            
            <Button variant="outline" onClick={exportCSV} disabled={!filteredLogs.length} data-testid="button-export">
              <Download className="h-4 w-4 mr-2" />
              Export CSV
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Audit Table */}
      <Card>
        <CardHeader>
          <CardTitle>
            Activity Log ({filteredLogs.length} records)
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
              <p className="mt-2 text-muted-foreground">Loading audit data...</p>
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date & Time</TableHead>
                    <TableHead>Actor</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Action</TableHead>
                    <TableHead>Module</TableHead>
                    <TableHead>Details</TableHead>
                    <TableHead>Result</TableHead>
                    <TableHead>IP Address</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredLogs.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                        No audit records found
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredLogs.map((log: AuditEvent) => (
                      <TableRow key={log.id} data-testid={`row-audit-${log.id}`}>
                        <TableCell className="font-mono text-sm">
                          {new Date(log.occurredAt).toLocaleString()}
                        </TableCell>
                        <TableCell>
                          <div>
                            <div className="font-medium">{log.actorName}</div>
                            <div className="text-xs text-muted-foreground">{log.actorId}</div>
                          </div>
                        </TableCell>
                        <TableCell>{getRoleBadge(log.actorRole)}</TableCell>
                        <TableCell>{getActionBadge(log.action, log.success)}</TableCell>
                        <TableCell>
                          <code className="text-sm bg-muted px-1 py-0.5 rounded">{log.module}</code>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            {log.fileName && (
                              <div className="text-sm">
                                <span className="text-muted-foreground">File:</span> {log.fileName}
                              </div>
                            )}
                            {log.rowCount && (
                              <div className="text-sm">
                                <span className="text-muted-foreground">Rows:</span> {log.rowCount}
                                {log.errorsCount && log.errorsCount > 0 && (
                                  <span className="text-red-600 ml-2">({log.errorsCount} errors)</span>
                                )}
                              </div>
                            )}
                            {log.message && (
                              <div className="text-sm text-muted-foreground max-w-xs truncate">
                                {log.message}
                              </div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge className={log.success ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}>
                            {log.success ? "Success" : "Failed"}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-mono text-xs">
                          {log.ip || "Unknown"}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
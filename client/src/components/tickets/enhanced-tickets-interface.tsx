import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Search,
  Filter,
  Download,
  Plus,
  MoreHorizontal,
  Clock,
  AlertTriangle,
  XCircle,
  CheckCircle,
  UserPlus,
  Check,
  RefreshCw,
  ChevronDown,
  ChevronRight,
  Tag,
  Edit,
  Eye,
  User
} from "lucide-react";

// Enhanced Badge component
function Badge({ tone, children }: {
  tone: "green"|"yellow"|"orange"|"red"|"blue"|"gray";
  children: React.ReactNode;
}) {
  const tones = {
    green: "bg-green-100 text-green-800 border-green-200",
    yellow:"bg-yellow-100 text-yellow-800 border-yellow-200",
    orange:"bg-orange-100 text-orange-800 border-orange-200",
    red:   "bg-red-100 text-red-800 border-red-200",
    blue:  "bg-blue-100 text-blue-800 border-blue-200",
    gray:  "bg-gray-100 text-gray-800 border-gray-200",
  } as const;
  return <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border ${tones[tone]}`}>{children}</span>;
}

const slaStats = [
  { label: "On Track", count: 15, icon: CheckCircle, color: "bg-green-500",  textColor: "text-green-600"  },
  { label: "At Risk",  count: 7,  icon: Clock,       color: "bg-yellow-500", textColor: "text-yellow-600" },
  { label: "Critical", count: 3,  icon: AlertTriangle,color:"bg-orange-500", textColor: "text-orange-600" },
  { label: "Breached", count: 2,  icon: XCircle,     color: "bg-red-500",    textColor: "text-red-600"    }
];

const mockTickets = [
  { id:"ST250825CL1003", client:"AMkj45512", clientName:"ABC Manufacturing Ltd", serviceType:"Driver Issue", priority:"High",   status:"Open",        age:"21 minutes ago", slaStatus:"On Track", assignedTo:"Unassigned", description:"Driver not responding to calls, urgent replacement needed", estimatedResolution:"2 hours", lastUpdate:"5 minutes ago" },
  { id:"ST250825CL1002", client:"LAN258066", clientName:"Logistics Network Pvt", serviceType:"Cab Issue",    priority:"Medium", status:"In Progress", age:"1 hour ago",     slaStatus:"At Risk",  assignedTo:"Rahul Kumar", description:"Vehicle breakdown reported, alternative arrangement needed", estimatedResolution:"4 hours", lastUpdate:"15 minutes ago" },
  { id:"ST250825CL1001", client:"LAN258066", clientName:"Logistics Network Pvt", serviceType:"Driver Issue", priority:"Medium", status:"Open",        age:"1 hour ago",     slaStatus:"Critical", assignedTo:"Unassigned", description:"Driver reported sick, immediate replacement required", estimatedResolution:"1 hour", lastUpdate:"45 minutes ago" }
];

export default function EnhancedTicketsInterface() {
  const [searchTerm, setSearchTerm] = useState(localStorage.getItem("tickets:q") || "");
  const [query, setQuery] = useState(searchTerm);
  const [selected, setSelected] = useState<string[]>([]);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState(() => {
    try { return JSON.parse(localStorage.getItem("tickets:filters") || "") || { status:"All", priority:"All", assigned:"All", sla:"All" }; }
    catch { return { status:"All", priority:"All", assigned:"All", sla:"All" }; }
  });

  // debounce & persist
  useEffect(() => { const id = setTimeout(() => setQuery(searchTerm), 250); return () => clearTimeout(id); }, [searchTerm]);
  useEffect(() => { localStorage.setItem("tickets:q", searchTerm); }, [searchTerm]);
  useEffect(() => { localStorage.setItem("tickets:filters", JSON.stringify(filters)); }, [filters]);

  const filtered = mockTickets.filter(t => {
    const q = query.toLowerCase();
    const matchesSearch =
      t.id.toLowerCase().includes(q) ||
      t.clientName.toLowerCase().includes(q) ||
      t.description.toLowerCase().includes(q);

    const matchesStatus   = filters.status   === "All" || t.status   === filters.status;
    const matchesPriority = filters.priority === "All" || t.priority === filters.priority;
    const matchesAssigned = filters.assigned === "All" ||
      (filters.assigned === "Unassigned" && t.assignedTo === "Unassigned") ||
      (filters.assigned === "Assigned"   && t.assignedTo !== "Unassigned");
    const matchesSla      = filters.sla === "All" || t.slaStatus === filters.sla;

    return matchesSearch && matchesStatus && matchesPriority && matchesAssigned && matchesSla;
  });

  const allIds = filtered.map(t => t.id);
  const allSelected  = selected.length === allIds.length && allIds.length > 0;
  const someSelected = selected.length > 0 && !allSelected;

  return (
    <div className="bg-gray-50 dark:bg-gray-900 min-h-screen p-6">
      {/* Header */}
      <div className="flex justify-between items-start mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Service Tickets & SLA</h1>
          <p className="text-gray-600 dark:text-gray-400">Monitor SLA compliance and ticket escalation</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" className="flex items-center gap-2" data-testid="button-refresh-tickets">
            <RefreshCw size={16}/> Refresh
          </Button>
          <Button className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700" data-testid="button-create-ticket">
            <Plus size={16}/> Create Ticket
          </Button>
        </div>
      </div>

      {/* SLA status cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {slaStats.map((stat, i) => (
          <motion.div key={stat.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: i * 0.1 }}>
            <Card className="bg-white dark:bg-gray-800 hover:shadow-lg transition-all duration-200 border-0 shadow-sm cursor-pointer group">
              <CardContent className="p-6">
                <div className="flex items-center">
                  <div className={`p-3 rounded-xl ${stat.color} mr-4 group-hover:scale-110 transition-transform`}>
                    <stat.icon size={24} className="text-white" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-600 dark:text-gray-400">{stat.label}</p>
                    <p className={`text-3xl font-bold ${stat.textColor} dark:text-white`} data-testid={`stat-${stat.label.toLowerCase().replace(' ', '-')}`}>
                      {stat.count}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Filters */}
      <Card className="bg-white dark:bg-gray-800 border-0 shadow-sm mb-6">
        <CardContent className="p-6">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex-1 relative">
              <Search size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <Input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search tickets by ID, client, or description..."
                className="pl-10 bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600"
                data-testid="input-search-tickets"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <select 
                value={filters.status} 
                onChange={(e) => setFilters((f: any) => ({ ...f, status: e.target.value }))} 
                className="px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-sm"
                data-testid="select-status-filter"
              >
                <option value="All">All Status</option>
                <option value="Open">Open</option>
                <option value="In Progress">In Progress</option>
                <option value="Resolved">Resolved</option>
                <option value="Closed">Closed</option>
              </select>
              <select 
                value={filters.priority} 
                onChange={(e) => setFilters((f: any) => ({ ...f, priority: e.target.value }))} 
                className="px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-sm"
                data-testid="select-priority-filter"
              >
                <option value="All">All Priority</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
              <select 
                value={filters.sla} 
                onChange={(e) => setFilters((f: any) => ({ ...f, sla: e.target.value }))} 
                className="px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-sm"
                data-testid="select-sla-filter"
              >
                <option value="All">All SLA</option>
                <option>On Track</option>
                <option>At Risk</option>
                <option>Critical</option>
                <option>Breached</option>
              </select>
            </div>

            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setShowFilters(s => !s)} data-testid="button-advanced-filters">
                <Filter size={16} className="mr-2" />Advanced
              </Button>
              <Button variant="outline" data-testid="button-export">
                <Download size={16} className="mr-2" />Export
              </Button>
            </div>
          </div>

          <AnimatePresence>
            {showFilters && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="mt-4 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Date Range</label>
                    <Input type="date" data-testid="input-date-filter" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">Assigned To</label>
                    <select className="w-full px-3 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-lg" data-testid="select-assigned-filter">
                      <option>All Assignees</option>
                      <option>Unassigned</option>
                      <option>Rahul Kumar</option>
                      <option>Priya Singh</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">Service Type</label>
                    <select className="w-full px-3 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-lg" data-testid="select-service-type-filter">
                      <option>All Types</option>
                      <option>Driver Issue</option>
                      <option>Cab Issue</option>
                      <option>Billing Issue</option>
                    </select>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </CardContent>
      </Card>

      {/* Bulk selection bar */}
      <AnimatePresence>
        {selected.length > 0 && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-700 rounded-lg p-4 mb-4 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <span className="text-sm font-medium text-blue-900 dark:text-blue-100" data-testid="text-selected-count">
                {selected.length} ticket{selected.length > 1 ? "s" : ""} selected
              </span>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" data-testid="button-bulk-assign">Assign Bulk</Button>
                <Button size="sm" variant="outline" data-testid="button-bulk-status">Change Status</Button>
                <Button size="sm" variant="outline" data-testid="button-bulk-export">Export Selected</Button>
              </div>
            </div>
            <Button size="sm" variant="ghost" onClick={() => setSelected([])} data-testid="button-clear-selection">Clear</Button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tickets List */}
      <Card className="bg-white dark:bg-gray-800 border-0 shadow-sm">
        <CardContent className="p-0">
          <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
            <h2 className="text-lg font-semibold" data-testid="text-tickets-count">All Service Tickets ({filtered.length})</h2>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                ref={(el) => { if (el) el.indeterminate = someSelected; }}
                checked={allSelected}
                onChange={() => setSelected(allSelected ? [] : allIds)}
                className="rounded border-gray-300"
                data-testid="checkbox-select-all"
              />
              <span className="text-sm text-gray-500">Select All</span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <div className="space-y-1">
              {filtered.map((t, i) => (
                <motion.div 
                  key={t.id} 
                  initial={{ opacity: 0, y: 20 }} 
                  animate={{ opacity: 1, y: 0 }} 
                  transition={{ duration: 0.3, delay: i * 0.04 }} 
                  className={`border-b border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors ${selected.includes(t.id) ? "bg-blue-50 dark:bg-blue-900/20" : ""}`}
                >
                  <div className="p-4">
                    <div className="flex items-center gap-4">
                      <input 
                        type="checkbox" 
                        checked={selected.includes(t.id)} 
                        onChange={() => setSelected(s => s.includes(t.id) ? s.filter(x => x !== t.id) : [...s, t.id])} 
                        className="rounded border-gray-300"
                        data-testid={`checkbox-ticket-${t.id}`}
                      />
                      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
                        <div className="lg:col-span-2">
                          <div className="font-mono text-sm font-semibold" data-testid={`text-ticket-id-${t.id}`}>{t.id}</div>
                          <div className="text-sm opacity-70" data-testid={`text-client-name-${t.id}`}>{t.clientName}</div>
                        </div>
                        <div className="lg:col-span-2">
                          <Badge tone="gray"><Tag size={12} className="mr-1" /> {t.serviceType}</Badge>
                        </div>
                        <div className="lg:col-span-1">
                          <Badge tone={t.priority === "High" ? "red" : t.priority === "Medium" ? "yellow" : "green"}>{t.priority}</Badge>
                        </div>
                        <div className="lg:col-span-1">
                          <Badge tone={t.status === "Open" ? "blue" : t.status === "Resolved" ? "green" : "gray"}>{t.status}</Badge>
                        </div>
                        <div className="lg:col-span-1">
                          <Badge tone={t.slaStatus === "Breached" ? "red" : t.slaStatus === "Critical" ? "orange" : t.slaStatus === "At Risk" ? "yellow" : "green"}>{t.slaStatus}</Badge>
                        </div>
                        <div className="lg:col-span-2">
                          <div className="text-sm opacity-80 flex items-center"><Clock size={12} className="mr-1" />{t.age}</div>
                          <div className="text-xs opacity-60">Est: {t.estimatedResolution}</div>
                        </div>
                        <div className="lg:col-span-2">
                          <div className="text-sm flex items-center"><User size={12} className="mr-2 opacity-60" />{t.assignedTo}</div>
                        </div>
                        <div className="lg:col-span-1 flex items-center gap-2 justify-end">
                          <Button 
                            size="sm" 
                            variant="ghost" 
                            aria-expanded={expanded === t.id} 
                            aria-controls={`panel-${t.id}`} 
                            onClick={() => setExpanded(expanded === t.id ? null : t.id)}
                            data-testid={`button-expand-${t.id}`}
                          >
                            {expanded === t.id ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                          </Button>
                          <Button size="sm" variant="ghost" data-testid={`button-menu-${t.id}`}>
                            <MoreHorizontal size={16} />
                          </Button>
                        </div>
                      </div>
                    </div>

                    <AnimatePresence>
                      {expanded === t.id && (
                        <motion.div 
                          id={`panel-${t.id}`} 
                          role="region" 
                          aria-label={`Ticket ${t.id} details`} 
                          initial={{ opacity: 0, height: 0 }} 
                          animate={{ opacity: 1, height: "auto" }} 
                          exit={{ opacity: 0, height: 0 }} 
                          className="mt-4 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg"
                        >
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                              <h4 className="font-semibold text-sm mb-2">Description</h4>
                              <p className="text-sm opacity-80" data-testid={`text-description-${t.id}`}>{t.description}</p>
                            </div>
                            <div className="space-y-3">
                              <div className="flex justify-between text-sm opacity-80">
                                <span>Last Update:</span>
                                <span className="font-medium" data-testid={`text-last-update-${t.id}`}>{t.lastUpdate}</span>
                              </div>
                              <div className="flex gap-2 pt-2">
                                <Button size="sm" variant="outline" data-testid={`button-view-${t.id}`}>
                                  <Eye size={14} className="mr-2" />View
                                </Button>
                                <Button size="sm" variant="outline" data-testid={`button-edit-${t.id}`}>
                                  <Edit size={14} className="mr-2" />Edit
                                </Button>
                                <Button size="sm" variant="outline" data-testid={`button-assign-${t.id}`}>
                                  <UserPlus size={14} className="mr-2" />Assign
                                </Button>
                                <Button size="sm" className="bg-green-600 hover:bg-green-700" data-testid={`button-complete-${t.id}`}>
                                  <Check size={14} className="mr-2" />Complete
                                </Button>
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          {filtered.length === 0 && (
            <div className="text-center py-12">
              <p className="opacity-70" data-testid="text-no-tickets">No tickets found matching your criteria.</p>
              <Button className="mt-4" data-testid="button-create-new-ticket">
                <Plus size={16} className="mr-2" />Create New Ticket
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
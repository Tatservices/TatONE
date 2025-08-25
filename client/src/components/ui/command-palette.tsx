import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Input } from "./input";
import { Button } from "./button";
import { 
  LayoutDashboard, 
  Users, 
  Building2, 
  UserCheck, 
  Receipt, 
  FileText, 
  Ticket, 
  Car, 
  BarChart3, 
  Shield,
  User,
  Sparkles,
  Loader2
} from "lucide-react";

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

const navigationItems = [
  { label: "Dashboard", path: "/", icon: LayoutDashboard },
  { label: "Client Enquiries", path: "/enquiries", icon: Users },
  { label: "Service Partners", path: "/partners", icon: Building2 },
  { label: "Active Clients", path: "/clients", icon: UserCheck },
  { label: "Client Billing", path: "/billing", icon: Receipt },
  { label: "Vendor Billing", path: "/vendor-billing", icon: FileText },
  { label: "Service Tickets", path: "/tickets", icon: Ticket },
  { label: "TatGo Services", path: "/tatgo", icon: Car },
  { label: "Analytics", path: "/analytics", icon: BarChart3 },
  { label: "Admin", path: "/admin", icon: Shield },
  { label: "Profile", path: "/profile", icon: User },
];

// Feedback logging utility - now saves to server
function saveFeedback(query: string, aiPath: string, feedback: "correct" | "wrong", userAction?: string) {
  // Save to localStorage for immediate access
  const logs = JSON.parse(localStorage.getItem("ai_feedback") || "[]");
  const entry = { 
    query, 
    ai_suggestion: aiPath, 
    user_action: userAction || aiPath,
    feedback, 
    timestamp: new Date().toISOString() 
  };
  logs.push(entry);
  localStorage.setItem("ai_feedback", JSON.stringify(logs));
  
  // Also save to server for centralized learning
  fetch("/api/ai/feedback", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      query,
      ai_suggestion: aiPath,
      feedback,
      path: userAction || aiPath,
      userId: "current-user" // TODO: get from auth context
    })
  }).catch(err => console.log("Failed to save feedback to server:", err));
}

// Get recent feedback for AI context
function getRecentFeedback(limit = 10) {
  const logs = JSON.parse(localStorage.getItem("ai_feedback") || "[]");
  return logs.slice(-limit);
}

// AI Copilot Panel Component
function AICopilotPanel({ query, onNavigate }: { query: string; onNavigate: (path: string) => void }) {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ 
    action?: string; 
    path?: string; 
    explanation?: string; 
    confidence?: number;
    alternatives?: Array<{ action: string; path: string; explanation: string }>;
  } | null>(null);

  useEffect(() => {
    if (!query.trim()) {
      setResult(null);
      return;
    }
    
    setLoading(true);
    
    // Add debouncing to prevent rapid requests
    const timeoutId = setTimeout(() => {
      // Get recent feedback for AI context
      const recentFeedback = getRecentFeedback();
      
      // Call AI backend with feedback context
      fetch("/api/ai/interpret", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          query, 
          feedbackHistory: recentFeedback,
          user: { role: "user", id: "current-user" } // TODO: get from auth context
        })
      })
        .then(res => res.json())
        .then(data => {
          // Extra safety: ensure we have a clean object
          if (typeof data === 'string') {
            try {
              data = JSON.parse(data.replace(/```json|```/g, ''));
            } catch {
              data = { explanation: data, action: null, path: null, confidence: 0.3 };
            }
          }
          setResult(data);
        })
        .catch(error => {
          console.error('AI request failed:', error);
          setResult({ 
            explanation: "I'm having trouble processing that request right now. Try using the quick search instead.",
            confidence: 0.1
          });
        })
        .finally(() => setLoading(false));
    }, 800); // 800ms debounce

    return () => {
      clearTimeout(timeoutId);
      setLoading(false);
    };
  }, [query]);

  return (
    <div className="p-4 space-y-3 min-h-[200px]">
      {!query.trim() && (
        <div className="text-center py-8">
          <Sparkles className="h-8 w-8 mx-auto mb-3 text-blue-500 opacity-50" />
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Ask me anything about your facility management system
          </p>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-2">
            Try: "Show me pending tickets" or "Create new enquiry"
          </p>
        </div>
      )}
      
      {loading && (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-blue-500" />
          <span className="ml-2 text-sm text-gray-500">Thinking...</span>
        </div>
      )}
      
      {!loading && result && (
        <div className="space-y-3">
          <p className="text-sm text-gray-700 dark:text-gray-300">
            {result.explanation}
          </p>
          
          {/* Confidence indicator */}
          {result.confidence !== undefined && result.confidence > 0 && (
            <div className="flex items-center gap-2 text-xs text-gray-500">
              <div className="flex-1 bg-gray-200 dark:bg-gray-700 rounded-full h-1.5">
                <div 
                  className={`h-1.5 rounded-full transition-all ${
                    result.confidence >= 0.75 ? 'bg-green-500' :
                    result.confidence >= 0.5 ? 'bg-yellow-500' : 'bg-red-500'
                  }`}
                  style={{ width: `${result.confidence * 100}%` }}
                />
              </div>
              <span className="font-medium">{Math.round(result.confidence * 100)}%</span>
            </div>
          )}
          
          {/* Primary action */}
          {result.path && result.action && (
            <div className="space-y-2">
              <Button 
                onClick={() => {
                  saveFeedback(query, result.path!, "correct");
                  onNavigate(result.path!);
                }} 
                className="bg-blue-600 hover:bg-blue-700 w-full"
                data-testid="ai-action-button"
              >
                <Sparkles className="h-4 w-4 mr-2" />
                {result.action}
              </Button>
              
              {/* Feedback buttons */}
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => saveFeedback(query, result.path!, "wrong")}
                  className="flex-1 text-xs"
                  data-testid="feedback-wrong"
                >
                  Wrong Suggestion
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => saveFeedback(query, result.path!, "correct")}
                  className="flex-1 text-xs"
                  data-testid="feedback-correct"
                >
                  👍 Helpful
                </Button>
              </div>
            </div>
          )}
          
          {/* Alternative suggestions for low confidence */}
          {result.alternatives && result.alternatives.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-gray-200 dark:border-gray-700">
              <p className="text-xs font-medium text-gray-600 dark:text-gray-400">
                Other suggestions:
              </p>
              {result.alternatives.map((alt, idx) => (
                <Button
                  key={idx}
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    saveFeedback(query, alt.path, "correct", alt.path);
                    onNavigate(alt.path);
                  }}
                  className="w-full justify-start text-xs"
                  data-testid={`alternative-${idx}`}
                >
                  {alt.action}
                </Button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<"search" | "ai">("search");
  const [, navigate] = useLocation();

  const filteredItems = navigationItems.filter(item =>
    item.label.toLowerCase().includes(query.toLowerCase())
  );

  if (!open) return null;

  const handleSelect = (path: string) => {
    navigate(path);
    onClose();
    setQuery("");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && tab === "search" && filteredItems.length > 0) {
      handleSelect(filteredItems[0].path);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/30 backdrop-blur-sm" onClick={onClose}>
      <div className="mx-auto mt-24 w-full max-w-xl px-4" onClick={(e) => e.stopPropagation()}>
        <div className="rounded-2xl overflow-hidden shadow-2xl bg-white dark:bg-neutral-800 border border-gray-200 dark:border-gray-700">
          {/* Tabs */}
          <div className="flex border-b border-gray-200 dark:border-gray-700">
            <button 
              onClick={() => setTab("search")} 
              className={`flex-1 py-3 text-sm font-medium transition-colors ${
                tab === "search" 
                  ? "text-blue-600 border-b-2 border-blue-600 bg-blue-50/50 dark:bg-blue-900/20" 
                  : "text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
              }`}
              data-testid="tab-quick-search"
            >
              Quick Search
            </button>
            <button 
              onClick={() => setTab("ai")} 
              className={`flex-1 py-3 text-sm font-medium transition-colors flex items-center justify-center gap-2 ${
                tab === "ai" 
                  ? "text-blue-600 border-b-2 border-blue-600 bg-blue-50/50 dark:bg-blue-900/20" 
                  : "text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
              }`}
              data-testid="tab-ai-copilot"
            >
              <Sparkles size={14} />
              AI Copilot
            </button>
          </div>

          {/* Search Input */}
          <div className="p-3 border-b border-gray-200 dark:border-gray-700">
            <Input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                tab === "search" 
                  ? "Search modules... (e.g., dashboard, tickets, clients)" 
                  : "Ask in plain English... (e.g., show open tickets for ABC Company)"
              }
              className="border-0 focus-visible:ring-0 focus-visible:ring-offset-0"
              data-testid="command-palette-input"
            />
          </div>

          {/* Content */}
          <div className="max-h-80 overflow-auto">
            {tab === "search" && (
              <>
                {filteredItems.length === 0 && (
                  <div className="p-4 text-sm text-gray-500 dark:text-gray-400 text-center">
                    No matches found
                  </div>
                )}
                {filteredItems.map((item, idx) => (
                  <button
                    key={idx}
                    className="w-full text-left px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700 text-sm flex items-center gap-3 transition-colors"
                    onClick={() => handleSelect(item.path)}
                    data-testid={`search-result-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
                  >
                    <item.icon size={16} className="text-gray-500 dark:text-gray-400" />
                    <span className="text-gray-900 dark:text-gray-100">{item.label}</span>
                  </button>
                ))}
              </>
            )}

            {tab === "ai" && (
              <>
                <AICopilotPanel 
                  query={query} 
                  onNavigate={(path) => { handleSelect(path); }} 
                />
                <div className="px-4 pb-3 text-[11px] text-gray-500 border-t border-gray-200 dark:border-gray-700 pt-2">
                  💡 Feedback improves suggestions over time. Logs stored in localStorage.
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
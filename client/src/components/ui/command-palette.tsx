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
  Loader2,
  BookOpen,
  MapPin,
  Clock,
  Target,
  Zap,
  TrendingUp,
  CheckCircle,
  Brain
} from "lucide-react";

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

const navigationItems = [
  { label: "Dashboard", path: "/", icon: LayoutDashboard, category: "navigation" },
  { label: "Client Enquiries", path: "/enquiries", icon: Users, category: "navigation" },
  { label: "Service Partners", path: "/partners", icon: Building2, category: "navigation" },
  { label: "Active Clients", path: "/clients", icon: UserCheck, category: "navigation" },
  { label: "Client Billing", path: "/billing", icon: Receipt, category: "navigation" },
  { label: "Vendor Billing", path: "/vendor-billing", icon: FileText, category: "navigation" },
  { label: "Service Tickets", path: "/tickets", icon: Ticket, category: "navigation" },
  { label: "TatGO Services", path: "/car-rentals", icon: Car, category: "navigation" },
  { label: "Analytics", path: "/analytics", icon: BarChart3, category: "navigation" },
  { label: "Admin", path: "/admin", icon: Shield, category: "navigation" },
  { label: "System Health", path: "/health", icon: BarChart3, category: "navigation" },
];

// System action commands
const systemActions = [
  { label: "Initialize System Settings", action: "init-settings", icon: Shield, category: "system" },
  { label: "Export All Data", action: "export-data", icon: FileText, category: "system" },
  { label: "Generate Screenshots", action: "generate-screenshots", icon: FileText, category: "system" },
  { label: "System Health Check", action: "health-check", icon: BarChart3, category: "system" },
  { label: "Toggle Theme", action: "toggle-theme", icon: User, category: "system" },
];

// Quick create actions
const quickActions = [
  { label: "Create New Enquiry", action: "create-enquiry", icon: Users, category: "create" },
  { label: "Create New Partner", action: "create-partner", icon: Building2, category: "create" },
  { label: "Create New Client", action: "create-client", icon: UserCheck, category: "create" },
  { label: "Create New Ticket", action: "create-ticket", icon: Ticket, category: "create" },
  { label: "Create New Booking", action: "create-booking", icon: Car, category: "create" },
  { label: "Create New User", action: "create-user", icon: User, category: "create" },
];

const allCommands = [...navigationItems, ...systemActions, ...quickActions];

// Enhanced feedback logging utility with duplicate prevention
function saveFeedback(query: string, aiPath: string, feedback: "correct" | "wrong" | "not_helpful" | "dismissed", userAction?: string, onComplete?: () => void) {
  // Check for recent duplicate feedback
  const logs = JSON.parse(localStorage.getItem("ai_feedback") || "[]");
  const recentFeedback = logs.slice(-5).find((entry: any) => 
    entry.query === query && 
    entry.ai_suggestion === aiPath && 
    entry.feedback === feedback &&
    (Date.now() - new Date(entry.timestamp).getTime()) < 2000 // Within 2 seconds
  );
  
  if (recentFeedback) {
    console.log("Duplicate feedback prevented");
    if (onComplete) onComplete();
    return;
  }
  
  // Save to localStorage for immediate access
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
  })
  .then(() => {
    if (onComplete) onComplete();
  })
  .catch(err => {
    console.log("Failed to save feedback to server:", err);
    if (onComplete) onComplete();
  });
}

// Track when AI suggestions are dismissed without action
function trackDismissedSuggestion(query: string, aiPath: string, reason: string) {
  saveFeedback(query, aiPath, "dismissed", `dismissed_${reason}`);
}

// Get recent feedback for AI context
function getRecentFeedback(limit = 10) {
  const logs = JSON.parse(localStorage.getItem("ai_feedback") || "[]");
  return logs.slice(-limit);
}

// Proactive AI Suggestions Component
function ProactiveAISuggestions({ onSuggest }: { onSuggest: (suggestion: string) => void }) {
  const [location] = useLocation();
  
  const getContextualSuggestions = () => {
    const currentPath = location || "/";
    
    // Context-aware process learning suggestions
    const suggestions = {
      "/": [
        {
          title: "🎯 Learn Booking Workflow",
          description: "Master the complete booking process from enquiry to billing",
          suggestion: "Teach me the complete booking workflow step by step",
          icon: BookOpen,
          category: "Process Learning"
        },
        {
          title: "⏰ Understand SLA Management",
          description: "Learn how to monitor and manage service level agreements",
          suggestion: "Explain SLA monitoring and management process",
          icon: Clock,
          category: "Process Learning"
        }
      ],
      "/enquiries": [
        {
          title: "📝 Master Enquiry Process", 
          description: "Learn how to convert enquiries into successful bookings",
          suggestion: "Teach me how to process client enquiries effectively",
          icon: Target,
          category: "Workflow Guidance"
        },
        {
          title: "💡 Booking Creation Tips",
          description: "Best practices for creating bookings from enquiries",
          suggestion: "Show me the best way to create a booking from this enquiry",
          icon: Zap,
          category: "Best Practices"
        }
      ],
      "/tickets": [
        {
          title: "🎫 Service Ticket Lifecycle",
          description: "Understand ticket creation, assignment, and resolution",
          suggestion: "Walk me through the complete service ticket process",
          icon: TrendingUp,
          category: "Process Learning"
        },
        {
          title: "🤝 Partner Assignment Guide",
          description: "Learn how to assign tickets to service partners effectively",
          suggestion: "Teach me how to assign tickets to the right service partners",
          icon: CheckCircle,
          category: "Workflow Guidance"
        }
      ],
      "/car-rentals": [
        {
          title: "🚗 Booking Workflow Deep-Dive",
          description: "Complete guide to car rental booking management",
          suggestion: "Explain the entire car rental booking workflow in detail", 
          icon: Car,
          category: "Process Learning"
        },
        {
          title: "🧠 AI Billing Optimization",
          description: "Learn how automated billing and cost optimization works",
          suggestion: "Teach me about AI-powered billing and cost optimization",
          icon: Brain,
          category: "Advanced Features"
        }
      ],
      "/clients": [
        {
          title: "📊 Client Management Best Practices",
          description: "Optimize client relationships and service delivery",
          suggestion: "Show me best practices for managing active clients",
          icon: Users,
          category: "Best Practices"
        }
      ],
      "/analytics": [
        {
          title: "📈 Analytics Mastery",
          description: "Understand KPIs, metrics, and business intelligence",
          suggestion: "Help me interpret these analytics and KPIs effectively",
          icon: BarChart3,
          category: "Business Intelligence"
        }
      ]
    };
    
    return suggestions[currentPath as keyof typeof suggestions] || suggestions["/"];
  };
  
  const contextualSuggestions = getContextualSuggestions();
  
  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="text-center">
        <div className="flex items-center justify-center gap-2 mb-2">
          <Brain className="h-5 w-5 text-blue-500" />
          <span className="text-sm font-medium text-blue-600">AI Process Learning</span>
        </div>
        <p className="text-xs text-gray-500">
          Let me guide you through workflows and best practices
        </p>
      </div>
      
      {/* Contextual Suggestions */}
      <div className="grid gap-2">
        {contextualSuggestions.map((item: any, index: number) => (
          <button
            key={index}
            onClick={() => onSuggest(item.suggestion)}
            className="p-3 text-left border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-950/30 hover:border-blue-300 dark:hover:border-blue-700 transition-all group"
          >
            <div className="flex items-start gap-3">
              <item.icon className="h-4 w-4 text-blue-500 mt-0.5 group-hover:text-blue-600" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <p className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
                    {item.title}
                  </p>
                  <span className="text-xs px-2 py-0.5 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-full whitespace-nowrap">
                    {item.category}
                  </span>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {item.description}
                </p>
              </div>
            </div>
          </button>
        ))}
      </div>
      
      {/* Quick Learning Shortcuts */}
      <div className="border-t border-gray-200 dark:border-gray-700 pt-3 mt-4">
        <p className="text-xs text-gray-500 mb-2">Quick Learning Shortcuts:</p>
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => onSuggest("What should I do when a new enquiry comes in?")}
            className="text-xs px-3 py-2 bg-green-50 dark:bg-green-950/30 text-green-700 dark:text-green-300 rounded-lg hover:bg-green-100 dark:hover:bg-green-900/40 transition-colors"
          >
            💡 New Enquiry
          </button>
          <button
            onClick={() => onSuggest("How do I track SLA compliance?")} 
            className="text-xs px-3 py-2 bg-orange-50 dark:bg-orange-950/30 text-orange-700 dark:text-orange-300 rounded-lg hover:bg-orange-100 dark:hover:bg-orange-900/40 transition-colors"
          >
            ⏰ SLA Tracking
          </button>
          <button
            onClick={() => onSuggest("Walk me through creating a car rental booking")}
            className="text-xs px-3 py-2 bg-purple-50 dark:bg-purple-950/30 text-purple-700 dark:text-purple-300 rounded-lg hover:bg-purple-100 dark:hover:bg-purple-900/40 transition-colors"
          >
            🚗 Booking Guide
          </button>
          <button
            onClick={() => onSuggest("Show me all pending tasks that need attention")}
            className="text-xs px-3 py-2 bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/40 transition-colors"
          >
            📋 Pending Tasks
          </button>
        </div>
      </div>
    </div>
  );
}

// AI Copilot Panel Component
function AICopilotPanel({ query, onNavigate, onSuggestionReceived, onClose }: { 
  query: string; 
  onNavigate: (path: string) => void;
  onSuggestionReceived?: (query: string, path: string) => void;
  onClose?: () => void;
}) {
  const [loading, setLoading] = useState(false);
  const [feedbackSubmitted, setFeedbackSubmitted] = useState<string | null>(null);
  const [showFollowUp, setShowFollowUp] = useState(false);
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
      setFeedbackSubmitted(null);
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
          
          // Track received suggestion for dismissal detection
          if (data.path && onSuggestionReceived) {
            onSuggestionReceived(query, data.path);
          }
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
      {!query.trim() && !loading && !result && (
        <ProactiveAISuggestions onSuggest={(suggestion) => {
          // Auto-execute proactive suggestions
          setLoading(true);
          fetch("/api/ai/interpret", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ 
              query: suggestion, 
              feedbackHistory: getRecentFeedback(),
              user: { role: "user", id: "current-user" },
              proactive: true
            })
          })
            .then(res => res.json())
            .then(data => {
              setResult(data);
              if (data.path && onSuggestionReceived) {
                onSuggestionReceived(suggestion, data.path);
              }
            })
            .catch(error => {
              console.error('AI request failed:', error);
              setResult({ 
                explanation: "I'm having trouble processing that request right now. Try using the quick search instead.",
                confidence: 0.1
              });
            })
            .finally(() => setLoading(false));
        }} />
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
                  if (feedbackSubmitted) return;
                  setFeedbackSubmitted("navigated");
                  saveFeedback(query, result.path!, "correct", result.path!);
                  onNavigate(result.path!);
                }} 
                className="bg-blue-600 hover:bg-blue-700 w-full"
                disabled={feedbackSubmitted === "navigated"}
                data-testid="ai-action-button"
              >
                <Sparkles className="h-4 w-4 mr-2" />
                {feedbackSubmitted === "navigated" ? "Navigating..." : result.action}
              </Button>
              
              {/* Enhanced Feedback buttons with rejection tracking */}
              <div className="space-y-2">
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      if (feedbackSubmitted) return;
                      setFeedbackSubmitted("correct");
                      saveFeedback(query, result.path!, "correct", result.path!, () => {
                        // Auto-redirect after positive feedback
                        setTimeout(() => {
                          onNavigate(result.path!);
                        }, 800);
                      });
                    }}
                    disabled={!!feedbackSubmitted}
                    className={`flex-1 text-xs transition-all ${
                      feedbackSubmitted === "correct" 
                        ? "bg-green-200 text-green-800 border-green-300"
                        : "bg-green-50 hover:bg-green-100 text-green-700 border-green-200"
                    }`}
                    data-testid="feedback-correct"
                  >
                    {feedbackSubmitted === "correct" ? "✅ Redirecting..." : "✅ Helpful"}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      if (feedbackSubmitted) return;
                      setFeedbackSubmitted("wrong");
                      saveFeedback(query, result.path!, "wrong", result.path!, () => {
                        // Show follow-up options after negative feedback
                        setTimeout(() => {
                          setShowFollowUp(true);
                          setFeedbackSubmitted(null);
                        }, 1000);
                      });
                    }}
                    disabled={!!feedbackSubmitted}
                    className={`flex-1 text-xs transition-all ${
                      feedbackSubmitted === "wrong" 
                        ? "bg-red-200 text-red-800 border-red-300"
                        : "bg-red-50 hover:bg-red-100 text-red-700 border-red-200"
                    }`}
                    data-testid="feedback-wrong"
                  >
                    {feedbackSubmitted === "wrong" ? "❌ Noted" : "❌ Wrong"}
                  </Button>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      if (feedbackSubmitted) return;
                      setFeedbackSubmitted("not_helpful");
                      saveFeedback(query, result.path!, "not_helpful", result.path!, () => {
                        // Show follow-up options after negative feedback
                        setTimeout(() => {
                          setShowFollowUp(true);
                          setFeedbackSubmitted(null);
                        }, 1000);
                      });
                    }}
                    disabled={!!feedbackSubmitted}
                    className={`flex-1 text-xs transition-all ${
                      feedbackSubmitted === "not_helpful" 
                        ? "bg-orange-200 text-orange-800 border-orange-300"
                        : "bg-orange-50 hover:bg-orange-100 text-orange-700 border-orange-200"
                    }`}
                    data-testid="feedback-not-helpful"
                  >
                    {feedbackSubmitted === "not_helpful" ? "🤔 Got it" : "🤔 Not Helpful"}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      if (feedbackSubmitted) return;
                      setFeedbackSubmitted("dismissed");
                      saveFeedback(query, result.path!, "dismissed", "manual_dismiss", () => {
                        // Auto-close after dismissal
                        setTimeout(() => {
                          if (onClose) onClose(); // Direct close without navigation
                        }, 600);
                      });
                    }}
                    disabled={!!feedbackSubmitted}
                    className={`flex-1 text-xs transition-all ${
                      feedbackSubmitted === "dismissed" 
                        ? "bg-gray-200 text-gray-800 border-gray-300"
                        : "bg-gray-50 hover:bg-gray-100 text-gray-700 border-gray-200"
                    }`}
                    data-testid="feedback-dismiss"
                  >
                    {feedbackSubmitted === "dismissed" ? "🚫 Closing..." : "🚫 Dismiss"}
                  </Button>
                </div>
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
      
      {/* Smart Follow-up after negative feedback */}
      {showFollowUp && (
        <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-950/30 rounded-lg border border-blue-200 dark:border-blue-800">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles className="h-4 w-4 text-blue-600" />
            <p className="text-sm font-medium text-blue-800 dark:text-blue-200">
              Anything else I can help with?
            </p>
          </div>
          
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setShowFollowUp(false);
                  // Clear query to show fresh AI interface
                  setResult(null);
                }}
                className="text-xs bg-blue-100 hover:bg-blue-150 text-blue-700 border-blue-300"
              >
                💭 Try Another Query
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  onNavigate("/");
                }}
                className="text-xs bg-green-100 hover:bg-green-150 text-green-700 border-green-300"
              >
                🏠 Go to Dashboard
              </Button>
            </div>
            
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  onNavigate("/enquiries");
                }}
                className="text-xs bg-purple-100 hover:bg-purple-150 text-purple-700 border-purple-300"
              >
                📝 View Enquiries
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  if (onClose) onClose();
                }}
                className="text-xs bg-gray-100 hover:bg-gray-150 text-gray-700 border-gray-300"
              >
                ✖️ Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<"search" | "ai">("search");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [, navigate] = useLocation();
  const [lastAiSuggestion, setLastAiSuggestion] = useState<{ query: string; path: string } | null>(null);

  const filteredItems = allCommands.filter(item =>
    item.label.toLowerCase().includes(query.toLowerCase())
  );

  // Reset selection when query changes
  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  if (!open) return null;

  const handleSelect = (item: any) => {
    if (item.path) {
      navigate(item.path);
    } else if (item.action) {
      executeAction(item.action);
    }
    onClose();
    setQuery("");
  };

  // Enhanced close handler with dismissal tracking
  const handleClose = () => {
    // Track if user had AI suggestion but closed without acting
    if (tab === "ai" && lastAiSuggestion && query.trim()) {
      trackDismissedSuggestion(lastAiSuggestion.query, lastAiSuggestion.path, "closed_without_action");
    }
    setLastAiSuggestion(null);
    onClose();
    setQuery("");
  };

  const executeAction = async (action: string) => {
    switch (action) {
      case "init-settings":
        try {
          const response = await fetch("/api/admin/system-settings/initialize", {
            method: "POST",
            headers: { "Content-Type": "application/json" }
          });
          if (response.ok) {
            alert("System settings initialized successfully!");
          }
        } catch (error) {
          alert("Failed to initialize system settings");
        }
        break;
      case "generate-screenshots":
        navigate("/admin");
        setTimeout(() => {
          const screenshotsTab = document.querySelector('[data-testid="tab-screenshots"]') as HTMLElement;
          screenshotsTab?.click();
        }, 100);
        break;
      case "health-check":
        try {
          const response = await fetch("/health");
          const data = await response.json();
          alert(`System Status: ${data.status}\nUptime: ${data.uptime}s\nDatabase: ${data.database.status}`);
        } catch (error) {
          alert("Health check failed");
        }
        break;
      case "toggle-theme":
        document.documentElement.classList.toggle("dark");
        break;
      case "create-enquiry":
        navigate("/enquiries");
        break;
      case "create-partner":
        navigate("/partners");
        break;
      case "create-client":
        navigate("/clients");
        break;
      case "create-ticket":
        navigate("/tickets");
        break;
      case "create-booking":
        navigate("/car-rentals");
        break;
      case "create-user":
        navigate("/admin");
        break;
      default:
        break;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (tab !== "search") return;
    
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setSelectedIndex(prev => Math.min(prev + 1, filteredItems.length - 1));
        break;
      case "ArrowUp":
        e.preventDefault();
        setSelectedIndex(prev => Math.max(prev - 1, 0));
        break;
      case "Enter":
        e.preventDefault();
        if (filteredItems.length > 0) {
          handleSelect(filteredItems[selectedIndex]);
        }
        break;
    }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/30 backdrop-blur-sm" onClick={handleClose}>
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
                {filteredItems.length > 0 && (
                  <div className="p-2">
                    {["navigation", "create", "system"].map(category => {
                      const categoryItems = filteredItems.filter(item => item.category === category);
                      if (categoryItems.length === 0) return null;
                      
                      const categoryTitles = {
                        navigation: "🧭 Navigate",
                        create: "➕ Quick Create",
                        system: "⚙️ System Actions"
                      };

                      return (
                        <div key={category} className="mb-4 last:mb-0">
                          <div className="px-2 py-1 text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                            {categoryTitles[category as keyof typeof categoryTitles]}
                          </div>
                          {categoryItems.map((item, idx) => {
                            const globalIndex = filteredItems.indexOf(item);
                            const isSelected = globalIndex === selectedIndex;
                            
                            return (
                              <button
                                key={`${category}-${idx}`}
                                className={`w-full text-left px-3 py-2 rounded-md text-sm flex items-center gap-3 transition-colors ${
                                  isSelected 
                                    ? "bg-blue-500 text-white" 
                                    : "hover:bg-gray-50 dark:hover:bg-gray-700"
                                }`}
                                onClick={() => handleSelect(item)}
                                data-testid={`search-result-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
                              >
                                <item.icon 
                                  size={16} 
                                  className={isSelected ? "text-white" : "text-gray-500 dark:text-gray-400"} 
                                />
                                <span className={isSelected ? "text-white" : "text-gray-900 dark:text-gray-100"}>
                                  {item.label}
                                </span>
                                {item.category === "system" && (
                                  <span className={`ml-auto text-xs ${isSelected ? "text-blue-100" : "text-gray-400"}`}>
                                    Action
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}

            {tab === "ai" && (
              <>
                <AICopilotPanel 
                  query={query} 
                  onNavigate={(path) => {
                    if (path && path.trim() && path !== "") {
                      navigate(path);
                      handleClose();
                    } else {
                      // Empty path or invalid path - just close without navigation
                      handleClose();
                    }
                  }}
                  onSuggestionReceived={(query, path) => setLastAiSuggestion({ query, path })}
                  onClose={handleClose}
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
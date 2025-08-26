import { QueryClient } from "@tanstack/react-query";
import { apiFetch } from "./api";
import { CacheManager } from "./cache-manager";

// Enhanced QueryClient with auto-refresh and cache management
export const queryClient = new QueryClient({ 
  defaultOptions: { 
    queries: { 
      retry: 1, 
      staleTime: 2 * 60 * 1000, // 2 minutes 
      refetchOnWindowFocus: true, // Re-enable focus refetch
      refetchInterval: 5 * 60 * 1000, // Auto-refetch every 5 minutes
    },
    mutations: {
      retry: 1,
      // Global mutation callbacks for auto cache management
      onSuccess: () => {
        // Auto-refresh dashboard after any mutation
        queryClient.refetchQueries({ 
          queryKey: ['/api/dashboard'],
          exact: false 
        });
      }
    }
  } 
});

// Initialize auto cache manager
export const cacheManager = new CacheManager(queryClient);

// Legacy API request function - being replaced by apiFetch
export async function apiRequest(
  method: string,
  url: string,
  data?: unknown | undefined,
): Promise<Response> {
  console.warn('⚠️ Using legacy apiRequest - migrate to apiFetch for better reliability');
  const requestOptions: RequestInit = {
    method,
    ...(data && { 
      body: JSON.stringify(data),
      headers: { "Content-Type": "application/json" }
    }),
  };
  return apiFetch(url, requestOptions);
}

// Auto-clear cache button helper for development/debugging
export const addCacheClearButton = () => {
  if (typeof window !== 'undefined' && !document.getElementById('cache-clear-btn')) {
    const button = document.createElement('button');
    button.id = 'cache-clear-btn';
    button.innerHTML = '🧹 Clear Cache';
    button.style.cssText = `
      position: fixed;
      bottom: 20px;
      right: 20px;
      z-index: 9999;
      background: #ef4444;
      color: white;
      border: none;
      padding: 8px 12px;
      border-radius: 6px;
      font-size: 12px;
      cursor: pointer;
      box-shadow: 0 2px 8px rgba(0,0,0,0.2);
    `;
    button.onclick = () => {
      cacheManager.clearAllCaches();
      setTimeout(() => window.location.reload(), 500);
    };
    document.body.appendChild(button);
    
    // Auto-remove in production
    if (window.location.hostname.includes('replit.app')) {
      setTimeout(() => button.remove(), 30000); // Remove after 30s in production
    }
  }
};

import { QueryClient } from "@tanstack/react-query";
import { apiFetch } from "./api";
import { CacheManager } from "./cache-manager";

// Enhanced QueryClient with auto-refresh and cache management
export const queryClient = new QueryClient({ 
  defaultOptions: { 
    queries: { 
      retry: 1, 
      staleTime: 2 * 60 * 1000, // Cache data for 2 minutes - reduces unnecessary refetches
      refetchOnWindowFocus: false, // Don't refetch on window focus - prevents constant refreshing
      refetchInterval: 5 * 60 * 1000, // Auto-refetch every 5 minutes
      // DEFAULT QUERY FUNCTION - This fixes the "ghost data" issue
      queryFn: async ({ queryKey }) => {
        const path = String(queryKey[0]); // e.g. "/api/vendors"
        const response = await apiFetch(path);
        return response.json();
      },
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

// Cache clear utility - no floating button
export const clearAllCaches = () => {
  cacheManager.clearAllCaches();
  setTimeout(() => window.location.reload(), 500);
};

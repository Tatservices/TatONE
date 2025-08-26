import { QueryClient } from "@tanstack/react-query";
import { apiFetch } from "./api";

// Improved QueryClient with stabilization settings
export const queryClient = new QueryClient({ 
  defaultOptions: { 
    queries: { 
      retry: 1, 
      staleTime: 10_000 
    } 
  } 
});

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

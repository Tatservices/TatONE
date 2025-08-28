const API_BASE = import.meta.env.VITE_API_BASE?.replace(/\/$/, "") || "";

let refreshing: Promise<string | null> | null = null;

// Enhanced error tracking for observability
export interface ApiError extends Error {
  status?: number;
  url?: string;
  timestamp: Date;
  retryCount?: number;
}

function createApiError(message: string, status?: number, url?: string, retryCount = 0): ApiError {
  const error = new Error(message) as ApiError;
  error.status = status ?? undefined;
  error.url = url ?? undefined;
  error.timestamp = new Date();
  error.retryCount = retryCount;
  return error;
}

// Client-side error tracking for observability
export function trackApiError(error: ApiError) {
  console.error("🚨 API Error:", {
    message: error.message,
    status: error.status,
    url: error.url,
    timestamp: error.timestamp.toISOString(),
    retryCount: error.retryCount,
    stack: error.stack
  });
  
  // In production, you could send this to an error tracking service
  if (import.meta.env.PROD) {
    // Example: Sentry, LogRocket, or custom analytics
    // errorTracker.captureException(error);
  }
}

async function refreshToken() {
  if (!refreshing) {
    refreshing = fetch(`${API_BASE}/api/auth/refresh`, {
      method: "POST",
      credentials: "include",
    })
      .then(r => (r.ok ? r.json() : null))
      .then(j => j?.accessToken ?? null)
      .finally(() => (refreshing = null));
  }
  return refreshing;
}

export async function apiFetch(path: string, init: RequestInit = {}, retryCount = 0): Promise<Response> {
  const url = path.startsWith("http") ? path : `${API_BASE}${path}`;
  const token = localStorage.getItem("tat_access_token");
  const maxRetries = 2;

  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (!headers.has("Content-Type") && !(init.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  if (token) headers.set("Authorization", `Bearer ${token}`);

  try {
    let res = await fetch(url, { 
      ...init, 
      headers, 
      credentials: "include", 
      mode: "cors"
    });

    // Try once to refresh on 401
    if (res.status === 401 && retryCount === 0) {
      const newToken = await refreshToken();
      if (newToken) {
        localStorage.setItem("tat_access_token", newToken);
        headers.set("Authorization", `Bearer ${newToken}`);
        res = await fetch(url, { ...init, headers, credentials: "include", mode: "cors" });
      } else {
        // Clear invalid token and redirect to login
        localStorage.removeItem("tat_access_token");
        const error = createApiError(`Unauthorized: ${res.status}`, res.status, url, retryCount);
        trackApiError(error);
        throw error;
      }
    }

    // Handle other HTTP errors
    if (!res.ok) {
      const errorText = await res.text().catch(() => 'Unknown error');
      const error = createApiError(
        `${res.status}: ${res.statusText} - ${errorText}`, 
        res.status, 
        url, 
        retryCount
      );
      trackApiError(error);
      throw error;
    }

    return res;

  } catch (error) {
    // Network errors or timeout - retry if possible
    if (retryCount < maxRetries && !(error as ApiError).status) {
      console.warn(`🔄 Retrying API call (${retryCount + 1}/${maxRetries}): ${url}`);
      await new Promise(resolve => setTimeout(resolve, Math.pow(2, retryCount) * 1000)); // Exponential backoff
      return apiFetch(path, init, retryCount + 1);
    }

    // Create and track the error
    const apiError = error instanceof Error 
      ? createApiError(error.message, (error as ApiError).status, url, retryCount)
      : createApiError('Unknown network error', undefined, url, retryCount);
    
    trackApiError(apiError);
    throw apiError;
  }
}

// Guarded wrapper for mutations with error handling and toasts
export async function guarded<T>(fn: () => Promise<T>, showToast = true) {
  try {
    const result = await fn();
    return result;
  } catch (e: any) {
    const message = e?.message || "Unexpected error";
    if (showToast) {
      // Import toast dynamically to avoid circular dependencies
      import("@/hooks/use-toast").then(({ toast }) => {
        toast({
          variant: "destructive",
          title: "Operation failed", 
          description: message
        });
      });
    }
    throw e;
  }
}
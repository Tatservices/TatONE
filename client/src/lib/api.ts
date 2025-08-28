const API_BASE = import.meta.env.VITE_API_BASE?.replace(/\/$/, "") || "";

let refreshing: Promise<string | null> | null = null;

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

export async function apiFetch(path: string, init: RequestInit = {}) {
  const url = path.startsWith("http") ? path : `${API_BASE}${path}`;
  const token = localStorage.getItem("tat_access_token");

  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (!headers.has("Content-Type") && !(init.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  if (token) headers.set("Authorization", `Bearer ${token}`);

  let res = await fetch(url, { ...init, headers, credentials: "include", mode: "cors" });

  // try once to refresh on 401
  if (res.status === 401) {
    const newToken = await refreshToken();
    if (newToken) {
      localStorage.setItem("tat_access_token", newToken);
      headers.set("Authorization", `Bearer ${newToken}`);
      res = await fetch(url, { ...init, headers, credentials: "include", mode: "cors" });
    }
  }
  
  return res;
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
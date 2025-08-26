let refreshing: Promise<string|null> | null = null;

const API = import.meta.env.VITE_API_BASE?.replace(/\/$/, "") || "";

async function refreshToken(): Promise<string|null> {
  if (!refreshing) {
    refreshing = fetch(`${API}/api/auth/refresh`, { credentials: "include" })
      .then(r => r.ok ? r.json() : null)
      .then(j => j?.accessToken ?? null)
      .finally(() => { refreshing = null; });
  }
  return refreshing;
}

export async function apiFetch(path: string, opts: RequestInit = {}) {
  const url = path.startsWith("http") ? path : `${API}${path}`;
  const token = localStorage.getItem("tat_access_token");
  const headers: Record<string,string> = { Accept:"application/json", ...(opts.headers as any) };
  if (token) headers.Authorization = `Bearer ${token}`;

  let res = await fetch(url, { ...opts, headers, credentials: "include", mode: "cors" });

  if (res.status === 401) {
    const next = await refreshToken();
    if (next) {
      localStorage.setItem("tat_access_token", next);
      headers.Authorization = `Bearer ${next}`;
      res = await fetch(url, { ...opts, headers, credentials: "include", mode: "cors" });
    }
  }

  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`HTTP ${res.status} ${res.statusText} :: ${txt.slice(0,300)}`);
  }
  return res;
}
// Single source of truth for all HTTP
export type ApiOptions = RequestInit & { auth?: boolean };

const API_BASE = import.meta.env.VITE_API_BASE?.replace(/\/$/, "") || "";

const getToken = () => localStorage.getItem("tat_access_token");

export async function apiFetch(path: string, opts: ApiOptions = {}) {
  const url = path.startsWith("http") ? path : `${API_BASE}${path}`;
  const headers = new Headers(opts.headers || {});
  headers.set("Accept", "application/json");

  if (opts.auth !== false) {
    const t = getToken();
    if (t) headers.set("Authorization", `Bearer ${t}`);
  }

  // NOTE: do not set Content-Type for FormData; browser will set boundary
  const body = opts.body instanceof FormData ? opts.body : opts.body;

  const res = await fetch(url, { ...opts, headers, body, credentials: "include", mode: "cors" });

  if (res.status === 401) {
    // optional: handle refresh here
    throw new Error("UNAUTHORIZED");
  }
  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    throw new Error(`HTTP ${res.status}: ${txt}`);
  }
  const ct = res.headers.get("content-type") || "";
  return ct.includes("application/json") ? res.json() : res;
}
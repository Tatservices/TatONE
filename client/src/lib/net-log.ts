// Network logger for development debugging
export function logFetch() {
  const orig = window.fetch;
  window.fetch = async (url: RequestInfo | URL, opts?: RequestInit) => {
    console.debug("→", url, opts);
    const res = await orig(url, opts);
    console.debug("←", res.status, url);
    return res;
  };
}

if (import.meta.env.DEV) logFetch();
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import "./lib/net-log";
import { ErrorBoundary } from "./app/ErrorBoundary";
import { attachUIObservers } from "./lib/observe";

// Kill stale UI & service worker cache during stabilization
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.getRegistrations().then(regs => regs.forEach(r => r.unregister()));
}

// Attach UI observers to detect unresponsive buttons
attachUIObservers();

createRoot(document.getElementById("root")!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);

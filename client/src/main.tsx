import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import "./lib/net-log";
import { ErrorBoundary } from "./app/ErrorBoundary";

createRoot(document.getElementById("root")!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);

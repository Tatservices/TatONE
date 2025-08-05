// Windows-specific startup script
import { config } from "dotenv";
import express from "express";
import { createServer } from "http";
import { serveStatic } from "./server/vite.js";
import { registerRoutes } from "./server/routes.js";

// Load environment variables
config();

const app = express();

// Add logging middleware
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`${new Date().toLocaleTimeString()} [express] ${req.method} ${req.originalUrl} ${res.statusCode} in ${duration}ms`);
  });
  next();
});

async function startServer() {
  const server = await registerRoutes(app);

  // Error handling
  app.use((err, _req, res, _next) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";
    res.status(status).json({ message });
    console.error(err);
  });

  // Serve static files (production mode)
  serveStatic(app);

  const port = parseInt(process.env.PORT || '5000', 10);
  const host = 'localhost'; // Force localhost for Windows

  server.listen(port, host, () => {
    console.log(`[express] serving on port ${port} (host: ${host})`);
    console.log(`Open your browser to: http://localhost:${port}`);
  });
}

startServer().catch(console.error);
import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import { db } from "./db";

// Extend Express Request type to include session
declare module 'express-session' {
  interface SessionData {
    user?: {
      id: string;
      username: string;
      role: string;
      permissions: string[];
    };
  }
}

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Session configuration
const PgSession = connectPgSimple(session);
app.use(session({
  store: new PgSession({
    conString: process.env.DATABASE_URL,
    tableName: 'session',
    createTableIfMissing: true,
  }),
  secret: process.env.SESSION_SECRET || 'tat-facility-management-secret-key',
  resave: true, // Force session save on every request
  saveUninitialized: false, // Don't create session until something stored
  rolling: true, // Reset expiration on activity
  cookie: {
    secure: false, // Allow cookies over HTTP in development
    httpOnly: true, // Standard security practice
    maxAge: 24 * 60 * 60 * 1000, // 24 hours
    sameSite: 'lax', // Allow same-site requests
    path: '/', // Ensure cookie applies to all paths
  }
}));

// Session validation middleware  
app.use((req, res, next) => {
  // Ensure session exists
  if (req.path.startsWith('/api/') && req.sessionID) {
    // Log session status for auth-related endpoints only
    if (req.path.includes('/auth/')) {
      console.log(`Auth request: ${req.method} ${req.path} - Session: ${req.sessionID.slice(0,8)}... - User: ${req.session.user ? 'authenticated' : 'not authenticated'}`);
    }
  }
  next();
});

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

(async () => {
  const server = await registerRoutes(app);

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    res.status(status).json({ message });
    throw err;
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  // ALWAYS serve the app on the port specified in the environment variable PORT
  // Other ports are firewalled. Default to 5000 if not specified.
  // this serves both the API and the client.
  // It is the only port that is not firewalled.
  const port = parseInt(process.env.PORT || '5000', 10);
  const isWindows = process.platform === 'win32';
  const host = isWindows ? 'localhost' : '0.0.0.0';
  
  const listenOptions: any = { port, host };
  if (!isWindows) {
    listenOptions.reusePort = true;
  }
  
  server.listen(listenOptions, () => {
    log(`serving on port ${port} (host: ${host})`);
  });
})();

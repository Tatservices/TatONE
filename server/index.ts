import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import { db } from "./db";
import { validateAuthToken } from "./token-auth";

// Extend Express Request type to include user
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        username: string;
        role: string;
        permissions: string[];
      };
    }
  }
}

// Production secrets validation
function validateProductionSecrets() {
  const requiredSecrets = ['DATABASE_URL'];
  const isProduction = process.env.NODE_ENV === 'production';
  
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`Port: ${process.env.PORT || '5000'}`);
  
  if (isProduction) {
    console.log('Running production environment validation...');
    
    const missingSecrets = requiredSecrets.filter(secret => !process.env[secret]);
    
    if (missingSecrets.length > 0) {
      console.error('STARTUP ERROR: Missing required production secrets:', missingSecrets.join(', '));
      console.error('Please configure these environment variables in your deployment settings.');
      console.error('Required secrets for production:');
      console.error('- DATABASE_URL: PostgreSQL connection string');
      process.exit(1);
    }
    
    console.log('✓ All required production secrets are configured');
    
    // Log available environment variables (without values for security)
    console.log('Available environment variables:');
    Object.keys(process.env).sort().forEach(key => {
      if (!key.toLowerCase().includes('secret') && !key.toLowerCase().includes('password') && !key.toLowerCase().includes('token')) {
        console.log(`  ${key}: ${key === 'DATABASE_URL' ? '[CONFIGURED]' : process.env[key]}`);
      } else {
        console.log(`  ${key}: [REDACTED]`);
      }
    });
  } else {
    console.log('Running in development mode - skipping production secrets validation');
  }
}

// Process error handlers
process.on('uncaughtException', (error) => {
  console.error('UNCAUGHT EXCEPTION:', error);
  console.error('Stack trace:', error.stack);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('UNHANDLED PROMISE REJECTION at:', promise);
  console.error('Reason:', reason);
  process.exit(1);
});

process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully');
  process.exit(0);
});

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Auth middleware
app.use((req, res, next) => {
  // Get token from Authorization header or query param
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith('Bearer ') 
    ? authHeader.substring(7)
    : req.query.token as string;
  
  if (token) {
    const user = validateAuthToken(token);
    if (user) {
      req.user = user;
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
  try {
    console.log('=== TAT Facility Management System - Server Startup ===');
    console.log(`Startup time: ${new Date().toISOString()}`);
    
    // Validate production secrets before starting
    validateProductionSecrets();
    
    // Test database connection
    console.log('Testing database connection...');
    await db.execute('SELECT 1');
    console.log('✓ Database connection successful');
    
    // Health check endpoint for deployment monitoring
    app.get('/health', async (req, res) => {
      try {
        // Test database connectivity
        await db.execute('SELECT 1');
        
        res.status(200).json({
          status: 'healthy',
          timestamp: new Date().toISOString(),
          uptime: process.uptime(),
          database: 'connected',
          environment: process.env.NODE_ENV || 'development'
        });
      } catch (error) {
        console.error('Health check failed:', error);
        res.status(503).json({
          status: 'unhealthy',
          timestamp: new Date().toISOString(),
          uptime: process.uptime(),
          database: 'disconnected',
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    });

    console.log('Registering API routes...');
    const server = await registerRoutes(app);
    console.log('✓ API routes registered successfully');

    app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
      console.error('Express error handler:', err);
      console.error('Error details:', {
        message: err.message,
        status: err.status || err.statusCode || 500,
        stack: err.stack
      });
      
      const status = err.status || err.statusCode || 500;
      const message = err.message || "Internal Server Error";

      res.status(status).json({ 
        message,
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
      });
      
      // Don't throw in production to avoid crashes
      if (process.env.NODE_ENV !== 'production') {
        throw err;
      }
    });

    // importantly only setup vite in development and after
    // setting up all the other routes so the catch-all route
    // doesn't interfere with the other routes
    console.log(`Setting up ${app.get("env") === "development" ? "Vite development server" : "static file serving"}...`);
    if (app.get("env") === "development") {
      await setupVite(app, server);
      console.log('✓ Vite development server configured');
    } else {
      serveStatic(app);
      console.log('✓ Static file serving configured');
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
  
    console.log(`Starting server on ${host}:${port}...`);
    server.listen(listenOptions, () => {
      console.log(`✓ Server started successfully on port ${port} (host: ${host})`);
      console.log(`✓ Health check available at: http://${host}:${port}/health`);
      console.log(`✓ Application ready for deployment`);
      console.log('=== Server startup completed successfully ===');
      log(`serving on port ${port} (host: ${host})`);
    });
    
  } catch (error) {
    console.error('STARTUP ERROR:', error);
    console.error('Stack trace:', error instanceof Error ? error.stack : 'No stack trace available');
    process.exit(1);
  }
})();

import express, { type Request, Response, NextFunction } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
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
  const optionalSecrets = ['PUBLIC_OBJECT_SEARCH_PATHS', 'PRIVATE_OBJECT_DIR'];
  const isProduction = process.env.NODE_ENV === 'production';
  
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`Port: ${process.env.PORT || '5000'}`);
  console.log(`Node version: ${process.version}`);
  console.log(`Platform: ${process.platform}`);
  console.log(`Architecture: ${process.arch}`);
  
  if (isProduction) {
    console.log('Running production environment validation...');
    
    const missingSecrets = requiredSecrets.filter(secret => !process.env[secret]);
    
    if (missingSecrets.length > 0) {
      console.error('STARTUP ERROR: Missing required production secrets:', missingSecrets.join(', '));
      console.error('Please configure these environment variables in your deployment settings.');
      console.error('Required secrets for production:');
      console.error('- DATABASE_URL: PostgreSQL connection string for database access');
      console.error('Optional secrets that may be needed:');
      console.error('- PUBLIC_OBJECT_SEARCH_PATHS: Object storage public paths');
      console.error('- PRIVATE_OBJECT_DIR: Object storage private directory');
      process.exit(1);
    }
    
    console.log('✓ All required production secrets are configured');
    
    // Check optional secrets
    const missingOptional = optionalSecrets.filter(secret => !process.env[secret]);
    if (missingOptional.length > 0) {
      console.warn('⚠ Optional secrets not configured:', missingOptional.join(', '));
      console.warn('Some features may not work without these secrets');
    }
    
    // Log available environment variables (without values for security)
    console.log('Available environment variables:');
    Object.keys(process.env).sort().forEach(key => {
      if (!key.toLowerCase().includes('secret') && !key.toLowerCase().includes('password') && !key.toLowerCase().includes('token') && !key.toLowerCase().includes('key')) {
        console.log(`  ${key}: ${key === 'DATABASE_URL' ? '[CONFIGURED]' : process.env[key]}`);
      } else {
        console.log(`  ${key}: [REDACTED]`);
      }
    });
  } else {
    console.log('Running in development mode - skipping production secrets validation');
  }
}

// Enhanced process error handlers with better logging
process.on('uncaughtException', (error) => {
  console.error('=== UNCAUGHT EXCEPTION ===');
  console.error('Error:', error.message);
  console.error('Stack trace:', error.stack);
  
  // Check if this is a database connection error that's recoverable
  const isDatabaseConnectionError = error.message.includes('terminating connection due to administrator command') ||
                                   error.message.includes('Connection terminated') ||
                                   error.message.includes('server closed the connection unexpectedly');
  
  if (isDatabaseConnectionError) {
    console.warn('Database connection terminated - this is normal for serverless databases like Neon');
    console.warn('The connection will be automatically restored on the next request');
    console.error('=============================');
    // Don't exit for normal database connection issues
    return;
  }
  
  console.error('Process will exit now');
  console.error('=============================');
  
  // In production, log to external service if available
  if (process.env.NODE_ENV === 'production') {
    console.error('CRITICAL: Uncaught exception in production environment');
  }
  
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('=== UNHANDLED PROMISE REJECTION ===');
  console.error('Promise:', promise);
  console.error('Reason:', reason);
  
  // Check if this is a database connection error that's recoverable
  const reasonString = reason instanceof Error ? reason.message : String(reason);
  const isDatabaseConnectionError = reasonString.includes('terminating connection due to administrator command') ||
                                   reasonString.includes('Connection terminated') ||
                                   reasonString.includes('server closed the connection unexpectedly');
  
  if (isDatabaseConnectionError) {
    console.warn('Database connection issue in promise - this is normal for serverless databases like Neon');
    console.warn('The connection will be automatically restored on the next request');
    console.error('===================================');
    // Don't exit for normal database connection issues
    return;
  }
  
  console.error('Process will exit now');
  console.error('===================================');
  
  // In production, log to external service if available
  if (process.env.NODE_ENV === 'production') {
    console.error('CRITICAL: Unhandled promise rejection in production environment');
  }
  
  process.exit(1);
});

process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully...');
  console.log('Performing cleanup operations...');
  
  // Add any cleanup operations here
  setTimeout(() => {
    console.log('Graceful shutdown completed');
    process.exit(0);
  }, 1000);
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully...');
  console.log('Performing cleanup operations...');
  
  // Add any cleanup operations here
  setTimeout(() => {
    console.log('Graceful shutdown completed');
    process.exit(0);
  }, 1000);
});

// Additional error handling for warnings
process.on('warning', (warning) => {
  console.warn('Process Warning:', warning.name);
  console.warn('Message:', warning.message);
  if (warning.stack) {
    console.warn('Stack:', warning.stack);
  }
});

const app = express();

// Enhanced CORS configuration for production-ready cross-origin requests
const ORIGINS = [
  "https://tatifmservices.replit.app",   // prod UI
  "https://*.spock.replit.dev",          // your preview
  "https://*.replit.dev",                // dev preview URLs
  "https://*.replit.app",                // app URLs
  "http://localhost:5173",               // local dev
  "http://localhost:3000",               // alternative local
];

app.set("trust proxy", 1); // required if behind a proxy/CDN

app.use(cors({
  origin: (origin, cb) => cb(null, !origin || ORIGINS.some(o =>
    o.includes("*") ? new RegExp("^" + o.replace(/\./g,"\\.").replace("*",".*") + "$").test(origin) : o === origin
  )),
  credentials: true,
  allowedHeaders: ["Authorization","Content-Type","X-Requested-With"],
  methods: ["GET","POST","PUT","PATCH","DELETE","OPTIONS"],
}));

app.use(cookieParser());
app.use(express.json({ limit: '10mb' })); // Increased limit for file uploads
app.use(express.urlencoded({ extended: false, limit: '10mb' }));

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

// Main startup function with comprehensive error handling
async function startServer() {
  console.log('=== TAT Facility Management System - Server Startup ===');
  console.log(`Startup time: ${new Date().toISOString()}`);
  
  // Validate production secrets before starting
  validateProductionSecrets();
    
    // Test database connection
    console.log('Testing database connection...');
    await db.execute('SELECT 1');
    console.log('✓ Database connection successful');
    
    // Enhanced health check endpoint for deployment monitoring
    app.get('/health', async (req, res) => {
      const healthCheck = {
        status: 'healthy',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        memory: process.memoryUsage(),
        environment: process.env.NODE_ENV || 'development',
        nodeVersion: process.version,
        database: 'unknown',
        objectStorage: 'unknown'
      };

      try {
        // Test database connectivity with timeout
        const dbStart = Date.now();
        await Promise.race([
          db.execute('SELECT 1'),
          new Promise((_, reject) => 
            setTimeout(() => reject(new Error('Database timeout')), 5000)
          )
        ]);
        const dbLatency = Date.now() - dbStart;
        healthCheck.database = `connected (${dbLatency}ms)`;
        
        // Check object storage availability
        const hasObjectStorage = !!(process.env.PUBLIC_OBJECT_SEARCH_PATHS || process.env.PRIVATE_OBJECT_DIR);
        healthCheck.objectStorage = hasObjectStorage ? 'configured' : 'not configured';
        
        res.status(200).json(healthCheck);
        
      } catch (error) {
        console.error('Health check failed:', error);
        healthCheck.status = 'unhealthy';
        healthCheck.database = 'disconnected';
        
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        
        res.status(503).json({
          ...healthCheck,
          error: errorMessage,
          details: {
            type: error instanceof Error ? error.constructor.name : 'UnknownError',
            timestamp: new Date().toISOString()
          }
        });
      }
    });

    // Additional readiness probe for deployments
    app.get('/ready', async (req, res) => {
      try {
        // Quick readiness check without extensive testing
        await db.execute('SELECT 1');
        res.status(200).json({ 
          ready: true, 
          timestamp: new Date().toISOString() 
        });
      } catch (error) {
        console.error('Readiness check failed:', error);
        res.status(503).json({ 
          ready: false, 
          error: error instanceof Error ? error.message : 'Unknown error',
          timestamp: new Date().toISOString() 
        });
      }
    });

    console.log('Registering API routes...');
    await registerRoutes(app);
    console.log('✓ API routes registered successfully');

    // Cache busting and URL decoding middleware for SPA routing before Vite setup
    app.use((req, res, next) => {
      // Add no-cache headers for index.html to prevent stale UI
      if (req.path === '/' || req.path === '/index.html') {
        res.setHeader('Cache-Control', 'no-store, must-revalidate');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Expires', '0');
      }
      
      // Only process non-API routes that have encoding issues
      if (!req.path.startsWith('/api') && (req.originalUrl.includes('%3F') || req.originalUrl.includes('%3D'))) {
        const decodedUrl = req.originalUrl.replace(/%3F/g, '?').replace(/%3D/g, '=');
        console.log(`[SPA] Fixing encoded URL: ${req.originalUrl} → ${decodedUrl}`);
        return res.redirect(302, decodedUrl);
      }
      next();
    });

    // Enhanced Express error handler with better logging and resilience
    app.use((err: any, req: Request, res: Response, _next: NextFunction) => {
      const timestamp = new Date().toISOString();
      const requestId = req.headers['x-request-id'] || 'unknown';
      const userAgent = req.headers['user-agent'] || 'unknown';
      
      console.error('=== EXPRESS ERROR HANDLER ===');
      console.error('Timestamp:', timestamp);
      console.error('Request ID:', requestId);
      console.error('Method:', req.method);
      console.error('URL:', req.url);
      console.error('User Agent:', userAgent);
      console.error('Error:', err.message);
      console.error('Error Type:', err.constructor.name);
      console.error('Status:', err.status || err.statusCode || 500);
      
      if (err.stack) {
        console.error('Stack trace:', err.stack);
      }
      
      console.error('Request body:', JSON.stringify(req.body, null, 2));
      console.error('Request params:', JSON.stringify(req.params, null, 2));
      console.error('Request query:', JSON.stringify(req.query, null, 2));
      console.error('=============================');
      
      const status = err.status || err.statusCode || 500;
      const message = err.message || "Internal Server Error";
      
      // Don't send sensitive information in production
      const response: any = {
        error: true,
        message: process.env.NODE_ENV === 'production' && status >= 500 ? 'Internal Server Error' : message,
        timestamp,
        requestId
      };

      // Add stack trace in development
      if (process.env.NODE_ENV === 'development') {
        response.stack = err.stack;
        response.details = {
          type: err.constructor.name,
          originalMessage: err.message
        };
      }

      res.status(status).json(response);
      
      // Don't throw in production to avoid crashes
      if (process.env.NODE_ENV !== 'production' && status < 500) {
        throw err;
      }
    });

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
  
  // Create HTTP server from Express app
  const { createServer } = await import('http');
  const server = createServer(app);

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
  
  // Enhanced server startup with error handling and timeout
  const serverStartPromise = new Promise<void>((resolve, reject) => {
    const serverInstance = server.listen(listenOptions, () => {
      console.log(`✓ Server started successfully on port ${port} (host: ${host})`);
      console.log(`✓ Health check available at: http://${host}:${port}/health`);
      console.log(`✓ Readiness check available at: http://${host}:${port}/ready`);
      console.log(`✓ Application ready for deployment`);
      console.log('=== Server startup completed successfully ===');
      log(`serving on port ${port} (host: ${host})`);
      resolve();
    });
    
    serverInstance.on('error', (error: any) => {
      console.error('Server startup error:', error);
      if (error.code === 'EADDRINUSE') {
        console.error(`Port ${port} is already in use. Please ensure no other process is using this port.`);
        console.error('In production deployments, Replit will manage port allocation automatically.');
      } else if (error.code === 'EACCES') {
        console.error(`Permission denied to bind to port ${port}. Check port permissions.`);
      }
      reject(error);
    });
    
    // Set a timeout for server startup
    setTimeout(() => {
      reject(new Error(`Server startup timeout after 30 seconds on port ${port}`));
    }, 30000);
  });
  
  // Wait for server to start with proper error handling
  await serverStartPromise;
}

// Start the server with comprehensive error handling and timeout
(async () => {
  try {
    // Set overall startup timeout
    const startupTimeout = setTimeout(() => {
      console.error('STARTUP TIMEOUT: Server failed to start within 60 seconds');
      process.exit(1);
    }, 60000);

    await startServer();
    clearTimeout(startupTimeout);
    
  } catch (error) {
    console.error('STARTUP ERROR:', error);
    console.error('Stack trace:', error instanceof Error ? error.stack : 'No stack trace available');
    console.error('Please check the above error details and ensure all required environment variables are configured.');
    process.exit(1);
  }
})();

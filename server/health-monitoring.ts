import { performance } from 'perf_hooks';
import { db } from './db';
import { sql } from 'drizzle-orm';
import { Request, Response } from 'express';

interface HealthMetrics {
  timestamp: string;
  uptime: number;
  memory: NodeJS.MemoryUsage;
  cpu: {
    loadAverage: number[];
    usage: number;
  };
  database: {
    status: 'healthy' | 'degraded' | 'down';
    latency: number;
    error?: string;
  };
  services: {
    [key: string]: {
      status: 'healthy' | 'degraded' | 'down';
      latency: number;
      error?: string;
    };
  };
  environment: string;
  version: string;
}

class HealthMonitor {
  private startTime: number;
  private healthChecks: Map<string, () => Promise<{ status: string; latency: number; error?: string }>>;

  constructor() {
    this.startTime = Date.now();
    this.healthChecks = new Map();
    
    // Register default health checks
    this.registerHealthCheck('database', this.checkDatabase.bind(this));
    this.registerHealthCheck('memory', this.checkMemory.bind(this));
    this.registerHealthCheck('storage', this.checkStorage.bind(this));
  }

  registerHealthCheck(
    name: string, 
    check: () => Promise<{ status: string; latency: number; error?: string }>
  ) {
    this.healthChecks.set(name, check);
  }

  async checkDatabase(): Promise<{ status: string; latency: number; error?: string }> {
    const start = performance.now();
    
    try {
      // Simple connectivity test
      await db.execute(sql`SELECT 1`);
      const latency = performance.now() - start;
      
      if (latency > 1000) {
        return { status: 'degraded', latency, error: 'High database latency' };
      }
      
      return { status: 'healthy', latency };
    } catch (error: any) {
      const latency = performance.now() - start;
      return { 
        status: 'down', 
        latency, 
        error: `Database connection failed: ${error.message}` 
      };
    }
  }

  async checkMemory(): Promise<{ status: string; latency: number; error?: string }> {
    const start = performance.now();
    const memUsage = process.memoryUsage();
    const latency = performance.now() - start;
    
    // Convert bytes to MB
    const heapUsedMB = memUsage.heapUsed / 1024 / 1024;
    const heapTotalMB = memUsage.heapTotal / 1024 / 1024;
    
    const memoryUsagePercent = (heapUsedMB / heapTotalMB) * 100;
    
    if (memoryUsagePercent > 90) {
      return { 
        status: 'degraded', 
        latency, 
        error: `High memory usage: ${memoryUsagePercent.toFixed(2)}%` 
      };
    }
    
    if (memoryUsagePercent > 95) {
      return { 
        status: 'down', 
        latency, 
        error: `Critical memory usage: ${memoryUsagePercent.toFixed(2)}%` 
      };
    }
    
    return { status: 'healthy', latency };
  }

  async checkStorage(): Promise<{ status: string; latency: number; error?: string }> {
    const start = performance.now();
    
    try {
      // Check if object storage is configured
      const publicPaths = process.env.PUBLIC_OBJECT_SEARCH_PATHS;
      const privatePath = process.env.PRIVATE_OBJECT_DIR;
      
      const latency = performance.now() - start;
      
      if (!publicPaths && !privatePath) {
        return { 
          status: 'degraded', 
          latency, 
          error: 'Object storage not configured' 
        };
      }
      
      return { status: 'healthy', latency };
    } catch (error: any) {
      const latency = performance.now() - start;
      return { 
        status: 'down', 
        latency, 
        error: `Storage check failed: ${error.message}` 
      };
    }
  }

  getCPUUsage(): { loadAverage: number[]; usage: number } {
    const loadAvg = process.platform !== 'win32' ? require('os').loadavg() : [0, 0, 0];
    
    // Simple CPU usage calculation (this is a basic implementation)
    const usage = loadAvg[0] * 100; // Approximate CPU usage percentage
    
    return {
      loadAverage: loadAvg,
      usage: Math.min(usage, 100) // Cap at 100%
    };
  }

  async getComprehensiveMetrics(): Promise<HealthMetrics> {
    const services: { [key: string]: any } = {};
    
    // Run all health checks in parallel
    const healthCheckPromises = Array.from(this.healthChecks.entries()).map(
      async ([name, check]) => {
        try {
          const result = await Promise.race([
            check(),
            new Promise((_, reject) => 
              setTimeout(() => reject(new Error('Health check timeout')), 5000)
            )
          ]) as { status: string; latency: number; error?: string };
          
          return [name, result];
        } catch (error: any) {
          return [name, { 
            status: 'down', 
            latency: 5000, 
            error: `Health check failed: ${error.message}` 
          }];
        }
      }
    );

    const healthResults = await Promise.all(healthCheckPromises);
    
    // Separate database from other services
    let databaseHealth = { status: 'down' as const, latency: 0 };
    
    healthResults.forEach(([name, result]) => {
      if (name === 'database') {
        databaseHealth = result as any;
      } else {
        services[name as string] = result;
      }
    });

    return {
      timestamp: new Date().toISOString(),
      uptime: Date.now() - this.startTime,
      memory: process.memoryUsage(),
      cpu: this.getCPUUsage(),
      database: databaseHealth,
      services,
      environment: process.env.NODE_ENV || 'development',
      version: process.env.npm_package_version || '1.0.0'
    };
  }

  async getSimpleHealth(): Promise<{ status: string; timestamp: string; uptime: number }> {
    try {
      const dbCheck = await this.checkDatabase();
      const memCheck = await this.checkMemory();
      
      let overallStatus = 'healthy';
      
      if (dbCheck.status === 'down' || memCheck.status === 'down') {
        overallStatus = 'down';
      } else if (dbCheck.status === 'degraded' || memCheck.status === 'degraded') {
        overallStatus = 'degraded';
      }
      
      return {
        status: overallStatus,
        timestamp: new Date().toISOString(),
        uptime: Date.now() - this.startTime
      };
    } catch (error) {
      return {
        status: 'down',
        timestamp: new Date().toISOString(),
        uptime: Date.now() - this.startTime
      };
    }
  }
}

// Create singleton instance
export const healthMonitor = new HealthMonitor();

// Express middleware for health checks
export const healthEndpoint = async (req: Request, res: Response) => {
  try {
    const health = await healthMonitor.getSimpleHealth();
    
    const statusCode = health.status === 'healthy' ? 200 : 
                      health.status === 'degraded' ? 200 : 503;
    
    res.status(statusCode).json(health);
  } catch (error: any) {
    res.status(503).json({
      status: 'down',
      timestamp: new Date().toISOString(),
      error: error.message
    });
  }
};

export const readinessEndpoint = async (req: Request, res: Response) => {
  try {
    const dbCheck = await healthMonitor.checkDatabase();
    
    if (dbCheck.status === 'down') {
      return res.status(503).json({
        status: 'not_ready',
        reason: 'Database not available',
        timestamp: new Date().toISOString()
      });
    }
    
    res.json({
      status: 'ready',
      timestamp: new Date().toISOString(),
      database: dbCheck.status
    });
  } catch (error: any) {
    res.status(503).json({
      status: 'not_ready',
      reason: error.message,
      timestamp: new Date().toISOString()
    });
  }
};

export const fullHealthEndpoint = async (req: Request, res: Response) => {
  try {
    const metrics = await healthMonitor.getComprehensiveMetrics();
    
    // Determine overall status
    let overallStatus = 'healthy';
    
    if (metrics.database.status === 'down') {
      overallStatus = 'down';
    } else {
      const serviceStatuses = Object.values(metrics.services).map(s => s.status);
      const hasCriticalIssue = serviceStatuses.some(status => status === 'down');
      const hasDegradedIssue = serviceStatuses.some(status => status === 'degraded');
      
      if (hasCriticalIssue) {
        overallStatus = 'down';
      } else if (hasDegradedIssue || metrics.database.status === 'degraded') {
        overallStatus = 'degraded';
      }
    }
    
    const response = {
      ...metrics,
      overall: overallStatus
    };
    
    const statusCode = overallStatus === 'healthy' ? 200 : 
                      overallStatus === 'degraded' ? 200 : 503;
    
    res.status(statusCode).json(response);
  } catch (error: any) {
    res.status(503).json({
      status: 'down',
      timestamp: new Date().toISOString(),
      error: error.message,
      overall: 'down'
    });
  }
};
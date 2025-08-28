// Client-side observability and error tracking utilities
import React from 'react';

interface ClientError {
  type: 'ui' | 'network' | 'unhandled';
  message: string;
  stack?: string | undefined;
  url?: string | undefined;
  userId?: string | undefined;
  timestamp: Date;
  context?: Record<string, any> | undefined;
}

class ObservabilityManager {
  private errors: ClientError[] = [];
  private isInitialized = false;

  initialize() {
    if (this.isInitialized) return;
    
    // Global error handler for uncaught JavaScript errors
    window.addEventListener('error', (event) => {
      this.trackError({
        type: 'ui',
        message: event.message,
        stack: event.error?.stack,
        url: event.filename,
        timestamp: new Date(),
        context: {
          lineno: event.lineno,
          colno: event.colno,
          source: 'window.error'
        }
      });
    });

    // Global handler for unhandled promise rejections
    window.addEventListener('unhandledrejection', (event) => {
      this.trackError({
        type: 'unhandled',
        message: event.reason?.message || String(event.reason),
        stack: event.reason?.stack,
        timestamp: new Date(),
        context: {
          source: 'unhandledrejection',
          reason: event.reason
        }
      });
    });

    // Intercept fetch to track network errors
    const originalFetch = window.fetch;
    window.fetch = async (...args) => {
      try {
        const response = await originalFetch(...args);
        
        // Track failed HTTP requests
        if (!response.ok) {
          const requestUrl = typeof args[0] === 'string' ? args[0] : 
                            args[0] instanceof Request ? args[0].url : 
                            args[0] instanceof URL ? args[0].toString() : 
                            'unknown';
          this.trackError({
            type: 'network',
            message: `HTTP ${response.status}: ${response.statusText}`,
            url: requestUrl,
            timestamp: new Date(),
            context: {
              status: response.status,
              statusText: response.statusText,
              method: args[1]?.method || 'GET',
              source: 'fetch.intercept'
            }
          });
        }
        
        return response;
      } catch (error) {
        // Track network errors
        const requestUrl = typeof args[0] === 'string' ? args[0] : 
                          args[0] instanceof Request ? args[0].url : 
                          args[0] instanceof URL ? args[0].toString() : 
                          'unknown';
        this.trackError({
          type: 'network',
          message: (error as Error).message,
          stack: (error as Error).stack,
          url: requestUrl,
          timestamp: new Date(),
          context: {
            method: args[1]?.method || 'GET',
            source: 'fetch.error'
          }
        });
        throw error;
      }
    };

    this.isInitialized = true;
    console.log('🔍 Client observability initialized');
  }

  trackError(error: Omit<ClientError, 'userId'>) {
    const enrichedError: ClientError = {
      ...error,
      userId: localStorage.getItem('tat_user_id') || 'anonymous'
    };

    this.errors.push(enrichedError);
    
    // Log to console with structured format
    console.error('🚨 Client Error Tracked:', {
      type: enrichedError.type,
      message: enrichedError.message,
      url: enrichedError.url,
      timestamp: enrichedError.timestamp.toISOString(),
      userId: enrichedError.userId,
      context: enrichedError.context
    });

    // Keep only last 100 errors to prevent memory leaks
    if (this.errors.length > 100) {
      this.errors = this.errors.slice(-100);
    }

    // In production, send to error tracking service
    if (import.meta.env.PROD) {
      this.sendToErrorService(enrichedError);
    }
  }

  private async sendToErrorService(error: ClientError) {
    try {
      // Example: Send to your error tracking service
      // await fetch('/api/errors', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify(error)
      // });
    } catch (e) {
      console.warn('Failed to send error to tracking service:', e);
    }
  }

  getRecentErrors(limit = 10): ClientError[] {
    return this.errors.slice(-limit);
  }

  clearErrors() {
    this.errors = [];
  }

  // Performance monitoring
  markPerformance(name: string, detail?: any) {
    if (performance.mark) {
      performance.mark(name);
      console.log(`⚡ Performance mark: ${name}`, detail);
    }
  }

  measurePerformance(startMark: string, endMark: string, name: string) {
    if (performance.measure) {
      try {
        performance.measure(name, startMark, endMark);
        const measure = performance.getEntriesByName(name)[0];
        if (measure) {
          console.log(`📊 Performance measure: ${name} = ${measure.duration.toFixed(2)}ms`);
          return measure.duration;
        }
      } catch (e) {
        console.warn('Performance measurement failed:', e);
      }
    }
    return 0;
  }
}

// Singleton instance
export const observability = new ObservabilityManager();

// Hook for using observability in React components
export const useObservability = () => {
  React.useEffect(() => {
    observability.initialize();
  }, []);

  return {
    trackError: (error: Omit<ClientError, 'userId' | 'timestamp'>) => 
      observability.trackError({ ...error, timestamp: new Date() }),
    markPerformance: observability.markPerformance.bind(observability),
    measurePerformance: observability.measurePerformance.bind(observability),
    getRecentErrors: observability.getRecentErrors.bind(observability)
  };
};
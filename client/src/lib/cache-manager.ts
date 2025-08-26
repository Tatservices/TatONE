import { QueryClient } from "@tanstack/react-query";

/**
 * Auto Cache Management System for TAT Facility Management
 * Handles automatic cache invalidation and refresh strategies
 */

export class CacheManager {
  private queryClient: QueryClient;
  private autoRefreshInterval: NodeJS.Timeout | null = null;
  private lastActivity: number = Date.now();

  constructor(queryClient: QueryClient) {
    this.queryClient = queryClient;
    this.setupAutoRefresh();
    this.setupActivityTracking();
  }

  /**
   * Auto-refresh cache every 5 minutes if user is active
   */
  private setupAutoRefresh() {
    this.autoRefreshInterval = setInterval(() => {
      const timeSinceLastActivity = Date.now() - this.lastActivity;
      
      // Only refresh if user was active in last 10 minutes
      if (timeSinceLastActivity < 10 * 60 * 1000) {
        this.refreshAllCaches();
      }
    }, 5 * 60 * 1000); // 5 minutes
  }

  /**
   * Track user activity for smart cache refresh
   */
  private setupActivityTracking() {
    const updateActivity = () => {
      this.lastActivity = Date.now();
    };

    window.addEventListener('click', updateActivity);
    window.addEventListener('keypress', updateActivity);
    window.addEventListener('scroll', updateActivity);
  }

  /**
   * Smart cache invalidation - invalidates related queries
   */
  public smartInvalidate(entityType: string, operation?: 'create' | 'update' | 'delete') {
    const relatedQueries = this.getRelatedQueries(entityType);
    
    relatedQueries.forEach(queryKey => {
      this.queryClient.invalidateQueries({ 
        queryKey: [queryKey],
        exact: false 
      });
    });

    // If it's a delete operation, also clear specific item caches
    if (operation === 'delete') {
      this.queryClient.removeQueries({ 
        queryKey: [entityType],
        exact: false 
      });
    }
  }

  /**
   * Get related queries for an entity type
   */
  private getRelatedQueries(entityType: string): string[] {
    const relationMap: Record<string, string[]> = {
      'service-partners': [
        '/api/service-partners',
        '/api/dashboard',
        '/api/analytics/allocations',
        '/api/car-rental-vendors'
      ],
      'drivers': [
        '/api/drivers',
        '/api/car-rental-drivers', 
        '/api/dashboard',
        '/api/analytics/compliance'
      ],
      'vehicles': [
        '/api/vehicles',
        '/api/dashboard',
        '/api/analytics/compliance'
      ],
      'car-rentals': [
        '/api/car-rentals',
        '/api/dashboard',
        '/api/analytics/allocations'
      ],
      'enquiries': [
        '/api/enquiries',
        '/api/dashboard'
      ],
      'service-tickets': [
        '/api/service-tickets',
        '/api/dashboard'
      ],
      'users': [
        '/api/admin/users',
        '/api/auth/me'
      ]
    };

    return relationMap[entityType] || [`/api/${entityType}`];
  }

  /**
   * Force refresh all critical caches
   */
  public refreshAllCaches() {
    const criticalQueries = [
      '/api/service-partners',
      '/api/drivers', 
      '/api/vehicles',
      '/api/car-rentals',
      '/api/enquiries',
      '/api/dashboard',
      '/api/analytics/allocations',
      '/api/analytics/compliance'
    ];

    criticalQueries.forEach(queryKey => {
      this.queryClient.refetchQueries({ 
        queryKey: [queryKey],
        exact: false 
      });
    });

    console.log('🔄 Auto-refreshed all caches');
  }

  /**
   * Clear all caches (nuclear option)
   */
  public clearAllCaches() {
    this.queryClient.clear();
    console.log('🧹 Cleared all caches');
  }

  /**
   * Optimistic update helper
   */
  public optimisticUpdate<T>(
    queryKey: string[], 
    updater: (old: T[] | undefined) => T[]
  ) {
    this.queryClient.setQueryData(queryKey, updater);
  }

  /**
   * Cleanup intervals on destroy
   */
  public destroy() {
    if (this.autoRefreshInterval) {
      clearInterval(this.autoRefreshInterval);
    }
  }
}

/**
 * Standard query key generator
 */
export const createQueryKey = (endpoint: string, params?: Record<string, any>) => {
  if (!params) return [endpoint];
  
  const searchParams = Object.entries(params)
    .filter(([_, value]) => value !== undefined && value !== null && value !== '')
    .map(([key, value]) => `${key}=${value}`)
    .join('&');
  
  return searchParams ? [endpoint, searchParams] : [endpoint];
};

/**
 * Auto-invalidating mutation wrapper
 */
export const createSmartMutation = (
  queryClient: QueryClient,
  cacheManager: CacheManager,
  entityType: string
) => {
  return {
    onSuccess: (operation: 'create' | 'update' | 'delete') => {
      cacheManager.smartInvalidate(entityType, operation);
    },
    onError: () => {
      // On error, still refresh to ensure consistency
      cacheManager.smartInvalidate(entityType);
    }
  };
};
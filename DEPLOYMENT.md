# TAT Facility Management System - Deployment Guide

## Production Deployment Requirements

### Required Environment Variables

The following environment variables **must** be configured in your Replit Deployment settings:

#### Database Configuration
- `DATABASE_URL` - PostgreSQL connection string for production database
  - Format: `postgresql://username:password@host:port/database`
  - Required for all database operations

#### Optional Environment Variables
- `PUBLIC_OBJECT_SEARCH_PATHS` - Object storage public paths (if using file uploads)
- `PRIVATE_OBJECT_DIR` - Object storage private directory (if using file uploads)

### Deployment Health Checks

The application provides multiple endpoints for monitoring deployment health:

#### Health Check Endpoint
- **URL**: `/health`
- **Method**: GET
- **Purpose**: Comprehensive health monitoring
- **Response**: JSON with system status, database connectivity, memory usage, and uptime
- **Use Case**: Primary health monitoring for load balancers and deployment systems

#### Readiness Probe Endpoint  
- **URL**: `/ready`
- **Method**: GET
- **Purpose**: Quick readiness check for deployment systems
- **Response**: Simple JSON indicating if the service is ready to accept traffic
- **Use Case**: Kubernetes-style readiness probes

### Server Configuration

#### Port Configuration
- **Production Port**: Automatically assigned by Replit (via `PORT` environment variable)
- **Development Port**: 5000 (default)
- **Host Binding**: `0.0.0.0` (required for container deployments)

#### Startup Process
1. Environment validation (production secrets check)
2. Database connectivity test
3. API routes registration
4. Static file serving setup (production) or Vite dev server (development)
5. Server startup with error handling and timeout protection

### Error Handling & Monitoring

#### Process Error Handlers
- **Uncaught Exceptions**: Logged with full stack traces and environment context
- **Unhandled Promise Rejections**: Captured and logged before process exit
- **Graceful Shutdown**: SIGTERM and SIGINT handlers with cleanup timeouts

#### Request Error Handling
- **Development**: Full error details and stack traces returned
- **Production**: Sanitized error messages to prevent information leakage
- **Logging**: Comprehensive request context logging including timestamps, user agents, and request details

### Deployment Checklist

Before deploying to production:

1. **Environment Variables**
   - [ ] `DATABASE_URL` configured with production database connection string
   - [ ] Object storage variables configured (if using file uploads)
   - [ ] No development-only variables in production

2. **Database**
   - [ ] Production database is accessible from deployment environment
   - [ ] Database schema is up to date (`npm run db:push` executed)
   - [ ] Database connection tested successfully

3. **Application**
   - [ ] Health check endpoint responds correctly (`/health`)
   - [ ] Readiness probe responds correctly (`/ready`)
   - [ ] No console errors in startup logs
   - [ ] All API routes respond as expected

4. **Security**
   - [ ] Production secrets are properly secured
   - [ ] No sensitive information in application logs
   - [ ] Error messages sanitized for production

### Troubleshooting Common Deployment Issues

#### "Application server is not starting properly"
- Check startup logs for specific error messages
- Verify all required environment variables are configured
- Test database connectivity manually
- Ensure no port conflicts in deployment environment

#### "Service is not responding to health checks"
- Verify `/health` endpoint is accessible
- Check if database connection is successful
- Monitor startup timeout (60 seconds maximum)
- Review process error logs for uncaught exceptions

#### "Missing or incorrectly configured production secrets"
- Verify `DATABASE_URL` is correctly formatted
- Test database connection from deployment environment
- Check deployment settings for all required environment variables
- Review startup logs for specific missing variables

### Performance Considerations

#### Startup Optimization
- Database connection pool configured for production load
- Health check endpoints optimized for fast response times
- Static file serving configured for production efficiency
- Error handling designed to prevent cascading failures

#### Monitoring Recommendations
- Set up automated health check monitoring on `/health` endpoint
- Monitor application startup time and success rate
- Track database connection latency via health check responses
- Set up alerts for process crashes and startup failures

## Development vs Production Differences

| Feature | Development | Production |
|---------|-------------|------------|
| Error Details | Full stack traces | Sanitized messages |
| Static Files | Vite dev server | Express static serving |
| Secrets Validation | Skipped | Required |
| Port Binding | localhost (Windows) | 0.0.0.0 |
| Health Checks | Full diagnostics | Optimized responses |
| Process Monitoring | Detailed logging | Structured logging |

## Support

For deployment issues:
1. Review this deployment guide
2. Check application startup logs
3. Test health check endpoints
4. Verify environment variable configuration
5. Contact Replit support for platform-specific issues
# TAT Integrated Facility Management System

## Overview

This is a comprehensive facility management system for TAT INTEGRATED FACILITY MANAGEMENT SERVICES PRIVATE LIMITED. The application is built as a full-stack web application that manages client enquiries, service partners, active clients, service tickets, car rentals, and billing operations. It's designed to streamline business operations and provide real-time insights through a dashboard interface.

## Company Information
- **Full Name**: TAT INTEGRATED FACILITY MANAGEMENT SERVICES PRIVATE LIMITED
- **Address**: #25, 1st Floor, 100ft Ring Road, Hoskerehalli, Banashankari 3rd Stage, Bangalore 560085, Karnataka
- **Website**: www.tatservices.in
- **Email**: tatifmservices@gmail.com
- **CIN**: U79110KA2025PTC201464
- **GST IN**: 29AALCT8092M1ZB
- **PAN No**: AALCT8092M
- **Bank Details**:
  - Account Number: 10228373403
  - IFSC: IDFB0080158
  - SWIFT Code: IDFBINBBMUM
  - Bank Name: IDFC FIRST
  - Branch: Sarjapura Road Branch

The system provides modules for:
- Client enquiry management with multi-category service selection
- Service partner management with vendor tracking
- Active client management with search capabilities
- Service ticket management with priority and status tracking
- Car rental booking system with automated messaging
- Client and vendor billing management with financial tracking
- Analytics dashboard with business metrics
- Admin credential management with Excel bulk operations and secure user management

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
The frontend uses React with TypeScript and follows a component-based architecture. The UI is built with shadcn/ui components using Radix UI primitives and styled with Tailwind CSS. The application uses Wouter for client-side routing and TanStack Query for server state management.

Key frontend decisions:
- **React + TypeScript**: Provides type safety and component reusability
- **shadcn/ui + Radix UI**: Ensures accessible, consistent UI components
- **Tailwind CSS**: Enables rapid styling with a utility-first approach
- **Wouter**: Lightweight routing solution for single-page application navigation
- **TanStack Query**: Handles server state, caching, and data synchronization

### Backend Architecture
The backend is built with Express.js and follows a RESTful API design pattern. It uses a service layer pattern with separate storage abstraction for database operations.

Key backend decisions:
- **Express.js**: Fast, unopinionated web framework for Node.js
- **Service Layer Pattern**: Separates business logic from HTTP handling
- **RESTful API Design**: Provides consistent, predictable endpoints
- **Storage Abstraction**: Allows for easy database switching and testing

### Data Storage
The application uses PostgreSQL as the primary database with Drizzle ORM for type-safe database operations. The schema is designed to support complex business relationships and multi-category service tracking.

Key data decisions:
- **PostgreSQL**: Robust relational database for complex business data
- **Drizzle ORM**: Type-safe database operations with excellent TypeScript integration
- **Shared Schema**: Common type definitions between frontend and backend
- **JSONB Fields**: Flexible storage for service categories and metadata
- **User Management**: Dedicated users table with secure password hashing and role-based permissions
- **Session Storage**: PostgreSQL sessions table for future authentication implementation

### State Management
Client-side state is managed through TanStack Query for server state and React's built-in state for UI state. Form state is handled with React Hook Form and Zod for validation.

Key state management decisions:
- **TanStack Query**: Manages server state with caching and background updates
- **React Hook Form**: Handles form state with minimal re-renders
- **Zod**: Runtime type validation and schema definition

### Authentication & Authorization (Updated Aug 5, 2025)
The system uses a comprehensive JWT-based authentication system with PostgreSQL storage. Features include:
- **JWT Token Authentication**: Secure token-based authentication with localStorage persistence
- **Mandatory Login**: All routes require authentication - NO BYPASS ALLOWED
- **Admin Management System**: Complete CRUD operations for user management at `/admin` route
- **Role-based Access Control**: Admin, Manager, User, and Super Admin roles with specific permissions
- **Secure Password Storage**: bcrypt password hashing with salt rounds
- **Excel Integration**: Bulk user upload/download functionality with template generation
- **User Operations**: Create, update, password change, and deactivation capabilities
- **Default Demo Accounts**: Pre-configured admin/manager/user accounts with password "TATAdmin@2025!"
- **Database Storage**: PostgreSQL-backed user storage with proper session management
- **Production Authentication**: System enforces login on production deployment

#### Admin Management Features (Aug 5, 2025) - COMPLETED
- **Complete User CRUD**: Full create, read, update, delete operations for admin users
- **Excel Bulk Operations**: Template download and bulk user upload from Excel files
- **Password Management**: Secure password changes with current password verification
- **Role Assignment**: Support for admin, manager, user, and super_admin roles
- **User Status Control**: Activate/deactivate user accounts
- **Navigation Integration**: Admin link added to main navigation for easy access
- **API Endpoints**: RESTful API for all user management operations
- **Status**: ✅ ADMIN MANAGEMENT SYSTEM COMPLETE - ACCESSIBLE AT /admin

## External Dependencies

### Database Services
- **Neon Database**: PostgreSQL hosting service
- **connect-pg-simple**: PostgreSQL session store for Express sessions

### UI Libraries
- **Radix UI**: Headless component primitives for accessibility
- **Lucide React**: Icon library for consistent iconography
- **Embla Carousel**: Carousel component for content display

### Development Tools
- **Vite**: Fast build tool and development server
- **ESBuild**: Fast JavaScript/TypeScript bundler for production
- **TypeScript**: Type checking and development experience
- **Drizzle Kit**: Database migration and schema management

### Third-party Integrations
- **Replit Integration**: Development environment and deployment platform
- **Chart.js**: Data visualization for analytics dashboard
- **date-fns**: Date manipulation and formatting utilities

### Communication Features
The system includes message template generation for customer and driver communications in the car rental module, with clipboard integration for easy sharing.

## Recent Changes

### Deployment Readiness Improvements (Aug 5, 2025) - COMPLETED
Applied comprehensive deployment fixes to resolve production startup issues:

**Error Handling & Logging:**
- Added process error handlers for uncaught exceptions and unhandled rejections
- Enhanced Express error middleware with detailed logging and development stack traces
- Added comprehensive startup logging with timestamps and success indicators
- Implemented graceful shutdown handlers for SIGTERM and SIGINT signals

**Production Secrets Validation:**
- Added startup validation for required environment variables (DATABASE_URL)
- Production environment detection with detailed logging of available variables
- Clear error messages for missing secrets with configuration guidance
- Security-conscious logging that redacts sensitive information

**Health Check Endpoint:**
- Implemented `/health` endpoint for deployment monitoring
- Database connectivity testing within health checks
- Comprehensive health status reporting with uptime, database status, and environment info
- Proper HTTP status codes (200 for healthy, 503 for unhealthy)

**Database Connection Testing:**
- Added database connectivity validation during server startup
- Clear success/failure logging for database operations
- Proper error handling for database connection issues

**Server Startup Improvements:**
- Enhanced startup sequence with detailed progress logging
- Better error reporting during route registration and Vite setup
- Production-ready configuration with proper host binding (0.0.0.0)
- Startup completion confirmation with deployment readiness indicators

**Status:** ✅ DEPLOYMENT FIXES COMPLETE - Server now starts reliably with comprehensive error handling and health monitoring

### Enhanced Deployment Configuration (Aug 5, 2025) - COMPLETED
Further improvements to deployment reliability and monitoring:

**Advanced Error Handling:**
- Enhanced uncaught exception handlers with production-specific logging
- Process warning handlers for better debugging
- Comprehensive error context logging with request details and timestamps
- Production-safe error responses that prevent sensitive information leakage

**Improved Health Monitoring:**
- Added `/ready` endpoint for Kubernetes-style readiness probes
- Enhanced `/health` endpoint with database latency measurements and memory usage
- Object storage status checking in health reports
- Timeout protection for database connectivity tests (5-second timeout)

**Robust Server Startup:**
- Server startup timeout protection (30 seconds for port binding, 60 seconds overall)
- Enhanced port conflict detection with detailed error messages
- Production environment detection with comprehensive logging
- Startup promise-based error handling for better reliability

**Deployment Documentation:**
- Created comprehensive `DEPLOYMENT.md` guide with production checklist
- Documented all required environment variables and optional configurations
- Troubleshooting guide for common deployment issues
- Performance considerations and monitoring recommendations

**Object Storage Integration:**
- Object storage status: Default bucket configured and ready
- Public directory paths: `/replit-objstore-ca437740-a935-4c63-9210-4cb798c029bf/public`
- Private directory: `/replit-objstore-ca437740-a935-4c63-9210-4cb798c029bf/.private`
- Integration ready for file upload features

**Status:** ✅ ENHANCED DEPLOYMENT COMPLETE - Production-ready with comprehensive monitoring and documentation

### KPI Dashboard Implementation (Aug 26, 2025) - COMPLETED
Added comprehensive business intelligence dashboards to both Client Enquiries and Active Clients management:

**Client Enquiries KPIs:**
- Total enquiries received with monthly trend analysis
- Number of converted enquiries
- Follow-up tracking (quoted, in-progress, converted statuses)
- Lead-to-conversion ratio percentage
- Real-time gradient cards with appropriate icons (FileText, CheckCircle, Phone, Target)

**Active Clients KPIs:**
- Total active clients count
- Business-providing clients (clients with billing records)
- Highest billed client with amount and company name
- Lowest billed client with amount and company name
- Average billing per client calculation
- Revenue generation insights with detailed financial metrics

**Technical Implementation:**
- Created `enquiry-kpis.tsx` and `client-kpis.tsx` components with TypeScript typing
- Integrated real-time data fetching from existing API endpoints
- Enhanced UI with gradient backgrounds and loading states
- Added proper error handling and data validation

**Status:** ✅ KPI DASHBOARDS COMPLETE - Business metrics now visible on both management pages

### Admin Management Fixes (Aug 26, 2025) - COMPLETED
Fixed critical issues in the admin management system:

**Delete User Functionality:**
- Changed from "deactivate" to proper "delete" functionality
- Added confirmation dialog with "Are you sure?" message for safety
- Fixed API endpoint from `/deactivate` to `DELETE /api/admin/users/{id}`
- Now properly removes users from the system instead of just marking inactive

**UI Icon Consistency:**
- Fixed Partner Grid export button to use proper Lucide React `Download` icon
- Replaced Material Icons with consistent Lucide React icons
- Improved visual consistency across the application

**Status:** ✅ ADMIN FIXES COMPLETE - User deletion and icon consistency resolved
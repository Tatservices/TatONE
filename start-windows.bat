@echo off
echo Starting TAT Facility Management System for Windows...
echo.

REM Set environment variables
REM DATABASE_URL should be set as an environment variable or loaded from .env file
REM Never hardcode credentials in batch files for security reasons
if "%DATABASE_URL%"=="" (
    echo ERROR: DATABASE_URL environment variable is not set
    echo Please set DATABASE_URL before running this script
    echo Example: set DATABASE_URL=postgresql://username:password@host:port/database
    pause
    exit /b 1
)
set NODE_ENV=production

REM Ensure build directory exists
if not exist "server\public" (
    echo Creating server\public directory and copying build files...
    mkdir server\public
    if exist "dist\public" (
        xcopy dist\public\* server\public\ /E /Y /Q >nul 2>&1
    ) else (
        echo Building the application first...
        npm run build
        xcopy dist\public\* server\public\ /E /Y /Q >nul 2>&1
    )
)

echo Starting server on localhost:5000...
echo Open your browser to: http://localhost:5000
echo.
echo Press Ctrl+C to stop the server
echo.

node start-windows.js

pause
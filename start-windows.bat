@echo off
echo Starting TAT Facility Management System for Windows...
echo.

REM Set environment variables
set DATABASE_URL=postgresql://neondb_owner:npg_5mULMVYxD4jZ@ep-mute-math-a1jrqphn-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require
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
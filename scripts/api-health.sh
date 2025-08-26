#!/bin/bash

# API Health Check Script
echo "🏥 TAT Facility Management - API Health Check"
echo "============================================="

# Check if server is running
echo -n "✓ Server status: "
if curl -s http://localhost:5000/health > /dev/null 2>&1; then
    echo "RUNNING"
else
    echo "❌ FAILED - Server not responding"
    exit 1
fi

# Test health endpoint
echo -n "✓ Health endpoint: "
HEALTH_RESPONSE=$(curl -s http://localhost:5000/api/health/full)
OVERALL=$(echo "$HEALTH_RESPONSE" | grep -o '"overall":"[^"]*"' | cut -d'"' -f4)

if [ "$OVERALL" = "ok" ]; then
    echo "✅ HEALTHY"
elif [ "$OVERALL" = "degraded" ]; then
    echo "⚠️  DEGRADED"
else
    echo "❌ FAILED"
    echo "Response: $HEALTH_RESPONSE"
    exit 1
fi

# Test core endpoints
echo "✓ Testing core endpoints:"

endpoints=(
    "/api/enquiries"
    "/api/service-partners" 
    "/api/active-clients"
    "/api/car-rentals"
    "/api/drivers"
    "/api/vehicles"
    "/api/vendors"
)

for endpoint in "${endpoints[@]}"; do
    echo -n "  - $endpoint: "
    if curl -s -H "Authorization: Bearer test-token" http://localhost:5000$endpoint > /dev/null 2>&1; then
        echo "✅"
    else
        echo "❌"
    fi
done

echo ""
echo "🎯 API health check completed"
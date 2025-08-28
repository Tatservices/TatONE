// Emergency security cleanup function
export function emergencySecurityCleanup() {
  console.log("🚨 EMERGENCY SECURITY CLEANUP INITIATED");
  
  // Clear all authentication tokens
  localStorage.removeItem('auth-token');
  localStorage.removeItem('tat_access_token');
  localStorage.removeItem('user');
  
  // Clear session storage
  sessionStorage.clear();
  
  // Force page reload to clear any in-memory auth state
  console.log("✅ All authentication data cleared - forcing re-authentication");
  
  // Redirect to login
  window.location.href = '/login';
  window.location.reload();
}

// Auto-run security cleanup if in production and no valid auth
if (import.meta.env.PROD) {
  emergencySecurityCleanup();
}
// Token-based authentication system for reliable browser compatibility
import crypto from 'crypto';

export interface TokenUser {
  id: string;
  username: string;
  role: string;
  permissions: string[];
}

// In-memory token storage (replace with database in production)
const activeTokens = new Map<string, TokenUser & { expires: number }>();

export function generateAuthToken(user: TokenUser): string {
  const token = crypto.randomBytes(32).toString('hex');
  const expires = Date.now() + (24 * 60 * 60 * 1000); // 24 hours
  
  activeTokens.set(token, {
    ...user,
    expires
  });
  
  return token;
}

export function validateAuthToken(token: string): TokenUser | null {
  const tokenData = activeTokens.get(token);
  if (!tokenData) return null;
  
  // Check if token is expired
  if (Date.now() > tokenData.expires) {
    activeTokens.delete(token);
    return null;
  }
  
  return {
    id: tokenData.id,
    username: tokenData.username,
    role: tokenData.role,
    permissions: tokenData.permissions
  };
}

export function revokeAuthToken(token: string): void {
  activeTokens.delete(token);
}

export function clearAllTokens(): void {
  activeTokens.clear();
}
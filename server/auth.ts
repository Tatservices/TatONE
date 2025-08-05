// Simple authentication system that works
export interface AuthUser {
  id: string;
  username: string;
  role: string;
  permissions: string[];
}

// In-memory storage for active sessions
const activeSessions = new Map<string, AuthUser & { loginTime: number }>();

export function createSession(user: AuthUser): string {
  const sessionId = Math.random().toString(36).substring(2) + Date.now().toString(36);
  activeSessions.set(sessionId, {
    ...user,
    loginTime: Date.now()
  });
  return sessionId;
}

export function getSession(sessionId: string): AuthUser | null {
  const session = activeSessions.get(sessionId);
  if (!session) return null;
  
  // Check if session is expired (24 hours)
  if (Date.now() - session.loginTime > 24 * 60 * 60 * 1000) {
    activeSessions.delete(sessionId);
    return null;
  }
  
  return {
    id: session.id,
    username: session.username,
    role: session.role,
    permissions: session.permissions
  };
}

export function deleteSession(sessionId: string): void {
  activeSessions.delete(sessionId);
}

export function clearAllSessions(): void {
  activeSessions.clear();
}
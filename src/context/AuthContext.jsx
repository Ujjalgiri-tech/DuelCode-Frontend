import { createContext, useContext, useEffect, useState, useCallback, useMemo } from "react";
import { authService } from "../services/authService";
import { clearAuth, clearUserCaches, getToken } from "../services/api";
import { markExplicitLogout } from "../services/returnRoute";
import { startIdleSession, stopIdleSession, IDLE_MINUTES } from "../services/sessionTimer";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  const loadUser = useCallback(async () => {
    try {
      const u = await authService.me();
      setUser(u || null);
      setAuthError(null);
      return u;
    } catch (e) {
      setUser(null);
      // Stale / revoked / expired token: drop it.
      if (e.status === 401 || e.status === 403) clearAuth();
      setAuthError(e.message || "Failed to load user");
      return null;
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function bootstrap() {
      if (getToken()) {
        await loadUser();
      } else {
        setLoading(false);
        return;
      }
      if (!cancelled) setLoading(false);
    }
    bootstrap();
    return () => { cancelled = true; };
  }, [loadUser]);

  const login = useCallback((data) => {
    const u = data?.user || data || null;
    setUser(u);
    setAuthError(null);
    return u; // callers use it for role-based redirects
  }, []);

  // Global 401 signal from API layer
  useEffect(() => {
    const onUnauthorized = () => { setUser(null); setAuthError("Session expired"); };
    window.addEventListener("duelcode:unauthorized", onUnauthorized);
    return () => window.removeEventListener("duelcode:unauthorized", onUnauthorized);
  }, []);

  // Sliding idle-session expiry: while signed in, 15 minutes without any
  // user activity (clicks/keys/scrolls/movement) drops the session locally
  // and forces a fresh login. Any activity restarts the countdown.
  useEffect(() => {
    if (!user) return undefined;
    startIdleSession(() => {
      // Best-effort server-side revocation while the token is still in
      // storage; the local session is dropped regardless of its outcome.
      authService.logout().catch(() => {});
      clearAuth();
      setUser(null);
      setAuthError(`Session expired after ${IDLE_MINUTES} minutes of inactivity.`);
    });
    return () => stopIdleSession();
  }, [user]);

  const logout = useCallback(async () => {
    markExplicitLogout();
    try {
      // Revoke the server-side token while it is still available, then clear
      // all local authentication/session data even if revocation fails.
      await authService.logout();
    } catch {
      /* best-effort revocation */
    } finally {
      clearUserCaches();
      setUser(null);
      setAuthError(null);
    }
  }, []);

  const value = useMemo(() => ({
    user,
    loading,
    authError,
    isAuthenticated: !!user,
    login,
    logout,
    refreshUser: loadUser,
    isAdmin: !!(user && Array.isArray(user.roles) && user.roles.includes("ROLE_ADMIN")),
    role: user?.role || null,
  }), [user, loading, authError, login, logout, loadUser]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}

/** For reusable pages that can render outside the provider (for example unit tests). */
export function useOptionalAuth() {
  return useContext(AuthContext);
}

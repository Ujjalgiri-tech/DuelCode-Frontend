import { Navigate, useLocation } from "react-router-dom";
import { useEffect, useRef } from "react";
import { ShieldAlert } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useAuthModal } from "../../context/useAuthModal";
import { Loading } from "../common/Spinner";
import { BrandLink } from "../common/BrandLink";
import { ThemeToggle } from "../common/ThemeToggle";
import { AdminLayout } from "../admin/AdminLayout";
import { consumeExplicitLogout, saveReturnRoute } from "../../services/returnRoute";

/** Friendly access-denied screen for signed-in users without permission. */
export function AccessDenied({ title = "Access denied", message = "You don't have permission to access this page." }) {
  return (
    <div className="dc-access-denied" role="alert">
      <div className="dc-access-denied__top">
        <BrandLink />
        <ThemeToggle />
      </div>
      <div className="dc-access-denied__card">
        <span className="dc-access-denied__icon" aria-hidden="true">
          <ShieldAlert size={28} />
        </span>
        <h1>{title}</h1>
        <p>{message}</p>
        <a href="/dashboard" className="btn primary">Back to dashboard</a>
      </div>
    </div>
  );
}

/**
 * Protects every signed-in page.
 * - Unauthenticated visitors never render protected content.
 * - The requested destination is preserved and restored after login.
 * - The shared auth modal opens with a clear notice.
 */
export function ProtectedRoute({ children }) {
  const { loading, isAuthenticated } = useAuth();
  const { openLogin } = useAuthModal();
  const location = useLocation();
  const promptedRef = useRef(false);

  useEffect(() => {
    if (loading) return;
    if (!isAuthenticated) {
      if (consumeExplicitLogout()) return;
      saveReturnRoute(location.pathname + location.search);
      if (!promptedRef.current) {
        promptedRef.current = true;
        openLogin({ notice: "Please log in to access your dashboard." });
      }
    } else {
      promptedRef.current = false;
    }
  }, [loading, isAuthenticated, location.pathname, location.search, openLogin]);

  if (loading) return <Loading message="Checking your session..." className="min-h-screen" />;
  if (!isAuthenticated) return null;
  return <>{children}</>;
}

/**
 * Ensures /home/:username/... is only rendered for the authenticated account.
 * The username in the URL is never treated as proof of identity.
 */
export function UserHomeGuard({ children }) {
  const { user } = useAuth();
  const location = useLocation();
  const match = location.pathname.match(/^\/home\/([^/]+)/);
  const requested = match ? decodeURIComponent(match[1]).toLowerCase() : "";
  const actual = String(user?.username || "").toLowerCase();
  if (requested && actual && requested !== actual) {
    return (
      <AccessDenied
        title="This dashboard is private"
        message="You can only open your own dashboard. Please use your own account pages."
      />
    );
  }
  return <>{children}</>;
}

/** Admin-only guard used by every /admin route. */
export function AdminRoute({ children, activeKey }) {
  const { isAdmin, loading, user, isAuthenticated } = useAuth();
  const { openLogin } = useAuthModal();
  const location = useLocation();
  const promptedRef = useRef(false);

  useEffect(() => {
    if (loading) return;
    if (!user && !isAuthenticated) {
      if (consumeExplicitLogout()) return;
      saveReturnRoute(location.pathname + location.search);
      if (!promptedRef.current) {
        promptedRef.current = true;
        openLogin({ notice: "Please log in to access the admin panel." });
      }
    }
  }, [loading, user, isAuthenticated, location.pathname, location.search, openLogin]);

  if (loading) return <Loading message="Checking your session..." className="min-h-screen" />;
  if (!user) return null;
  if (!isAdmin) {
    return <AccessDenied title="Admin access only" message="You don't have permission to access this page." />;
  }
  return <AdminLayout activeKey={activeKey}>{children}</AdminLayout>;
}

export function RoleRoute({ children, role = "ROLE_ADMIN" }) {
  const { user, loading } = useAuth();
  if (loading) return <Loading className="min-h-screen" />;
  if (!user || !user.roles || !user.roles.includes(role)) {
    return <AccessDenied />;
  }
  return <>{children}</>;
}

/** Keeps signed-in users away from guest-only auth views. */
export function GuestRoute({ children }) {
  const { loading, isAuthenticated, isAdmin } = useAuth();
  if (loading) return <Loading message="Checking your session..." className="min-h-screen" />;
  if (isAuthenticated) return <Navigate to={isAdmin ? "/admin" : "/dashboard"} replace />;
  return <>{children}</>;
}

/** Redirects authenticated accounts to their role-appropriate home. */
export function AuthRedirect({ children }) {
  const { loading, isAuthenticated, isAdmin } = useAuth();
  if (loading) return <Loading message="Checking your session..." className="min-h-screen" />;
  if (isAuthenticated) return <Navigate to={isAdmin ? "/admin" : "/dashboard"} replace />;
  return <>{children}</>;
}

/** Legacy alias kept for older imports. */
export function AuthOnlyRoute({ children }) {
  return <GuestRoute>{children}</GuestRoute>;
}

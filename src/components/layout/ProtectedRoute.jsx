import { Navigate } from "react-router-dom";
import { useEffect, useRef } from "react";
import { useAuth } from "../../context/AuthContext";
import { useAuthModal } from "../../context/useAuthModal";
import { Loading } from "../common/Spinner";

/**
 * Protected routes keep their guard. Unauthenticated visitors no longer
 * navigate to a separate /login page; the shared auth modal opens in
 * place instead. Nothing renders behind it until the user signs in.
 */
export function ProtectedRoute({ children }) {
  const { loading, isAuthenticated } = useAuth();
  const { openLogin } = useAuthModal();
  const promptedRef = useRef(false);

  useEffect(() => {
    if (loading) return;
    if (!isAuthenticated && !promptedRef.current) {
      promptedRef.current = true;
      openLogin();
    }
    if (isAuthenticated) promptedRef.current = false;
  }, [loading, isAuthenticated, openLogin]);

  if (loading) return <Loading message="Checking your session..." className="min-h-screen" />;
  if (!isAuthenticated) return null;
  return <>{children}</>;
}

export function RoleRoute({ children, role = "ROLE_ADMIN" }) {
  const { user, loading } = useAuth();
  if (loading) return <Loading className="min-h-screen" />;
  if (!user || !user.roles || !user.roles.includes(role)) return null;
  return <>{children}</>;
}

export function AuthOnlyRoute({ children }) {
  const { loading, isAuthenticated } = useAuth();
  if (loading) return null;
  if (isAuthenticated) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

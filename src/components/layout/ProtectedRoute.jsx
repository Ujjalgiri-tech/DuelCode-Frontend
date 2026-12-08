import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { Loading } from "../common/Spinner";

export function ProtectedRoute({ children }) {
  const { loading, isAuthenticated } = useAuth();
  const location = useLocation();
  if (loading) return <Loading message="Checking your session..." className="min-h-screen" />;
  if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: location }} />;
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

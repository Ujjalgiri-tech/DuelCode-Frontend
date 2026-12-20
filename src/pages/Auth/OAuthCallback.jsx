import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { setToken, clearAuth } from "../../services/api";
import { authService } from "../../services/authService";
import { useAuth } from "../../context/AuthContext";
import { useAuthModal } from "../../context/useAuthModal";
import { Loading } from "../../components/common/Spinner";
import { Alert } from "../../components/common/EmptyState";
import { Button } from "../../components/common/Button";

const ERROR_MESSAGES = {
  oauth2_authentication_failed: "Google sign-in failed. Please try again.",
  account_disabled: "This account is disabled. Contact an administrator.",
  unexpected_authentication_type: "Unexpected authentication response. Please try again.",
  access_denied: "Access was denied. Please try again.",
};

/**
 * OAuth2 (Google) callback. Backend redirects here with ?token=<app JWT>
 * or ?error=<reason>. Stores only the app JWT; no OAuth2 secrets or Google
 * tokens ever touch the frontend.
 *
 * After successful login, admins are redirected to /admin, regular users to /dashboard.
 */
export default function OAuthCallbackPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { login } = useAuth();
  const { closeAuthModal, openLogin } = useAuthModal();
  const [asyncError, setAsyncError] = useState(null);
  const started = useRef(false);

  const errParam = params.get("error");
  const token = params.get("token");

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    if (errParam || !token) return; // error shown below; nothing to exchange

    setToken(token);
    authService
      .me()
      .then((u) => {
        login(u);
        closeAuthModal();
        // Role-based redirect: admin → admin dashboard, user → user dashboard
        const isAdmin = u && Array.isArray(u.roles) && u.roles.includes("ROLE_ADMIN");
        navigate(isAdmin ? "/admin" : "/dashboard", { replace: true });
      })
      .catch(() => { clearAuth(); setAsyncError("Failed to load your account. Please try again."); });
  }, [params, navigate, login, errParam, token, closeAuthModal]);

  const error = errParam
    ? (ERROR_MESSAGES[errParam] || `OAuth login failed: ${errParam}`)
    : !token
      ? "Missing token in callback. Please try signing in again."
      : asyncError;

  if (error) {
    return (
      <div className="min-h-screen bg-bg flex items-center justify-center px-4">
        <div className="w-full max-w-md space-y-4">
          <Alert type="error">{error}</Alert>
          <Button variant="outline" className="w-full" onClick={() => { navigate("/", { replace: true }); openLogin(); }}>Back to sign in</Button>
        </div>
      </div>
    );
  }
  return <Loading message="Signing you in..." />;
}

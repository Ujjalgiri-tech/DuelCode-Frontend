import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { setToken, clearAuth } from "../../services/api";
import { authService } from "../../services/authService";
import { useAuth } from "../../context/AuthContext";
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
 */
export default function OAuthCallbackPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { login } = useAuth();
  const [error, setError] = useState(null);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const token = params.get("token");
    const err = params.get("error");

    if (err) { setError(ERROR_MESSAGES[err] || `OAuth login failed: ${err}`); return; }
    if (!token) { setError("Missing token in callback. Please try signing in again."); return; }

    setToken(token);
    authService
      .me()
      .then((u) => { login(u); navigate("/dashboard", { replace: true }); })
      .catch(() => { clearAuth(); setError("Failed to load your account. Please try again."); });
  }, [params, navigate, login]);

  if (error) {
    return (
      <div className="min-h-screen bg-bg flex items-center justify-center px-4">
        <div className="w-full max-w-md space-y-4">
          <Alert type="error">{error}</Alert>
          <Button variant="outline" className="w-full" onClick={() => navigate("/login", { replace: true })}>Back to sign in</Button>
        </div>
      </div>
    );
  }
  return <Loading message="Signing you in..." />;
}

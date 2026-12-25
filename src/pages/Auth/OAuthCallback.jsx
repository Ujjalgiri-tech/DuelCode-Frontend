import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { clearAuth } from "../../services/api";
import { authService } from "../../services/authService";
import { getGuestReturnRoute } from "../../services/guestDraft";
import { consumeReturnRoute } from "../../services/returnRoute";
import { useAuth } from "../../context/AuthContext";
import { useAuthModal } from "../../context/useAuthModal";
import { Loading } from "../../components/common/Spinner";
import { Alert } from "../../components/common/EmptyState";
import { Button } from "../../components/common/Button";

const ERROR_MESSAGES = {
  oauth2_authentication_failed: "Google sign-in failed. Please try again.",
  oauth2_auth_failed: "Google sign-in failed. Please try again.",
  oauth2_user_null: "Google sign-in failed. Please try again.",
  account_disabled: "This account is disabled. Contact an administrator.",
  email_not_verified: "Your Google email is not verified. Verify it with Google and try again.",
  unexpected_authentication_type: "Unexpected authentication response. Please try again.",
  access_denied: "Access was denied. Please try again.",
};

/**
 * OAuth2 (Google) callback. The backend now redirects here with a short-lived,
 * single-use ?code=... handoff code (never the long-lived JWT). This page
 * exchanges the code once via POST /api/auth/oauth2/exchange, stores the
 * returned DuelCode JWT, loads the user and redirects by role.
 */
export default function OAuthCallbackPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { login } = useAuth();
  const { closeAuthModal, openLogin } = useAuthModal();
  const [asyncError, setAsyncError] = useState(null);
  const [exchanging, setExchanging] = useState(false);
  const started = useRef(false);

  const errParam = params.get("error");
  const code = params.get("code");
  const legacyToken = params.get("token");

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    if (errParam) return; // error shown below; nothing to exchange
    if (!code) return; // missing code shown below

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setExchanging(true);
    authService
      .exchangeOAuth2Code(code)
      .then((data) => {
        const u = data?.user || null;
        login(data);
        closeAuthModal();
        const roles = Array.isArray(u?.roles) ? u.roles : [];
        const isAdmin = roles.includes("ROLE_ADMIN");
        const returnRoute = consumeReturnRoute(u, roles);
        navigate(getGuestReturnRoute() || returnRoute || (isAdmin ? "/admin" : "/dashboard"), { replace: true });
      })
      .catch((err) => {
        clearAuth();
        setAsyncError(err?.message || "Failed to complete Google sign-in. Please try again.");
      })
      .finally(() => setExchanging(false));
  }, [code, errParam, navigate, login, closeAuthModal]);

  const error = errParam
    ? (ERROR_MESSAGES[errParam] || `OAuth login failed: ${errParam}`)
    : legacyToken
      ? "This sign-in link is no longer supported. Please sign in with Google again."
      : !code
        ? "Missing sign-in code in callback. Please try signing in again."
        : asyncError;

  if (error) {
    return (
      <div className="auth-page">
        <div className="auth-page__card auth-page__card--narrow">
          <h1 className="auth-page__title">Google sign-in</h1>
          <p className="auth-page__subtitle">We could not complete the Google sign-in.</p>
          <Alert type="error">{error}</Alert>
          <Button
            variant="primary"
            className="w-full"
            onClick={() => { navigate("/", { replace: true }); openLogin(); }}
          >
            Back to sign in
          </Button>
        </div>
      </div>
    );
  }
  return <Loading message={exchanging ? "Completing Google sign-in..." : "Signing you in..."} className="min-h-screen" />;
}

import { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useAuthModal } from "../../context/useAuthModal";
import { OtpVerificationForm } from "../../components/auth/OtpVerificationForm";
import { Loading } from "../../components/common/Spinner";
import { Alert } from "../../components/common/EmptyState";
import { Button } from "../../components/common/Button";

/**
 * Standalone OTP verification page.
 *
 * Receives ?mode=registration|login and ?email= via query params.
 * On successful verification, redirects to /dashboard and closes the auth modal.
 */
export default function OtpVerificationPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { closeAuthModal } = useAuthModal();

  const mode = params.get("mode") || "registration";
  const email = params.get("email") || "";
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(false);
  }, []);

  if (loading) return <Loading message="Loading..." className="min-h-screen" />;
  if (isAuthenticated) {
    closeAuthModal();
    navigate("/dashboard", { replace: true });
  }

  const isLogin = mode === "login";

  return (
    <div className="min-h-screen bg-bg flex items-center justify-center px-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-text-h">{isLogin ? "Verify your identity" : "Verify your email"}</h1>
          <p className="text-sub">
            {isLogin
              ? "Enter the 6-digit code sent to your email to sign in."
              : "Enter the 6-digit code sent to your email to complete registration."}
          </p>
        </div>

        {error && (
          <Alert type="error">{error}</Alert>
        )}

        <OtpVerificationForm
          mode={mode}
          email={email}
          onSuccess={(data) => {
            closeAuthModal();
            navigate("/dashboard", { replace: true });
          }}
          onSwitchToLogin={() => {
            navigate("/", { replace: true });
          }}
        />

        <p className="text-center text-sm text-sub">
          {isLogin
            ? "Prefer password login?"
            : "Already have an account?"}
          {" "}
          <Button variant="outline" className="w-full" onClick={() => navigate("/", { replace: true })}>
            Sign in
          </Button>
        </p>
      </div>
    </div>
  );
}

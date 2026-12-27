import { useEffect, useRef, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useAuthModal } from "../../context/useAuthModal";
import { Loading } from "../../components/common/Spinner";
import { Alert } from "../../components/common/EmptyState";
import { useSuccessModal } from "../../components/auth/SuccessModal";
import { Button } from "../../components/common/Button";

/**
 * OTP verification page.
 *
 * Receives ?mode=registration|login and ?email= via query params.
 *
 * - Registration mode: user just registered, enters OTP to activate account.
 *   On success: show "Verification successful" modal, then navigate to /dashboard.
 * - Login mode: user signs in with OTP. On success: persist token + user,
 *   close auth modal, navigate to /dashboard.
 *
 * Props from URL:
 *   mode=registration  → user registered unverified, needs OTP activation
 *   mode=login         → sign in with OTP sent to email
 *   email=             → email address (pre-filled for login mode)
 */
export default function OtpVerificationPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { closeAuthModal } = useAuthModal();
  const [successModal] = useSuccessModal();

  const mode = params.get("mode") || "registration";
  const email = params.get("email") || "";
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(false);
  }, []);

  if (isAuthenticated) {
    closeAuthModal();
    navigate("/dashboard", { replace: true });
  }

  const isLoginMode = mode === "login";

  const onSuccess = (data) => {
    // OtpVerificationForm already persisted the token and user. Close the
    // modal, show success, and navigate as a fallback for the modal onClose.
    closeAuthModal();
    successModal.open(
      "Verified Successfully",
      "Your account is now activated. Welcome to DuelCode!"
    );
    navigate("/dashboard", { replace: true });
  };

  if (loading) return <Loading message="Loading..." className="min-h-screen" />;

  if (error) return <Alert type="error">{error}</Alert>;

  return (
    <div className="min-h-screen bg-bg flex items-center justify-center px-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-text-h">
            {isLoginMode ? "Verify your identity" : "Verify your email"}
          </h1>
          <p className="text-sub">
            {isLoginMode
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
          onSuccess={onSuccess}
          onSwitchToLogin={() => {
            navigate("/", { replace: true });
          }}
        />

        {/* Success modal is handled via useSuccessModal hook inside OtpVerificationForm */}
        {/* The modal is opened from within OtpVerificationForm's showSuccessModal() */}
      </div>
    </div>
  );
}
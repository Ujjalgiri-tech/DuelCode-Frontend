import { useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useAuthModal } from "../../context/useAuthModal";
import { OtpVerificationForm } from "../../components/auth/OtpVerificationForm";
import { Logo } from "../../components/common/Logo";
import { Icon } from "../../components/common/Icon";

/**
 * Standalone OTP verification page for registration and OTP login.
 * Receives ?mode=registration|login and ?email= via query params.
 */
export default function OtpVerificationPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();
  const { closeAuthModal, openLogin } = useAuthModal();

  const mode = params.get("mode") || "registration";
  const email = params.get("email") || "";
  const isLoginMode = mode === "login";

  useEffect(() => {
    if (!isAuthenticated) return;
    closeAuthModal();
    const roles = Array.isArray(user?.roles) ? user.roles : [];
    navigate(roles.includes("ROLE_ADMIN") ? "/admin" : "/dashboard", { replace: true });
  }, [isAuthenticated, user, closeAuthModal, navigate]);

  const onSuccess = (data) => {
    closeAuthModal();
    const roles = Array.isArray(data?.user?.roles) ? data.user.roles : [];
    navigate(roles.includes("ROLE_ADMIN") ? "/admin" : "/dashboard", { replace: true });
  };

  return (
    <div className="auth-page">
      <div className="auth-page__card">
        <div className="auth-page__brand">
          <Logo />
        </div>
        <span className="auth-modal__eyebrow">{isLoginMode ? "Passwordless sign in" : "Account activation"}</span>
        <h1 className="auth-page__title">
          {isLoginMode ? "Verify your identity" : "Verify your email"}
        </h1>
        <p className="auth-page__subtitle">
          {isLoginMode
            ? "Enter the 6-digit code sent to your email to sign in."
            : "Enter the 6-digit code sent to your email to complete registration."}
        </p>

        <OtpVerificationForm mode={mode} email={email} onSuccess={onSuccess} />

        <p className="auth-page__footer">
          {isLoginMode ? "Prefer password login?" : "Already have an account?"}{" "}
          <button
            type="button"
            className="auth-modal__link"
            onClick={() => { closeAuthModal(); navigate("/", { replace: true }); openLogin(); }}
          >
            Sign in
          </button>
        </p>
        <button
          type="button"
          className="auth-page__back"
          onClick={() => navigate("/", { replace: true })}
        >
          <Icon name="arrow" size={14} /> Back to home
        </button>
      </div>
    </div>
  );
}

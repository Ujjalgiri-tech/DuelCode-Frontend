import { useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useAuthModal } from "../../context/useAuthModal";
import { OtpVerificationForm } from "../../components/auth/OtpVerificationForm";
import { BrandLink } from "../../components/common/BrandLink";
import { Icon } from "../../components/common/Icon";
import { getGuestReturnRoute } from "../../services/guestDraft";
import { consumeReturnRoute } from "../../services/returnRoute";
import { ThemeToggle } from "../../components/common/ThemeToggle";

/**
 * Standalone OTP verification page for registration and OTP login.
 * Receives ?mode=registration|login and ?email= via query params.
 */
export default function OtpVerificationPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();
  const { closeAuthModal, openLogin, openRegister } = useAuthModal();

  const mode = params.get("mode") || "registration";
  const email = params.get("email") || "";
  const isLoginMode = mode === "login";

  const destinationFor = (data) => {
    const guestReturn = getGuestReturnRoute();
    if (guestReturn) return guestReturn;
    const roles = Array.isArray(data?.user?.roles) ? data.user.roles : [];
    const returnRoute = consumeReturnRoute(data?.user, roles);
    return returnRoute || (roles.includes("ROLE_ADMIN") ? "/admin" : "/dashboard");
  };

  useEffect(() => {
    if (!isAuthenticated) return;
    closeAuthModal();
    navigate(destinationFor({ user }), { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, user, closeAuthModal, navigate]);

  const onSuccess = (data) => {
    closeAuthModal();
    navigate(destinationFor(data), { replace: true });
  };

  return (
    <div className="auth-page">
      <div className="auth-page__theme">
        <ThemeToggle />
      </div>
      <div className="auth-page__card">
        <BrandLink className="auth-page__brand" />
        <span className="auth-modal__eyebrow">{isLoginMode ? "Passwordless sign in" : "Account activation"}</span>
        <h1 className="auth-page__title">
          {isLoginMode ? "Verify your identity" : "Verify your email"}
        </h1>
        <p className="auth-page__subtitle">
          {isLoginMode
            ? "Enter the 6-digit code sent to your email to sign in."
            : "Enter the 6-digit code sent to your email to complete registration."}
        </p>

        <OtpVerificationForm
          mode={mode}
          email={email}
          onSuccess={onSuccess}
          onChangeEmail={() => {
            closeAuthModal();
            navigate("/", { replace: true });
            if (isLoginMode) openLogin();
            else if (typeof openRegister === "function") openRegister();
          }}
        />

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

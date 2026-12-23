import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useAuthModal } from "../../context/useAuthModal";
import { authService } from "../../services/authService";
import { API_BASE } from "../../services/api";
import { Spinner } from "../../components/common/Spinner";
import { Field } from "../../components/auth/Field";
import { GoogleIcon } from "../../components/auth/GoogleIcon";
import { Logo } from "../../components/common/Logo";
import { Alert } from "../../components/common/EmptyState";

/**
 * Email OTP login — step 1: enter email to receive an OTP.
 * After submitting, navigates to /auth/otp-verify?mode=login&email=...
 */
export default function EmailOtpLogin() {
  const { openLogin, closeAuthModal } = useAuthModal();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setEmail(e.target.value.trim().toLowerCase());
    setErrors({});
    setServerError("");
  };

  const validate = () => {
    const e = {};
    if (!email) e.email = "Email address is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = "Enter a valid email";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    if (!validate()) return;
    setLoading(true);
    setServerError("");
    try {
      await authService.requestLoginOtp({ email });
      navigate(`/auth/otp-verify?mode=login&email=${encodeURIComponent(email)}`, {
        replace: true,
      });
    } catch (err) {
      setServerError(err.message || "Failed to send OTP. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const googleHref = `${API_BASE}/oauth2/authorization/google`;

  return (
    <div className="auth-page">
      <div className="auth-page__card">
        <div className="auth-page__brand">
          <Logo />
        </div>
        <span className="auth-modal__eyebrow">Passwordless sign in</span>
        <h1 className="auth-page__title">Sign in with OTP</h1>
        <p className="auth-page__subtitle">
          Enter your email address and we&apos;ll send a 6-digit code to sign in.
        </p>

        {serverError && <Alert type="error">{serverError}</Alert>}

        <form className="auth-modal__form" onSubmit={handleSubmit} noValidate>
          <Field
            id="auth-otp-login-email"
            name="email"
            label="Email address"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={handleChange}
            error={errors.email}
            required
            autoFocus
          />

          <button
            type="submit"
            className="auth-modal__submit"
            disabled={loading}
            aria-busy={loading}
          >
            {loading ? <Spinner size="sm" /> : <ArrowRight size={17} aria-hidden="true" />}
            Send Code
          </button>
        </form>

        <div className="auth-modal__divider" aria-hidden="true"><span>or continue with</span></div>

        <button type="button" className="auth-modal__oauth" onClick={() => { window.location.href = googleHref; }}>
          <GoogleIcon /> Continue with Google
        </button>

        <p className="auth-page__footer">
          Prefer password login?{" "}
          <button
            type="button"
            className="auth-modal__link"
            onClick={() => { closeAuthModal(); navigate("/", { replace: true }); openLogin(); }}
          >
            Sign in
          </button>
        </p>
      </div>
    </div>
  );
}

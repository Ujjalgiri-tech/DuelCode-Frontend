import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthModal } from "../../context/useAuthModal";
import { authService } from "../../services/authService";
import { Spinner } from "../../components/common/Spinner";
import { Field } from "../../components/auth/Field";
import { Button } from "../../components/common/Button";
import { Alert } from "../../components/common/EmptyState";

/**
 * Email OTP login — step 1: enter email to receive an OTP.
 * After submitting, navigates to /auth/otp-verify?mode=login&email=...
 */
export default function EmailOtpLogin() {
  const { openLogin } = useAuthModal();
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

  return (
    <div className="min-h-screen bg-bg flex items-center justify-center px-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-text-h">Sign in with OTP</h1>
          <p className="text-sub">
            Enter your email address and we’ll send a 6-digit code to sign in.
          </p>
        </div>

        {serverError && <Alert type="error">{serverError}</Alert>}

        <form className="space-y-4" onSubmit={handleSubmit} noValidate>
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
            className="auth-modal__submit w-full"
            disabled={loading}
            aria-busy={loading}
          >
            {loading ? <Spinner size="sm" /> : "Send Code"}
          </button>
        </form>

        <p className="text-center text-sm text-sub">
          Prefer password login?{" "}
          <button
            type="button"
            className="auth-modal__link auth-modal__switch"
            onClick={() => { openLogin(); }}
          >
            Sign in
          </button>
        </p>
      </div>
    </div>
  );
}

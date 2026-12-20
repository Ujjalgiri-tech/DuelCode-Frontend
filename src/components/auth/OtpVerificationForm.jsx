import { useState, useEffect, useCallback } from "react";
import { ArrowRight, RotateCcw } from "lucide-react";
import { authService } from "../../services/authService";
import { API_BASE } from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { useAuthModal } from "../../context/useAuthModal";
import { Spinner } from "../common/Spinner";
import { Field } from "./Field";
import { Button } from "../common/Button";

/**
 * Six-digit OTP verification form.
 *
 * Props:
 *   mode            - "registration" | "login" (which backend endpoint to call)
 *   email           - pre-filled email (for login mode)
 *   onSuccess       - called with (data) when OTP is verified and auth succeeds
 *   onSwitchToLogin - called when user wants to switch to password login
 *
 * The component manages its own countdown and resend state.
 */
export function OtpVerificationForm({
  mode = "registration",
  email: initialEmail = "",
  onSuccess,
  onSwitchToLogin,
}) {
  const { login } = useAuth();
  const { closeAuthModal, openLogin, openForcePasswordChange } = useAuthModal();

  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState("");
  const [digits, setDigits] = useState(Array(6).fill(""));
  const [focusIndex, setFocusIndex] = useState(0);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [timerId, setTimerId] = useState(null);

  const isLoginMode = mode === "login";

  const endpoint = isLoginMode
    ? () => authService.verifyLoginOtp({ email, otp })
    : () => authService.verifyEmail({ email, otp });
  const requestEndpoint = () =>
    isLoginMode
      ? authService.requestLoginOtp({ email })
      : authService.resendOtp({ email, purpose: "REGISTRATION" });

  // Start countdown on mount
  useEffect(() => {
    setCountdown(60);
    const id = setInterval(() => {
      setCountdown((c) => (c > 0 ? c - 1 : 0));
    }, 1000);
    setTimerId(id);
    return () => clearInterval(id);
  }, []);

  // OTP input as 6 separate digit boxes
  const handleDigitChange = (index, value) => {
    const next = [...digits];
    next[index] = value;
    setDigits(next);
    setErrors({});
    setServerError("");

    if (value && index < 5) setFocusIndex(index + 1);
    const combined = next.join("");
    setOtp(combined);
  };

  const handleKeyDown = (e, index) => {
    if (e.key === "Backspace") {
      if (!digits[index] && index > 0) {
        setFocusIndex(index - 1);
        const next = [...digits];
        next[index - 1] = "";
        setDigits(next);
        setOtp(next.join(""));
      } else {
        const next = [...digits];
        next[index] = "";
        setDigits(next);
        setOtp(next.join(""));
      }
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    const next = Array(6).fill("");
    for (let i = 0; i < pasted.length; i++) next[i] = pasted[i];
    setDigits(next);
    setOtp(pasted);
    setFocusIndex(Math.min(pasted.length, 5));
  };

  const canResend = countdown === 0;

  const handleResend = async () => {
    if (loading || !canResend) return;
    setLoading(true);
    setServerError("");
    try {
      await requestEndpoint();
      setCountdown(60);
      const id = setInterval(() => {
        setCountdown((c) => (c > 0 ? c - 1 : 0));
      }, 1000);
      setTimerId(id);
    } catch (err) {
      setServerError(err.message || "Failed to resend OTP. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    if (loading) return;
    if (otp.length !== 6) {
      setServerError("Please enter all 6 digits");
      return;
    }
    setLoading(true);
    setServerError("");
    try {
      const data = await endpoint();
      login(data); // persist token + user
      closeAuthModal();
      if (onSuccess) onSuccess(data);
    } catch (err) {
      // mustChangePassword accounts must rotate the password before any JWT
      // is issued — even OTP login. Open the forced-change view instead.
      if (isLoginMode && authService.isPasswordChangeRequired(err)) {
        setServerError("");
        openForcePasswordChange(email);
        return;
      }
      const fieldErrors = err.fieldErrors || {};
      if (Object.keys(fieldErrors).length) setErrors(fieldErrors);
      setServerError(err.message || "Invalid or expired OTP. Please try again.");
      // Clear one digit on failure so user can re-enter
      setDigits((prev) => prev.map((_, i) => (i === 5 ? "" : prev[i])));
      setOtp(otp.slice(0, -1));
      setFocusIndex(Math.max(0, otp.length - 1));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    return () => {
      if (timerId) clearInterval(timerId);
    };
  }, [timerId]);

  return (
    <form className="auth-modal__form" onSubmit={handleVerify} noValidate>
      {serverError && (
        <div className="auth-modal__error" role="alert">{serverError}</div>
      )}

      {!isLoginMode && (
        <Field
          id="auth-otp-email"
          name="email"
          label="Email address"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value.trim().toLowerCase())}
          error={errors.email}
          required
          autoFocus
        />
      )}

      <div className="auth-modal__otp">
        <label className="auth-modal__label">Verification code</label>
        <p className="auth-modal__otp-hint">
          A 6-digit code was sent to <strong>{email || initialEmail}</strong>.
        </p>
        <div className="auth-modal__otp-inputs">
          {digits.map((digit, i) => (
            <input
              key={i}
              type="text"
              maxlength={1}
              value={digit}
              onChange={(e) => handleDigitChange(i, e.target.value)}
              onKeyDown={(e) => handleKeyDown(e, i)}
              onPaste={handlePaste}
              autoFocus={i === focusIndex}
              autoComplete="one-time-code"
              inputMode="numeric"
              pattern="[0-9]*"
              className={`auth-modal__otp-input${i === focusIndex ? " auth-modal__otp-input--focus" : ""}${
                errors.otp ? " auth-modal__otp-input--error" : ""
              }`}
              aria-label={`Digit ${i + 1}`}
            />
          ))}
        </div>
        {errors.otp && (
          <p className="auth-modal__field-error" id="auth-otp-error">{errors.otp}</p>
        )}
      </div>

      <div className="auth-modal__otp-actions">
        <button
          type="button"
          className="auth-modal__link auth-modal__resend"
          disabled={loading || !canResend}
          onClick={handleResend}
        >
          {loading ? (
            <Spinner size="sm" />
          ) : canResend ? (
            <>
              <RotateCcw size={14} /> Resend code
            </>
          ) : (
            <>
              Resend in {countdown}s
            </>
          )}
        </button>
      </div>

      <button
        type="submit"
        className="auth-modal__submit"
        disabled={loading || otp.length !== 6}
        aria-busy={loading}
      >
        {loading ? <Spinner size="sm" /> : <ArrowRight size={17} aria-hidden="true" />}
        {isLoginMode ? "Log In" : "Verify & Create Account"}
      </button>

      {!isLoginMode && onSwitchToLogin && (
        <p className="auth-modal__footer">
          Rather sign in with password?{" "}
          <button type="button" className="auth-modal__link auth-modal__switch" onClick={onSwitchToLogin}>
            Sign in
          </button>
        </p>
      )}
    </form>
  );
}

export default OtpVerificationForm;

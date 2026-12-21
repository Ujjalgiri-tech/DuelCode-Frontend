import { useState, useEffect, useCallback } from "react";
import { ArrowRight } from "lucide-react";
import { authService } from "../../services/authService";
import { useAuth } from "../../context/AuthContext";
import { useAuthModal } from "../../context/useAuthModal";
import { useNavigate } from "react-router-dom";
import { useSuccessModal } from "./SuccessModal";
import { Spinner } from "../common/Spinner";
import { Field } from "./Field";
import { Button } from "../common/Button";
import { Alert } from "../../components/common/EmptyState";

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
 * Renders 6 focused input boxes for the OTP code, a submit button,
 * and a resend link. The email is not displayed (it's provided via props
 * and comes from the register flow).
 */
export function OtpVerificationForm({
  mode = "registration",
  email: initialEmail = "",
  onSuccess,
  onSwitchToLogin,
}) {
  const { login } = useAuth();
  const { closeAuthModal } = useAuthModal();
  const navigate = useNavigate();
  const [isSuccessOpen, setSuccessOpen] = useState(false);
  const [, openSuccess] = useSuccessModal();

  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState("");
  const [digits, setDigits] = useState(Array(6).fill(""));
  const [focusIndex, setFocusIndex] = useState(0);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);
  const [countdown, setCountdown] = useState(120); // 2 minutes = 120 seconds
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
    setCountdown(120);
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
      setCountdown(120);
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
      if (onSuccess) onSuccess(data);
      openSuccess(
        "Verified Successfully",
        "Your account is now activated. Welcome to DuelCode!"
      );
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

  // When success modal is closed, navigate to dashboard
  useEffect(() => {
    if (!isSuccessOpen) {
      navigate("/dashboard", { replace: true });
    }
  }, [isSuccessOpen]);

  return (
    <form className="otp-verification-form" onSubmit={handleVerify} noValidate>
      {serverError && (
        <div className="otp-verification-error" role="alert">{serverError}</div>
      )}

      <div className="otp-verification-container">
        {/* Countdown resend link */}
        {isLoginMode ? null : (
          <div className="otp-verification-resend">
            <button
              type="button"
              className="otp-verification-resend-btn"
              disabled={loading || !canResend}
              onClick={handleResend}
            >
              {loading ? (
                <Spinner size="sm" />
              ) : canResend ? (
                "Resend code"
              ) : (
                <span>Resend in {countdown}s</span>
              )}
            </button>
          </div>
        )}

        {/* Six OTP digit boxes - no email displayed */}
        <div className="otp-verification-boxes">
          <label className="otp-verification-label">Verification code</label>
          <p className="otp-verification-hint">
            A 6-digit code was sent to your email.
          </p>
          <div className="otp-verification-inputs">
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
                className={`otp-verification-input${
                  i === focusIndex ? " otp-verification-input--focus" : ""
                }${
                  errors.otp ? " otp-verification-input--error" : ""
                }`}
                aria-label={`Digit ${i + 1}`}
              />
            ))}
          </div>
        </div>

        {errors.otp && (
          <p className="otp-verification-field-error" id="auth-otp-error">
            {errors.otp}
          </p>
        )}
      </div>

      <div className="otp-verification-actions">
        <button
          type="submit"
          className="otp-verification-submit"
          disabled={loading || otp.length !== 6}
          aria-busy={loading}
        >
          {loading ? <Spinner size="sm" /> : <ArrowRight size={17} aria-hidden="true" />}
          {isLoginMode ? "Log In" : "Verify & Create Account"}
        </button>
      </div>
    </form>
  );
}
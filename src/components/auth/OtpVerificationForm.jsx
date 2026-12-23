import { useState, useEffect, useCallback, useRef } from "react";
import { ArrowRight } from "lucide-react";
import { authService } from "../../services/authService";
import { useAuth } from "../../context/AuthContext";
import { useAuthModal } from "../../context/useAuthModal";
import { Spinner } from "../common/Spinner";

const OTP_LENGTH = 6;
const RESEND_COOLDOWN_SECONDS = 60; // matches backend RESEND_COOLDOWN_SECONDS

/**
 * Six-digit OTP verification form (registration or login mode).
 * Uses 6 accessible digit boxes with auto-focus, paste support, keyboard
 * navigation, a 60-second resend countdown and the backend's actual endpoints.
 */
export function OtpVerificationForm({
  mode = "registration",
  email: initialEmail = "",
  onSuccess,
  onChangeEmail,
}) {
  const { login } = useAuth();
  const { openForcePasswordChange } = useAuthModal();
  const inputsRef = useRef([]);

  const [email] = useState(initialEmail);
  const [digits, setDigits] = useState(Array(OTP_LENGTH).fill(""));
  const [serverError, setServerError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [countdown, setCountdown] = useState(RESEND_COOLDOWN_SECONDS);

  const isLoginMode = mode === "login";
  const isEmailChangeMode = mode === "email-change";
  const otp = digits.join("");
  const maskedEmail = maskEmail(email);

  useEffect(() => {
    if (countdown <= 0) return undefined;
    const id = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [countdown]);

  useEffect(() => {
    // Focus the first empty box when the form mounts.
    const firstEmpty = digits.findIndex((d) => !d);
    inputsRef.current[firstEmpty === -1 ? 0 : firstEmpty]?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const focusBox = useCallback((index) => {
    const target = inputsRef.current[Math.max(0, Math.min(OTP_LENGTH - 1, index))];
    target?.focus();
    target?.select?.();
  }, []);

  const applyDigits = useCallback((startIndex, raw) => {
    const clean = String(raw || "").replace(/\D/g, "");
    if (!clean) return;
    setDigits((prev) => {
      const next = [...prev];
      let pos = startIndex;
      for (const ch of clean) {
        if (pos >= OTP_LENGTH) break;
        next[pos] = ch;
        pos++;
      }
      return next;
    });
    setServerError("");
    setSuccessMsg("");
    focusBox(startIndex + clean.length);
  }, [focusBox]);

  const handleChange = (index, value) => {
    const clean = value.replace(/\D/g, "");
    if (!clean) {
      setDigits((prev) => {
        const next = [...prev];
        next[index] = "";
        return next;
      });
      return;
    }
    if (clean.length > 1) {
      applyDigits(index, clean);
      return;
    }
    setDigits((prev) => {
      const next = [...prev];
      next[index] = clean;
      return next;
    });
    setServerError("");
    setSuccessMsg("");
    if (index < OTP_LENGTH - 1) focusBox(index + 1);
  };

  const handleKeyDown = (e, index) => {
    if (e.key === "Backspace") {
      e.preventDefault();
      if (digits[index]) {
        setDigits((prev) => {
          const next = [...prev];
          next[index] = "";
          return next;
        });
        focusBox(index);
      } else if (index > 0) {
        setDigits((prev) => {
          const next = [...prev];
          next[index - 1] = "";
          return next;
        });
        focusBox(index - 1);
      }
      setServerError("");
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      focusBox(index - 1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      focusBox(index + 1);
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, OTP_LENGTH);
    if (!pasted) return;
    const next = Array(OTP_LENGTH).fill("");
    for (let i = 0; i < pasted.length; i++) next[i] = pasted[i];
    setDigits(next);
    setServerError("");
    setSuccessMsg("");
    focusBox(Math.min(pasted.length, OTP_LENGTH - 1));
  };

  const canResend = countdown === 0;

  const handleResend = async () => {
    if (loading || !canResend) return;
    setLoading(true);
    setServerError("");
    setSuccessMsg("");
    try {
      if (isEmailChangeMode) {
        await authService.resendEmailChange({ newEmail: email });
      } else if (isLoginMode) {
        await authService.requestLoginOtp({ email });
      } else {
        await authService.resendOtp({ email, purpose: "REGISTRATION" });
      }
      setCountdown(RESEND_COOLDOWN_SECONDS);
      setSuccessMsg(isEmailChangeMode
        ? "A new code was sent to your new email address."
        : "A new 6-digit code was sent to your email.");
    } catch (err) {
      setServerError(err.message || "Failed to resend OTP. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    if (loading) return;
    if (otp.length !== OTP_LENGTH) {
      setServerError("Please enter all 6 digits.");
      return;
    }
    setLoading(true);
    setServerError("");
    setSuccessMsg("");
    try {
      let data;
      if (isEmailChangeMode) {
        data = await authService.verifyEmailChange({ newEmail: email, otp });
      } else if (isLoginMode) {
        data = await authService.verifyLoginOtp({ email, otp });
      } else {
        data = await authService.verifyEmail({ email, otp });
      }
      login(data); // persist token + user
      setSuccessMsg(isEmailChangeMode ? "Email verified and updated." : "Verified successfully. Redirecting...");
      if (onSuccess) onSuccess(data);
    } catch (err) {
      if (isLoginMode && authService.isPasswordChangeRequired?.(err)) {
        openForcePasswordChange(email);
        return;
      }
      setServerError(err.message || "Invalid or expired OTP. Please try again.");
      // Clear the last digit so the user can correct the code.
      setDigits((prev) => {
        const next = [...prev];
        next[OTP_LENGTH - 1] = "";
        return next;
      });
      focusBox(OTP_LENGTH - 1);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="auth-modal__form otp-verification-form" onSubmit={handleVerify} noValidate>
      {serverError && (
        <div className="auth-modal__error" role="alert">{serverError}</div>
      )}
      {successMsg && (
        <div className="auth-modal__success" role="status">{successMsg}</div>
      )}

      <div className="auth-modal__otp">
        <p className="auth-modal__otp-hint">
          A 6-digit code was sent to <strong>{maskedEmail || "your email"}</strong>. It expires in 5 minutes.
        </p>
        <div className="auth-modal__otp-inputs" onPaste={handlePaste}>
          {digits.map((digit, i) => (
            <input
              key={i}
              ref={(el) => { inputsRef.current[i] = el; }}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete={i === 0 ? "one-time-code" : "off"}
              maxLength={1}
              value={digit}
              onChange={(e) => handleChange(i, e.target.value)}
              onKeyDown={(e) => handleKeyDown(e, i)}
              onFocus={(e) => e.target.select()}
              className={`auth-modal__otp-input${serverError ? " auth-modal__otp-input--error" : ""}`}
              aria-label={`Digit ${i + 1} of ${OTP_LENGTH}`}
              aria-invalid={serverError ? true : undefined}
            />
          ))}
        </div>
        <div className="auth-modal__otp-actions">
          <button
            type="button"
            className="auth-modal__link auth-modal__resend"
            disabled={loading || !canResend}
            onClick={handleResend}
          >
            {canResend ? "Resend code" : `Resend code in ${countdown}s`}
          </button>
          {onChangeEmail && (
            <button
              type="button"
              className="auth-modal__link"
              disabled={loading}
              onClick={onChangeEmail}
            >
              Change email
            </button>
          )}
        </div>
      </div>

      <button
        type="submit"
        className="auth-modal__submit"
        disabled={loading || otp.length !== OTP_LENGTH}
        aria-busy={loading}
      >
        {loading ? <Spinner size="sm" /> : <ArrowRight size={17} aria-hidden="true" />}
        {isEmailChangeMode ? "Verify new email" : isLoginMode ? "Log In" : "Verify & Create Account"}
      </button>
    </form>
  );
}

function maskEmail(email) {
  if (!email || !email.includes("@")) return "";
  const [local, domain] = email.split("@");
  const visibleLocal = local.length <= 2 ? local.slice(0, 1) : local.slice(0, 2);
  return `${visibleLocal}${local.length > 1 ? "***" : "*"}@${domain}`;
}

export default OtpVerificationForm;

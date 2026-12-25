import { useState, useEffect } from "react";
import { ArrowLeft, ArrowRight, MailCheck } from "lucide-react";
import { useAuthModal } from "../../context/useAuthModal";
import { authService } from "../../services/authService";
import { Spinner } from "../common/Spinner";
import { Field } from "./Field";
import { PasswordInput } from "./PasswordInput";
import { PasswordRequirements } from "./PasswordRequirements";
import { getFirstPasswordError } from "../../utils/passwordPolicy";

const RESEND_COOLDOWN_SECONDS = 60;

/**
 * Forgot / reset password flow inside the shared AuthModal.
 *
 * Step 1: submit email to POST /api/auth/forgot-password (backend sends a
 * 6-digit reset code when an active account exists).
 * Step 2: enter the code + new password; POST /api/auth/reset-password.
 * Every state is driven by real backend responses; no fake success.
 */
export function ForgotPasswordForm() {
  const { openLogin } = useAuthModal();
  const [step, setStep] = useState("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const [countdown, setCountdown] = useState(0);

  useEffect(() => {
    if (countdown <= 0) return undefined;
    const id = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [countdown]);

  const clearStatus = () => { setErrors({}); setServerError(""); setNotice(""); };

  const validateEmail = () => {
    const e = {};
    if (!email.trim()) e.email = "Email address is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) e.email = "Enter a valid email";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSendCode = async (e) => {
    e.preventDefault();
    if (loading) return;
    if (!validateEmail()) return;
    setLoading(true);
    clearStatus();
    try {
      await authService.forgotPassword({ email: email.trim().toLowerCase() });
      setStep("reset");
      setCountdown(RESEND_COOLDOWN_SECONDS);
      setNotice("If an account exists for this email, a 6-digit reset code has been sent.");
    } catch (err) {
      setServerError(err.message || "Could not start password reset. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (loading || countdown > 0) return;
    setLoading(true);
    clearStatus();
    try {
      await authService.resendOtp({ email: email.trim().toLowerCase(), purpose: "PASSWORD_RESET" });
      setCountdown(RESEND_COOLDOWN_SECONDS);
      setNotice("A new reset code was sent to your email.");
    } catch (err) {
      setServerError(err.message || "Could not resend the code. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    if (loading) return;
    const errs = {};
    if (!/^\d{6}$/.test(otp.trim())) errs.otp = "Enter the 6-digit reset code";
    if (!newPassword) errs.newPassword = "New password is required";
    else {
      const passwordError = getFirstPasswordError(newPassword);
      if (passwordError) errs.newPassword = passwordError;
    }
    if (!confirmNewPassword) errs.confirmNewPassword = "Please confirm your new password";
    else if (newPassword !== confirmNewPassword) errs.confirmNewPassword = "Passwords do not match";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setLoading(true);
    clearStatus();
    try {
      await authService.resetPassword({
        email: email.trim().toLowerCase(),
        otp: otp.trim(),
        newPassword,
        confirmNewPassword,
      });
      setStep("done");
      setNotice("Your password was reset. You can now sign in with your new password.");
    } catch (err) {
      const serverFields = err.fieldErrors || {};
      if (Object.keys(serverFields).length) setErrors(serverFields);
      else setServerError(err.message || "Password reset failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (step === "email") {
    return (
      <form className="auth-modal__form" onSubmit={handleSendCode} noValidate>
        {serverError && <div className="auth-modal__error" role="alert">{serverError}</div>}
        {notice && <div className="auth-modal__success" role="status">{notice}</div>}

        <Field
          id="auth-forgot-email"
          name="email"
          label="Email address"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => { setEmail(e.target.value); clearStatus(); }}
          error={errors.email}
          required
          autoFocus
        />

        <button type="submit" className="auth-modal__submit" disabled={loading} aria-busy={loading}>
          {loading ? <Spinner size="sm" /> : <MailCheck size={17} aria-hidden="true" />}
          Send Reset Link
        </button>

        <p className="auth-modal__footer">
          <button type="button" className="auth-modal__link auth-modal__switch" onClick={openLogin}>
            Back to Login
          </button>
        </p>
      </form>
    );
  }

  if (step === "reset") {
    return (
      <form className="auth-modal__form" onSubmit={handleReset} noValidate>
        {serverError && <div className="auth-modal__error" role="alert">{serverError}</div>}
        {notice && <div className="auth-modal__success" role="status">{notice}</div>}

        <Field
          id="auth-reset-otp"
          name="otp"
          label="Reset code"
          type="text"
          autoComplete="one-time-code"
          placeholder="6-digit code"
          value={otp}
          onChange={(e) => { setOtp(e.target.value.replace(/\D/g, "").slice(0, 6)); clearStatus(); }}
          error={errors.otp}
          required
          autoFocus
          maxLength={6}
        />

        <PasswordInput
          id="auth-reset-new-password"
          name="newPassword"
          label="New password"
          autoComplete="new-password"
          placeholder="At least 8 characters"
          value={newPassword}
          onChange={(e) => { setNewPassword(e.target.value); clearStatus(); }}
          error={errors.newPassword}
          required
        />
        <PasswordRequirements password={newPassword} id="auth-reset-password-requirements" />

        <PasswordInput
          id="auth-reset-confirm-password"
          name="confirmNewPassword"
          label="Confirm new password"
          autoComplete="new-password"
          placeholder="Re-enter new password"
          value={confirmNewPassword}
          onChange={(e) => { setConfirmNewPassword(e.target.value); clearStatus(); }}
          error={errors.confirmNewPassword}
          required
        />

        <div className="auth-modal__forgot-row">
          <button
            type="button"
            className="auth-modal__link auth-modal__forgot"
            disabled={loading || countdown > 0}
            onClick={handleResend}
          >
            {countdown > 0 ? `Resend code in ${countdown}s` : "Resend reset code"}
          </button>
        </div>

        <button type="submit" className="auth-modal__submit" disabled={loading} aria-busy={loading}>
          {loading ? <Spinner size="sm" /> : <ArrowRight size={17} aria-hidden="true" />}
          Reset Password
        </button>

        <p className="auth-modal__footer">
          <button
            type="button"
            className="auth-modal__link auth-modal__switch"
            onClick={() => { setStep("email"); clearStatus(); }}
          >
            <ArrowLeft size={13} aria-hidden="true" /> Change email
          </button>
        </p>
      </form>
    );
  }

  return (
    <div className="auth-modal__form">
      {notice && <div className="auth-modal__success" role="status">{notice}</div>}
      <button type="button" className="auth-modal__submit" onClick={openLogin}>
        Back to Login
      </button>
    </div>
  );
}

export default ForgotPasswordForm;

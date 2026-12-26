import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, MailCheck } from "lucide-react";
import { useAuthModal } from "../../context/useAuthModal";
import { authService } from "../../services/authService";
import { getFirstPasswordError } from "../../utils/passwordPolicy";
import { Spinner } from "../common/Spinner";
import { Field } from "./Field";
import { PasswordInput } from "./PasswordInput";
import { PasswordRequirements } from "./PasswordRequirements";
import { useOtpDelivery } from "./useOtpDelivery";

/**
 * Modal 2 - Verify OTP and Set New Password.
 * Uses the email + delivery context from ForgotPasswordModal, validates OTP
 * and the DuelCode password policy, and shows success only after the backend
 * confirms POST /api/auth/reset-password.
 */
export function ResetPasswordModal() {
  const { openLogin, openForgotPassword, resetFlow, setModalBusy } = useAuthModal();
  const email = resetFlow?.email || "";
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const [success, setSuccess] = useState(false);
  const [expiresAt, setExpiresAt] = useState(() => {
    if (resetFlow?.expiresAt) return resetFlow.expiresAt;
    const secs = Number(resetFlow?.expiresInSeconds) > 0 ? Number(resetFlow.expiresInSeconds) : 300;
    return Date.now() + secs * 1000;
  });

  const {
    delivery: resendDelivery, pending: resendPending, error: resendError, setError: setResendError,
    countdown, resendEmail,
  } = useOtpDelivery(resetFlow?.retryAfterSeconds || 0);

  const pending = submitting || resendPending;

  useEffect(() => {
    setModalBusy(pending);
    return () => setModalBusy(false);
  }, [pending, setModalBusy]);

  useEffect(() => {
    if (resendDelivery?.status === "SENT") {
      const secs = Number(resendDelivery.expiresInSeconds) > 0 ? Number(resendDelivery.expiresInSeconds) : 300;
      setExpiresAt(Date.now() + secs * 1000);
    }
  }, [resendDelivery]);

  const clearStatus = () => {
    setErrors({});
    setServerError("");
    setResendError("");
  };

  const handleResend = async () => {
    if (pending || !email || countdown > 0) return;
    setServerError("");
    await resendEmail(email);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submittingRef.current || resendPending || success) return;
    const errs = {};
    if (!/^\d{6}$/.test(otp.trim())) errs.otp = "Enter the 6-digit reset code";
    if (!newPassword) errs.newPassword = "New password is required";
    else {
      const pwError = getFirstPasswordError(newPassword);
      if (pwError) errs.newPassword = pwError;
    }
    if (!confirmNewPassword) errs.confirmNewPassword = "Please confirm your new password";
    else if (newPassword !== confirmNewPassword) errs.confirmNewPassword = "Passwords do not match";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    submittingRef.current = true;
    setSubmitting(true);
    setServerError("");
    try {
      await authService.resetPassword({
        email,
        otp: otp.trim(),
        newPassword,
        confirmNewPassword,
      });
      setSuccess(true);
    } catch (err) {
      const fieldErrors = err?.fieldErrors || {};
      if (Object.keys(fieldErrors).length) {
        setErrors(fieldErrors);
      } else {
        setServerError(err?.message || "Password reset failed. Please try again.");
      }
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  if (!email) {
    return (
      <div className="auth-modal__form">
        <div className="auth-modal__error" role="alert">
          Your reset session has expired. Please request a new reset code.
        </div>
        <button type="button" className="auth-modal__submit" onClick={() => openForgotPassword()}>
          <MailCheck size={17} aria-hidden="true" />
          Send Reset Code
        </button>
        <p className="auth-modal__footer">
          <button type="button" className="auth-modal__link" onClick={() => openLogin()}>
            Back to Login
          </button>
        </p>
      </div>
    );
  }

  if (success) {
    return (
      <div className="auth-modal__form">
        <div className="auth-modal__success" role="status" aria-live="polite">
          Your password was reset successfully. You can now sign in with your new password.
        </div>
        <button
          type="button"
          className="auth-modal__submit"
          onClick={() => openLogin("Your password was reset. Sign in with your new password.")}
        >
          Back to Login
          <ArrowRight size={17} aria-hidden="true" />
        </button>
      </div>
    );
  }

  const resendSent = resendDelivery?.status === "SENT";
  const resendFailed = resendDelivery?.status === "FAILED";
  const mayBeExpired = Date.now() > expiresAt;

  return (
    <form className="auth-modal__form" onSubmit={handleSubmit} noValidate>
      <p className="auth-modal__otp-hint">
        Reset code sent to <strong>{email}</strong>
      </p>

      {mayBeExpired && (
        <div className="auth-modal__notice" role="status">
          <span>This code may have expired. You can request a new code below.</span>
        </div>
      )}
      {serverError && <div className="auth-modal__error" role="alert">{serverError}</div>}
      {resendError && <div className="auth-modal__error" role="alert">{resendError}</div>}
      {resendFailed && (
        <div className="auth-modal__error" role="alert">
          {resendDelivery.message || "We couldn't resend your email right now. Please try again later."}
        </div>
      )}
      {resendSent && (
        <div className="auth-modal__success" role="status">
          {resendDelivery.message || "A new reset code was sent to your email."}
        </div>
      )}

      <Field
        id="auth-reset-otp"
        name="otp"
        label="Reset code"
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        placeholder="6-digit code"
        value={otp}
        onChange={(e) => { setOtp(e.target.value.replace(/\D/g, "").slice(0, 6)); clearStatus(); }}
        error={errors.otp}
        disabled={pending}
        required
        autoFocus
        maxLength={6}
      />

      <PasswordInput
        id="auth-reset-new-password"
        name="newPassword"
        label="New password"
        autoComplete="new-password"
        placeholder="8-14 characters"
        value={newPassword}
        onChange={(e) => { setNewPassword(e.target.value); clearStatus(); }}
        error={errors.newPassword}
        disabled={pending}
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
        disabled={pending}
        required
      />

      <div className="auth-modal__forgot-row">
        <button
          type="button"
          className="auth-modal__link auth-modal__forgot"
          disabled={pending || countdown > 0}
          onClick={handleResend}
        >
          {countdown > 0 ? `Resend code in ${countdown}s` : "Resend reset code"}
        </button>
      </div>

      <button type="submit" className="auth-modal__submit" disabled={pending} aria-busy={pending}>
        {submitting ? <Spinner size="sm" /> : <ArrowRight size={17} aria-hidden="true" />}
        Reset Password
      </button>

      <p className="auth-modal__footer">
        <button
          type="button"
          className="auth-modal__link auth-modal__switch"
          disabled={pending}
          onClick={() => { if (!pending) openForgotPassword(); }}
        >
          <ArrowLeft size={13} aria-hidden="true" /> Change email
        </button>
        {" · "}
        <button
          type="button"
          className="auth-modal__link auth-modal__switch"
          disabled={pending}
          onClick={() => { if (!pending) openLogin(); }}
        >
          Back to Login
        </button>
      </p>
    </form>
  );
}

export default ResetPasswordModal;

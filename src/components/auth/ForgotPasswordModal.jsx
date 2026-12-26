import { useEffect, useState } from "react";
import { ArrowRight, MailCheck } from "lucide-react";
import { useAuthModal } from "../../context/useAuthModal";
import { Spinner } from "../common/Spinner";
import { Field } from "./Field";
import { useOtpDelivery } from "./useOtpDelivery";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Modal 1 - Forgot Password / Send OTP.
 * Only collects the email, sends the real forgot-password request, tracks
 * email delivery (accepted / sending / sent / failed) and hands the verified
 * email context to ResetPasswordModal.
 */
export function ForgotPasswordModal() {
  const { openLogin, openResetPassword, resetFlow, setModalBusy } = useAuthModal();
  const [email, setEmail] = useState(resetFlow?.email || "");
  const [errors, setErrors] = useState({});
  const {
    delivery, sending, pending, error, setError, countdown, requestForgot, resendEmail,
  } = useOtpDelivery();

  useEffect(() => {
    setModalBusy(pending);
    return () => setModalBusy(false);
  }, [pending, setModalBusy]);

  const clearStatus = () => {
    setErrors({});
    setError("");
  };

  const validateEmail = () => {
    const trimmed = email.trim();
    const e = {};
    if (!trimmed) e.email = "Email address is required";
    else if (!EMAIL_RE.test(trimmed)) e.email = "Enter a valid email address";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (pending) return;
    if (!validateEmail()) return;
    const normalized = email.trim().toLowerCase();
    if (delivery) {
      await resendEmail(normalized);
    } else {
      await requestForgot(normalized);
    }
  };

  const status = delivery?.status;
  const failed = status === "FAILED";
  const waiting = pending && !!delivery?.requestId;
  const sent = status === "SENT";
  const genericAccepted = status === "ACCEPTED" && !delivery?.requestId;
  const canContinue = !!delivery && !failed && !waiting && EMAIL_RE.test(email.trim());

  const handleContinue = () => {
    if (!canContinue) return;
    const normalized = email.trim().toLowerCase();
    const expiresIn = Number(delivery.expiresInSeconds) > 0 ? Number(delivery.expiresInSeconds) : 300;
    openResetPassword({
      email: normalized,
      requestId: delivery.requestId || null,
      deliveryStatus: delivery.status,
      retryAfterSeconds: countdown > 0 ? countdown : (Number(delivery.retryAfterSeconds) || 60),
      expiresInSeconds: expiresIn,
      expiresAt: Date.now() + expiresIn * 1000,
      deliveryMessage: delivery.message || "",
    });
  };

  const buttonLabel = sending
    ? "Sending..."
    : delivery
      ? (countdown > 0 ? `Resend in ${countdown}s` : "Resend Reset Code")
      : "Send Reset Code";

  return (
    <form className="auth-modal__form" onSubmit={handleSubmit} noValidate>
      {error && <div className="auth-modal__error" role="alert">{error}</div>}

      {delivery && waiting && (
        <div className="auth-modal__notice" role="status" aria-live="polite">
          <Spinner size="sm" />
          <span>Request accepted. Sending your reset code — waiting for email delivery confirmation...</span>
        </div>
      )}
      {delivery && sent && (
        <div className="auth-modal__success" role="status" aria-live="polite">
          {delivery.message || "Your reset code was sent to your email."}
        </div>
      )}
      {delivery && failed && (
        <div className="auth-modal__error" role="alert">
          {delivery.message || "We couldn't send your email right now. Please try again later."}
        </div>
      )}
      {delivery && genericAccepted && (
        <div className="auth-modal__notice" role="status" aria-live="polite">
          <span>{delivery.message || "If an account exists for this email, a reset code will be sent."}</span>
        </div>
      )}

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
        disabled={pending}
        required
        autoFocus
      />

      <button
        type="submit"
        className="auth-modal__submit"
        disabled={pending || (delivery && countdown > 0)}
        aria-busy={pending}
      >
        {sending ? <Spinner size="sm" /> : <MailCheck size={17} aria-hidden="true" />}
        {buttonLabel}
      </button>

      {canContinue && (
        <button
          type="button"
          className="auth-modal__submit auth-modal__submit--secondary"
          onClick={handleContinue}
        >
          Enter Reset Code
          <ArrowRight size={17} aria-hidden="true" />
        </button>
      )}

      <p className="auth-modal__footer">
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

export default ForgotPasswordModal;

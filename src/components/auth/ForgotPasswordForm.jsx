import { useState } from "react";
import { useAuthModal } from "../../context/useAuthModal";
import { Field } from "./Field";

/**
 * Forgot Password view inside the shared AuthModal.
 *
 * The DuelCode Spring Boot backend does not expose a password-reset
 * endpoint, so no reset request is sent and no success is claimed.
 * If a backend reset API becomes available, submit it here and only
 * report success when the backend confirms.
 */
export function ForgotPasswordForm() {
  const { openLogin } = useAuthModal();
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState(""); // honest server-side outcome only
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setEmail(e.target.value);
    setErrors({});
    setNotice("");
  };

  const validate = () => {
    const e = {};
    if (!email.trim()) e.email = "Email address is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) e.email = "Enter a valid email";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    if (!validate()) return;
    setLoading(true);
    setNotice("");
    // No password-reset API exists in the DuelCode backend.
    // Report that honestly; never claim an email was sent.
    setNotice(
      "Password reset isn't available yet. No reset email was sent. Contact an administrator or check back later."
    );
    setLoading(false);
  };

  return (
    <form className="auth-modal__form" onSubmit={handleSubmit} noValidate>
      {notice && (
        <div className="auth-modal__error" role="alert">
          {notice}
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
        onChange={handleChange}
        error={errors.email}
        required
        autoFocus
      />

      <button type="submit" className="auth-modal__submit" disabled={loading} aria-busy={loading}>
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

export default ForgotPasswordForm;

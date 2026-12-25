import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { authService } from "../../services/authService";
import { API_BASE } from "../../services/api";
import { useAuthModal } from "../../context/useAuthModal";
import { Spinner } from "../common/Spinner";
import { Field } from "./Field";
import { PasswordInput } from "./PasswordInput";
import { PasswordRequirements } from "./PasswordRequirements";
import { GoogleIcon } from "./GoogleIcon";
import { getFirstPasswordError } from "../../utils/passwordPolicy";
import {
  isValidUsername,
  USERNAME_MESSAGE,
  isValidFullName,
  FULL_NAME_MESSAGE,
  isValidEmail,
} from "../../utils/validation";

const EMPTY = { fullName: "", username: "", email: "", password: "", confirmPassword: "" };

/**
 * Registration form rendered inside the shared AuthModal.
 * Registration creates an unverified account and sends an OTP. On success,
 * navigates to /auth/otp-verify?mode=registration&email=...
 */
export function RegisterForm() {
  const { openLogin, closeAuthModal } = useAuthModal();
  const navigate = useNavigate();

  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setErrors({});
    setServerError("");
  };

  const validate = () => {
    const e = {};
    const fullName = form.fullName.trim();
    if (!fullName) e.fullName = "Full name is required";
    else if (!isValidFullName(fullName)) e.fullName = FULL_NAME_MESSAGE;

    const username = form.username.trim();
    if (username && !isValidUsername(username)) e.username = USERNAME_MESSAGE;

    const email = form.email.trim();
    if (!email) e.email = "Email is required";
    else if (!isValidEmail(email)) e.email = "Enter a valid email";

    if (!form.password) e.password = "Password is required";
    else {
      const passwordError = getFirstPasswordError(form.password);
      if (passwordError) e.password = passwordError;
    }

    if (!form.confirmPassword) e.confirmPassword = "Please confirm your password";
    else if (form.password !== form.confirmPassword) e.confirmPassword = "Passwords do not match";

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
      const payload = {
        fullName: form.fullName.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        confirmPassword: form.confirmPassword,
      };
      if (form.username.trim()) payload.username = form.username.trim();
      await authService.register(payload);
      // Close the modal before showing the standalone OTP page so it does not cover the form.
      closeAuthModal?.();
      navigate(`/auth/otp-verify?mode=registration&email=${encodeURIComponent(form.email.trim().toLowerCase())}`, {
        replace: true,
      });
    } catch (err) {
      const fieldErrors = err.fieldErrors || {};
      const mapped = { ...fieldErrors };
      if (mapped.emailOrUsername) mapped.email = mapped.emailOrUsername;
      setErrors(mapped);
      // Show a general alert only when the error is not already attached to a field.
      if (!Object.keys(mapped).length) {
        setServerError(err.message || "Registration failed. Please check your details and try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const googleHref = `${API_BASE}/oauth2/authorization/google`;

  return (
    <form className="auth-modal__form" onSubmit={handleSubmit} noValidate>
      {serverError && (
        <div className="auth-modal__error" role="alert">{serverError}</div>
      )}

      <Field
        id="auth-register-fullName"
        name="fullName"
        label="Full name"
        autoComplete="name"
        placeholder="Jane Doe"
        value={form.fullName}
        onChange={handleChange}
        error={errors.fullName}
        required
        autoFocus
        maxLength={200}
      />

      <Field
        id="auth-register-username"
        name="username"
        label="Username (optional)"
        autoComplete="username"
        placeholder="Letters only, max 10"
        value={form.username}
        onChange={handleChange}
        error={errors.username}
      />

      <Field
        id="auth-register-email"
        name="email"
        label="Email address"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        value={form.email}
        onChange={handleChange}
        error={errors.email}
        required
      />

      <PasswordInput
        id="auth-register-password"
        name="password"
        label="Password"
        autoComplete="new-password"
        placeholder="At least 8 characters"
        value={form.password}
        onChange={handleChange}
        error={errors.password}
        required
      />
      <PasswordRequirements password={form.password} id="auth-register-password-requirements" />

      <PasswordInput
        id="auth-register-confirmPassword"
        name="confirmPassword"
        label="Confirm password"
        autoComplete="new-password"
        placeholder="Re-enter password"
        value={form.confirmPassword}
        onChange={handleChange}
        error={errors.confirmPassword}
        required
      />

      <button type="submit" className="auth-modal__submit" disabled={loading} aria-busy={loading}>
        {loading ? <Spinner size="sm" /> : <ArrowRight size={17} aria-hidden="true" />}
        Create Account
      </button>

      <div className="auth-modal__divider" aria-hidden="true">
        <span>or continue with</span>
      </div>

      <button type="button" className="auth-modal__oauth" onClick={() => { window.location.href = googleHref; }}>
        <GoogleIcon /> Continue with Google
      </button>

      <p className="auth-modal__footer">
        Already have an account?{" "}
        <button type="button" className="auth-modal__link auth-modal__switch" onClick={openLogin}>
          Sign in
        </button>
      </p>
    </form>
  );
}

export default RegisterForm;

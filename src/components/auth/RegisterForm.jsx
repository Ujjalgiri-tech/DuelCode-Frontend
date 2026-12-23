import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { authService } from "../../services/authService";
import { API_BASE } from "../../services/api";
import { useAuthModal } from "../../context/useAuthModal";
import { Spinner } from "../common/Spinner";
import { Field } from "./Field";
import { PasswordInput } from "./PasswordInput";
import { GoogleIcon } from "./GoogleIcon";

const EMPTY = { fullName: "", username: "", email: "", password: "", confirmPassword: "" };

function passwordStrength(pw) {
  if (!pw) return { score: 0, label: "Enter a password" };
  let score = 0;
  if (pw.length >= 6) score++;
  if (pw.length >= 10) score++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score++;
  score = Math.min(4, score);
  const labels = ["Too weak", "Weak", "Fair", "Good", "Strong"];
  return { score, label: labels[score] };
}

/**
 * Registration form rendered inside the shared AuthModal.
 * Registration creates an unverified account and sends an OTP. On success,
 * navigates to /auth/otp-verify?mode=registration&email=...
 */
export function RegisterForm() {
  const { openLogin } = useAuthModal();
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
    if (!form.fullName.trim()) e.fullName = "Full name is required";
    else if (form.fullName.length > 200) e.fullName = "Full name must not exceed 200 characters";
    if (form.username.trim() && (form.username.trim().length < 3 || form.username.trim().length > 100)) {
      e.username = "Username must be between 3 and 100 characters";
    }
    if (!form.email.trim()) e.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = "Enter a valid email";
    if (!form.password) e.password = "Password is required";
    else if (form.password.length < 6) e.password = "Password must be between 6 and 100 characters";
    else if (form.password.length > 100) e.password = "Password must be between 6 and 100 characters";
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
        email: form.email.trim(),
        password: form.password,
        confirmPassword: form.confirmPassword,
      };
      if (form.username.trim()) payload.username = form.username.trim();
      await authService.register(payload);
      navigate(`/auth/otp-verify?mode=registration&email=${encodeURIComponent(form.email.trim().toLowerCase())}`, {
        replace: true,
      });
    } catch (err) {
      const fieldErrors = err.fieldErrors || {};
      const mapped = { ...fieldErrors };
      if (mapped.emailOrUsername) mapped.email = mapped.emailOrUsername;
      setErrors(mapped);
      setServerError(err.message || "Registration failed. Please check your details and try again.");
    } finally {
      setLoading(false);
    }
  };

  const strength = passwordStrength(form.password);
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
        placeholder="jane_doe"
        value={form.username}
        onChange={handleChange}
        error={errors.username}
        maxLength={100}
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
        placeholder="At least 6 characters"
        value={form.password}
        onChange={handleChange}
        error={errors.password}
        required
      />

      {form.password && (
        <div className="auth-strength" aria-live="polite">
          <div className="auth-strength__bars" aria-hidden="true">
            {[1, 2, 3, 4].map((n) => (
              <span
                key={n}
                className={`auth-strength__bar${n <= strength.score ? ` auth-strength__bar--${strength.score}` : ""}`}
              />
            ))}
          </div>
          <span className="auth-strength__label">Password strength: {strength.label}</span>
        </div>
      )}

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

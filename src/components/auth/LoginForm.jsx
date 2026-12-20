import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { authService } from "../../services/authService";
import { API_BASE } from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { useAuthModal } from "../../context/useAuthModal";
import { Spinner } from "../common/Spinner";
import { Field } from "./Field";
import { PasswordInput } from "./PasswordInput";
import { GoogleIcon } from "./GoogleIcon";

/**
 * Login form rendered inside the shared AuthModal.
 * Uses the existing POST /api/auth/login contract and token persistence.
 */
export function LoginForm() {
  const { login } = useAuth();
  const { openRegister, openForgotPassword, openForcePasswordChange, closeAuthModal } = useAuthModal();
  const navigate = useNavigate();

  const [form, setForm] = useState({ identifier: "", password: "" });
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
    if (!form.identifier.trim()) e.identifier = "Email address is required";
    if (!form.password) e.password = "Password is required";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return; // no duplicate attempts
    if (!validate()) return;
    setLoading(true);
    setServerError("");
    try {
      const res = await authService.login({
        identifier: form.identifier.trim(),
        password: form.password,
      });
      login(res); // store token + current user through existing auth mechanism
      closeAuthModal();
      // Successful login → user dashboard (admins get the admin panel).
      const roles = Array.isArray(res?.user?.roles) ? res.user.roles : [];
      navigate(roles.includes("ROLE_ADMIN") ? "/admin" : "/dashboard", {
        replace: true,
      });
    } catch (err) {
      // mustChangePassword accounts (e.g. bootstrap admin) cannot log in
      // until they rotate the password: switch to the forced-change view.
      if (authService.isPasswordChangeRequired(err)) {
        openForcePasswordChange(form.identifier.trim());
        return;
      }
      const fieldErrors = err.fieldErrors || {};
      const mapped = { ...fieldErrors };
      if (mapped.emailOrUsername && !mapped.identifier) mapped.identifier = mapped.emailOrUsername;
      if (Object.keys(mapped).length) setErrors(mapped);
      setServerError(err.message || "Login failed. Please check your email and password.");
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
        id="auth-login-identifier"
        name="identifier"
        label="Email address"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        value={form.identifier}
        onChange={handleChange}
        error={errors.identifier || errors.email || errors.emailOrUsername}
        required
        autoFocus
      />

      <PasswordInput
        id="auth-login-password"
        name="password"
        label="Password"
        autoComplete="current-password"
        placeholder="Your password"
        value={form.password}
        onChange={handleChange}
        error={errors.password}
        required
      />

      <div className="auth-modal__forgot-row">
        <button type="button" className="auth-modal__link auth-modal__forgot" onClick={openForgotPassword}>
          Forgot password
        </button>
      </div>

      <button type="submit" className="auth-modal__submit" disabled={loading} aria-busy={loading}>
        {loading ? <Spinner size="sm" /> : <ArrowRight size={17} aria-hidden="true" />}
        Sign In
      </button>

      <div className="auth-modal__divider" aria-hidden="true">
        <span>or</span>
      </div>

      <button
        type="button"
        className="auth-modal__oauth"
        onClick={() => navigate("/auth/otp-login", { replace: true })}
      >
        <ArrowRight size={14} /> Use email OTP
      </button>

      <button type="button" className="auth-modal__oauth" onClick={() => { window.location.href = googleHref; }}>
        <GoogleIcon /> Continue with Google
      </button>

      <p className="auth-modal__footer">
        Don't have an account?{" "}
        <button type="button" className="auth-modal__link auth-modal__switch" onClick={openRegister}>
          Create an account
        </button>
      </p>
    </form>
  );
}

export default LoginForm;

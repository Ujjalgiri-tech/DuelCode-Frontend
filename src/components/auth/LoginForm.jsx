import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { authService } from "../../services/authService";
import { API_BASE, setRemember, getRemember } from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { useAuthModal } from "../../context/useAuthModal";
import { getGuestReturnRoute } from "../../services/guestDraft";
import { consumeReturnRoute } from "../../services/returnRoute";
import { Spinner } from "../common/Spinner";
import { Field } from "./Field";
import { PasswordInput } from "./PasswordInput";
import { GoogleIcon } from "./GoogleIcon";

/**
 * Login form rendered inside the shared AuthModal.
 * POST /api/auth/login with the real backend contract and JWT persistence.
 * "Remember me" keeps the JWT in localStorage; unchecked uses sessionStorage.
 */
export function LoginForm() {
  const { login } = useAuth();
  const { openRegister, openForgotPassword, openForcePasswordChange, closeAuthModal } = useAuthModal();
  const navigate = useNavigate();

  const [form, setForm] = useState({ identifier: "", password: "" });
  const [remember, setRememberState] = useState(() => getRemember());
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
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.identifier.trim()) && !form.identifier.includes(" ")) {
      // Allow usernames without "@" as the backend accepts email-or-username.
      if (form.identifier.includes("@")) e.identifier = "Enter a valid email";
    }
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
      setRemember(remember);
      const res = await authService.login({
        identifier: form.identifier.trim(),
        password: form.password,
      });
      login(res); // store token + current user through existing auth mechanism
      closeAuthModal();
      const roles = Array.isArray(res?.user?.roles) ? res.user.roles : [];
      const guestReturn = getGuestReturnRoute();
      const returnRoute = consumeReturnRoute(res?.user, roles);
      navigate(guestReturn || returnRoute || (roles.includes("ROLE_ADMIN") ? "/admin" : "/dashboard"), {
        replace: true,
      });
    } catch (err) {
      if (authService.isPasswordChangeRequired?.(err)) {
        openForcePasswordChange(form.identifier.trim());
        return;
      }
      const fieldErrors = err.fieldErrors || {};
      const mapped = { ...fieldErrors };
      if (mapped.emailOrUsername && !mapped.identifier) mapped.identifier = mapped.emailOrUsername;
      if (Object.keys(mapped).length) setErrors(mapped);
      else setServerError(err.message || "Login failed. Please check your email and password.");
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
        <label className="auth-modal__remember" htmlFor="auth-login-remember">
          <input
            id="auth-login-remember"
            type="checkbox"
            checked={remember}
            onChange={(e) => setRememberState(e.target.checked)}
          />
          <span>Remember me</span>
        </label>
        <button type="button" className="auth-modal__link auth-modal__forgot" onClick={openForgotPassword}>
          Forgot password
        </button>
      </div>

      <button type="submit" className="auth-modal__submit" disabled={loading} aria-busy={loading}>
        {loading ? <Spinner size="sm" /> : <ArrowRight size={17} aria-hidden="true" />}
        Sign In
      </button>

      <div className="auth-modal__divider" aria-hidden="true">
        <span>or continue with</span>
      </div>

      <button
        type="button"
        className="auth-modal__oauth"
        onClick={() => { window.location.href = googleHref; }}
      >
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

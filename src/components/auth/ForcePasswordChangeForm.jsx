import { useState } from "react";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { authService } from "../../services/authService";
import { useAuth } from "../../context/AuthContext";
import { useAuthModal } from "../../context/useAuthModal";
import { getGuestReturnRoute } from "../../services/guestDraft";
import { consumeReturnRoute } from "../../services/returnRoute";
import { Spinner } from "../common/Spinner";
import { Field } from "./Field";
import { PasswordInput } from "./PasswordInput";
import { PasswordRequirements } from "./PasswordRequirements";
import { getFirstPasswordError } from "../../utils/passwordPolicy";

/**
 * Forced first-login password change (e.g. dev admin bootstrap).
 *
 * Accounts flagged mustChangePassword cannot log in until the password is
 * rotated, so this form calls the public
 * POST /api/auth/change-password-on-first-login endpoint with the CURRENT
 * password, then signs the user in with the returned JWT.
 */
const EMPTY = { identifier: "", currentPassword: "", newPassword: "", confirmNewPassword: "" };

export function ForcePasswordChangeForm() {
  const { login } = useAuth();
  const { closeAuthModal, forceChangeIdentifier } = useAuthModal();
  const navigate = useNavigate();

  const [form, setForm] = useState({ ...EMPTY, identifier: forceChangeIdentifier || "" });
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
    if (!form.currentPassword) e.currentPassword = "Current password is required";
    if (!form.newPassword) e.newPassword = "New password is required";
    else {
      const passwordError = getFirstPasswordError(form.newPassword);
      if (passwordError) e.newPassword = passwordError;
    }
    if (!form.confirmNewPassword) e.confirmNewPassword = "Please confirm your new password";
    else if (form.newPassword !== form.confirmNewPassword)
      e.confirmNewPassword = "Passwords do not match";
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
      const res = await authService.changePasswordOnFirstLogin({
        identifier: form.identifier.trim(),
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
        confirmNewPassword: form.confirmNewPassword,
      });
      login(res); // store the fresh JWT (rotation already happened server-side)
      closeAuthModal();
      // Rotation complete → straight in (admins to the admin panel).
      const roles = Array.isArray(res?.user?.roles) ? res.user.roles : [];
      const guestReturn = getGuestReturnRoute();
      const returnRoute = consumeReturnRoute(res?.user, roles);
      navigate(guestReturn || returnRoute || (roles.includes("ROLE_ADMIN") ? "/admin" : "/dashboard"), {
        replace: true,
      });
    } catch (err) {
      const serverFields = err.fieldErrors || {};
      if (Object.keys(serverFields).length) setErrors(serverFields);
      else setServerError(err.message || "Password change failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="auth-modal__form" onSubmit={handleSubmit} noValidate>
      <div className="auth-modal__notice" role="status">
        <ShieldCheck size={15} aria-hidden="true" />
        <span>
          For security, you must set a new password before you can continue.
        </span>
      </div>

      {serverError && (
        <div className="auth-modal__error" role="alert">{serverError}</div>
      )}

      <Field
        id="auth-force-identifier"
        name="identifier"
        label="Email address"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        value={form.identifier}
        onChange={handleChange}
        error={errors.identifier}
        required
        autoFocus
      />

      <PasswordInput
        id="auth-force-current"
        name="currentPassword"
        label="Current password"
        autoComplete="current-password"
        placeholder="Your current password"
        value={form.currentPassword}
        onChange={handleChange}
        error={errors.currentPassword}
        required
      />

      <PasswordInput
        id="auth-force-new"
        name="newPassword"
        label="New password"
        autoComplete="new-password"
        placeholder="At least 8 characters"
        value={form.newPassword}
        onChange={handleChange}
        error={errors.newPassword}
        required
      />
      <PasswordRequirements password={form.newPassword} id="auth-force-password-requirements" />

      <PasswordInput
        id="auth-force-confirm"
        name="confirmNewPassword"
        label="Confirm new password"
        autoComplete="new-password"
        placeholder="Re-enter new password"
        value={form.confirmNewPassword}
        onChange={handleChange}
        error={errors.confirmNewPassword}
        required
      />

      <button type="submit" className="auth-modal__submit" disabled={loading} aria-busy={loading}>
        {loading ? <Spinner size="sm" /> : <ArrowRight size={17} aria-hidden="true" />}
        Set New Password
      </button>
    </form>
  );
}

export default ForcePasswordChangeForm;

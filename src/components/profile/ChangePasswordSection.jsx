import { useState } from "react";
import { KeyRound, Save } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { authService } from "../../services/authService";
import { Button } from "../common/Button";
import { Input } from "../common/Input";
import { Alert } from "../common/EmptyState";
import { PasswordRequirements } from "../auth/PasswordRequirements";
import { isPasswordValid, PASSWORD_MESSAGE } from "../../utils/passwordPolicy";

/**
 * Authenticated change-password form for Profile Settings / Security.
 * Uses the same backend policy and live requirement indicator as registration.
 */
export default function ChangePasswordSection() {
  const { login } = useAuth();
  const [form, setForm] = useState({ currentPassword: "", newPassword: "", confirmNewPassword: "" });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const clearMsgs = () => { setServerError(""); setSuccess(""); };

  const validate = () => {
    const e = {};
    if (!form.currentPassword) e.currentPassword = "Current password is required";
    if (!form.newPassword) e.newPassword = "New password is required";
    else if (!isPasswordValid(form.newPassword)) e.newPassword = PASSWORD_MESSAGE;
    if (!form.confirmNewPassword) e.confirmNewPassword = "Please confirm your new password";
    else if (form.newPassword !== form.confirmNewPassword) e.confirmNewPassword = "Passwords do not match";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleChange = (e) => {
    clearMsgs();
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    if (errors[e.target.name]) setErrors((prev) => ({ ...prev, [e.target.name]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    clearMsgs();
    if (!validate()) return;
    setLoading(true);
    try {
      const res = await authService.changePassword({
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
        confirmNewPassword: form.confirmNewPassword,
      });
      login(res); // keep the refreshed token from the backend response
      setForm({ currentPassword: "", newPassword: "", confirmNewPassword: "" });
      setErrors({});
      setSuccess("Password updated successfully.");
    } catch (err) {
      const serverFields = err.fieldErrors || {};
      if (Object.keys(serverFields).length) setErrors(serverFields);
      setServerError(err.message || "Could not update password. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="space-y-4 border-t border-border pt-4" aria-labelledby="change-password-heading">
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent-bg text-accent">
          <KeyRound size={20} />
        </span>
        <div>
          <h3 id="change-password-heading" className="text-base font-semibold text-text-h">Change password</h3>
          <p className="text-sm text-sub">Use a strong password that meets every requirement below.</p>
        </div>
      </div>

      {success && <Alert type="success">{success}</Alert>}
      {serverError && <Alert type="error">{serverError}</Alert>}

      <form onSubmit={handleSubmit} className="space-y-3" noValidate>
        <Input
          id="settings-current-password"
          name="currentPassword"
          type="password"
          label="Current password"
          autoComplete="current-password"
          value={form.currentPassword}
          onChange={handleChange}
          error={errors.currentPassword}
          required
        />
        <div>
          <Input
            id="settings-new-password"
            name="newPassword"
            type="password"
            label="New password"
            autoComplete="new-password"
            placeholder="8–14 chars, upper, lower, number, symbol"
            value={form.newPassword}
            onChange={handleChange}
            error={errors.newPassword}
            maxLength={14}
            required
          />
          <PasswordRequirements password={form.newPassword} id="settings-password-requirements" />
        </div>
        <Input
          id="settings-confirm-password"
          name="confirmNewPassword"
          type="password"
          label="Confirm new password"
          autoComplete="new-password"
          value={form.confirmNewPassword}
          onChange={handleChange}
          error={errors.confirmNewPassword}
          maxLength={14}
          required
        />
        <Button type="submit" loading={loading}>
          <Save size={16} /> Update password
        </Button>
      </form>
    </section>
  );
}

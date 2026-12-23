import { useState } from "react";
import { ArrowLeft, Mail } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { userService } from "../../services/userService";
import { Button } from "../common/Button";
import { Input } from "../common/Input";
import { Alert } from "../common/EmptyState";
import { OtpVerificationForm } from "../auth/OtpVerificationForm";

/**
 * Secure email-change flow from account settings:
 * enter new email -> OTP sent to NEW address -> verify -> email updated + JWT refreshed.
 */
export default function EmailChangeSection() {
  const { user, login, refreshUser } = useAuth();
  const [step, setStep] = useState("form");
  const [newEmail, setNewEmail] = useState("");
  const [emailError, setEmailError] = useState("");
  const [serverError, setServerError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const value = newEmail.trim().toLowerCase();
    if (!value) { setEmailError("New email is required"); return false; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) { setEmailError("Enter a valid email"); return false; }
    if (user?.email && value === user.email.toLowerCase()) {
      setEmailError("New email must be different from your current email");
      return false;
    }
    setEmailError("");
    return true;
  };

  const handleRequest = async (e) => {
    e.preventDefault();
    if (loading) return;
    setServerError(""); setNotice("");
    if (!validate()) return;
    setLoading(true);
    try {
      await userService.requestEmailChange(newEmail.trim().toLowerCase());
      setStep("verify");
      setNotice("");
    } catch (err) {
      setServerError(err.message || "Could not send verification code. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerified = async (data) => {
    if (data) login(data);
    await refreshUser();
    setStep("done");
    setNotice("Your email address was updated and verified.");
  };

  return (
    <div className="rounded-2xl border border-border bg-surface p-5 sm:p-6 space-y-4">
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent-bg text-accent"><Mail size={20} /></span>
        <div>
          <h3 className="text-base font-semibold text-text-h">Change email address</h3>
          <p className="text-sm text-sub">We send a 6-digit code to the new address. Your email changes only after verification.</p>
        </div>
      </div>

      {serverError && <Alert type="error">{serverError}</Alert>}
      {notice && <Alert type="success">{notice}</Alert>}

      {step === "form" && (
        <form onSubmit={handleRequest} className="space-y-3" noValidate>
          <div>
            <Input
              label="New email address"
              type="email"
              autoComplete="email"
              placeholder="new-email@example.com"
              value={newEmail}
              onChange={(e) => { setNewEmail(e.target.value); setEmailError(""); setServerError(""); }}
              maxLength={255}
            />
            {emailError && <p className="text-xs text-red-400 mt-1" role="alert">{emailError}</p>}
          </div>
          <p className="text-xs text-quiet">Current email: <strong>{user?.email}</strong></p>
          <Button type="submit" loading={loading}>Send verification code</Button>
        </form>
      )}

      {step === "verify" && (
        <div className="space-y-3">
          <p className="text-sm text-sub">
            Enter the 6-digit code sent to <strong className="text-text-h">{newEmail.trim().toLowerCase()}</strong>.
          </p>
          <OtpVerificationForm
            mode="email-change"
            email={newEmail.trim().toLowerCase()}
            onSuccess={handleVerified}
            onChangeEmail={() => { setStep("form"); setNotice(""); setServerError(""); }}
          />
          <button type="button" className="text-xs text-sub hover:text-text inline-flex items-center gap-1" onClick={() => { setStep("form"); setNotice(""); }}>
            <ArrowLeft size={13} /> Use a different email
          </button>
        </div>
      )}

      {step === "done" && (
        <div className="space-y-3">
          <p className="text-sm text-sub">Current verified email: <strong className="text-text-h">{user?.email}</strong></p>
          <Button type="button" variant="secondary" onClick={() => { setNewEmail(""); setNotice(""); setStep("form"); }}>
            Change email again
          </Button>
        </div>
      )}
    </div>
  );
}

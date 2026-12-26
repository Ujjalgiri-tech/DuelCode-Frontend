import { useEffect, useId, useRef } from "react";
import { BrandLink } from "../common/BrandLink";
import { Icon } from "../common/Icon";
import { useAuthModal } from "../../context/useAuthModal";
import { AUTH_MODAL_MODES } from "../../context/authModalConstants";
import { LoginForm } from "./LoginForm";
import { RegisterForm } from "./RegisterForm";
import { ForgotPasswordModal } from "./ForgotPasswordModal";
import { ResetPasswordModal } from "./ResetPasswordModal";
import { ForcePasswordChangeForm } from "./ForcePasswordChangeForm";
import "./AuthModal.css";

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(", ");

const COPY = {
  [AUTH_MODAL_MODES.LOGIN]: {
    title: "Welcome Back",
    subtitle: "Sign in to continue your coding journey.",
  },
  [AUTH_MODAL_MODES.REGISTER]: {
    title: "Create Your Account",
    subtitle: "Join DuelCode and improve your programming skills.",
  },
  [AUTH_MODAL_MODES.FORGOT_PASSWORD]: {
    title: "Forgot Your Password?",
    subtitle: "Enter your registered email address to receive a password reset code.",
  },
  [AUTH_MODAL_MODES.RESET_PASSWORD]: {
    title: "Verify OTP & Set New Password",
    subtitle: "Enter the reset code from your email and choose a new password.",
  },
  [AUTH_MODAL_MODES.FORCE_PASSWORD_CHANGE]: {
    title: "Set a New Password",
    subtitle: "This account must change its password before the first sign-in.",
  },
};

function focusableElements(root) {
  if (!root) return [];
  return Array.from(root.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
    (el) => !el.hasAttribute("disabled") && el.getAttribute("aria-hidden") !== "true"
  );
}

function focusFirstField(panel) {
  if (!panel) return;
  const preferred = panel.querySelector("[data-auth-autofocus]");
  const target = preferred || focusableElements(panel)[0] || panel;
  target.focus?.();
}

/**
 * Reusable centered authentication modal.
 * Rendered once at the app root; shared by Login / Register / Forgot Password.
 */
export function AuthModal() {
  const { mode, notice, modalBusy, closeAuthModal } = useAuthModal();
  const open = mode !== AUTH_MODAL_MODES.CLOSED;

  const panelRef = useRef(null);
  const restoreFocusRef = useRef(null);
  const titleId = useId();
  const subtitleId = useId();

  // Lock background scrolling while open.
  useEffect(() => {
    if (!open) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previousOverflow; };
  }, [open]);

  // Escape closes.
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        closeAuthModal();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, closeAuthModal]);

  // Remember what had focus; restore it when the modal closes.
  useEffect(() => {
    if (!open) return undefined;
    if (!restoreFocusRef.current) restoreFocusRef.current = document.activeElement;
    return undefined;
  }, [open]);

  useEffect(() => {
    if (open) return;
    const el = restoreFocusRef.current;
    restoreFocusRef.current = null;
    if (el && document.contains(el) && typeof el.focus === "function") el.focus();
  }, [open]);

  // Move focus into the modal; re-focus when switching views.
  useEffect(() => {
    if (!open) return;
    focusFirstField(panelRef.current);
  }, [open, mode]);

  if (!open) return null;

  const copy = COPY[mode] || COPY[AUTH_MODAL_MODES.LOGIN];

  // Keep Tab cycling inside the dialog.
  const onPanelKeyDown = (e) => {
    if (e.key !== "Tab") return;
    const panel = panelRef.current;
    const items = focusableElements(panel);
    if (items.length === 0) {
      e.preventDefault();
      panel?.focus();
      return;
    }
    const first = items[0];
    const last = items[items.length - 1];
    const activeEl = document.activeElement;
    if (e.shiftKey && (activeEl === first || activeEl === panel)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && activeEl === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const onOverlayClick = (e) => {
    // Clicking inside the modal never closes it; only the backdrop does.
    if (e.target === e.currentTarget && !modalBusy) closeAuthModal();
  };

  return (
    <div className="auth-modal-overlay" onClick={onOverlayClick} role="presentation">
      <div
        className="auth-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={subtitleId}
        ref={panelRef}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={onPanelKeyDown}
      >
        <button
          type="button"
          className="auth-modal__close"
          aria-label="Close dialog"
          disabled={modalBusy}
          aria-disabled={modalBusy}
          onClick={closeAuthModal}
        >
          <Icon name="x" size={18} />
        </button>

        <header className="auth-modal__header">
          <BrandLink
            className="auth-modal__logo"
            onClick={(e) => { if (modalBusy) e.preventDefault(); else closeAuthModal?.(); }}
          />
          <span className="auth-modal__eyebrow">DuelCode Arena</span>
          <h2 className="auth-modal__title" id={titleId}>
            {copy.title}
          </h2>
          <p className="auth-modal__subtitle" id={subtitleId}>
            {copy.subtitle}
          </p>
          <div className="auth-modal__chips" aria-hidden="true">
            <span>Practice</span>
            <span>Compete</span>
            <span>Track progress</span>
          </div>
        </header>

        <div className="auth-modal__body">
          {notice && mode === AUTH_MODAL_MODES.LOGIN && (
            <div className="auth-modal__notice" role="status">{notice}</div>
          )}
          {mode === AUTH_MODAL_MODES.LOGIN && <LoginForm key="login" />}
          {mode === AUTH_MODAL_MODES.REGISTER && <RegisterForm key="register" />}
          {mode === AUTH_MODAL_MODES.FORGOT_PASSWORD && <ForgotPasswordModal key="forgot-password" />}
          {mode === AUTH_MODAL_MODES.RESET_PASSWORD && <ResetPasswordModal key="reset-password" />}
          {mode === AUTH_MODAL_MODES.FORCE_PASSWORD_CHANGE && (
            <ForcePasswordChangeForm key="force-password-change" />
          )}
        </div>
      </div>
    </div>
  );
}

export default AuthModal;

import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";

/** Reusable, theme-aware inline error / status message. */
export function ErrorMessage({
  message,
  title,
  variant = "error",
  onDismiss,
  action,
  className = "",
  role,
}) {
  if (!message && !title) return null;
  const icons = {
    error: AlertTriangle,
    success: CheckCircle2,
    info: Info,
    warning: AlertTriangle,
  };
  const Icon = icons[variant] || AlertTriangle;
  return (
    <div
      className={`dc-message dc-message--${variant}${className ? ` ${className}` : ""}`}
      role={role || (variant === "error" ? "alert" : "status")}
    >
      <Icon size={17} aria-hidden="true" className="dc-message__icon" />
      <div className="dc-message__body">
        {title ? <strong className="dc-message__title">{title}</strong> : null}
        {message ? <span className="dc-message__text">{message}</span> : null}
        {action ? <div className="dc-message__action">{action}</div> : null}
      </div>
      {onDismiss ? (
        <button
          type="button"
          className="dc-message__close"
          onClick={onDismiss}
          aria-label="Dismiss message"
        >
          <X size={15} aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}

export default ErrorMessage;

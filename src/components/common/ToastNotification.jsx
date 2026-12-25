import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";

/** Renders the global toast stack. Mounted once by ToastProvider. */
export function ToastNotification({ toasts = [], onDismiss }) {
  if (!toasts.length) return null;
  const icons = { error: AlertTriangle, success: CheckCircle2, info: Info };
  return (
    <div className="dc-toast-stack" aria-live="polite" aria-atomic="false">
      {toasts.map((toast) => {
        const Icon = icons[toast.type] || AlertTriangle;
        return (
          <div
            key={toast.id}
            className={`dc-toast dc-toast--${toast.type || "error"}`}
            role={toast.type === "error" ? "alert" : "status"}
          >
            <Icon size={18} aria-hidden="true" className="dc-toast__icon" />
            <div className="dc-toast__body">
              {toast.title ? <strong className="dc-toast__title">{toast.title}</strong> : null}
              <span>{toast.message}</span>
            </div>
            <button
              type="button"
              className="dc-toast__close"
              onClick={() => onDismiss?.(toast.id)}
              aria-label="Dismiss notification"
            >
              <X size={15} aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

export default ToastNotification;

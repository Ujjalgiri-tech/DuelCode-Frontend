import { cn } from "../../utils/helpers";

export function EmptyState({ title, description, icon, action, className }) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-3 py-12 text-center", className)}>
      {icon && <div className="text-2xl opacity-50">{icon}</div>}
      <h3 className="text-base font-semibold text-text-h">{title}</h3>
      {description && <p className="text-sm text-text max-w-xs">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

/** Theme-aware inline alert (success/error/warn/info) used by forms and panels. */
export function Alert({ type = "info", children, className }) {
  const variant = type === "warn" ? "warning" : type;
  return (
    <div
      className={cn("dc-message", `dc-message--${variant}`, className)}
      role={variant === "error" ? "alert" : "status"}
    >
      <div className="dc-message__body">{children}</div>
    </div>
  );
}

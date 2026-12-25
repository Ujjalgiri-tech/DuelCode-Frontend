import { Spinner } from "./Spinner";

/** Reusable loading state with an optional friendly message. */
export function LoadingState({ message = "Loading...", className = "", fullPage = false }) {
  return (
    <div
      className={`dc-loading-state${fullPage ? " dc-loading-state--page" : ""}${className ? ` ${className}` : ""}`}
      role="status"
      aria-live="polite"
    >
      <Spinner size="md" />
      <span>{message}</span>
    </div>
  );
}

export default LoadingState;

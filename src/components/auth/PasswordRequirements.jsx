import { Check, Info } from "lucide-react";
import {
  getFirstPasswordError,
  PASSWORD_INITIAL_HINT,
} from "../../utils/passwordPolicy";

/**
 * One-at-a-time password feedback.
 *
 * - Empty password: shows the simple initial hint.
 * - While typing: shows only the first unmet requirement.
 * - Valid password: shows a single success line.
 */
export function PasswordRequirements({ password, id = "password-requirements" }) {
  const pw = String(password || "");
  const firstError = getFirstPasswordError(pw);
  const complete = pw.length > 0 && !firstError;
  const message = !pw ? PASSWORD_INITIAL_HINT : complete ? "Password meets all requirements." : firstError;

  return (
    <div
      className={`password-rules password-rules--single${complete ? " is-satisfied" : ""}`}
      id={id}
      role="status"
      aria-live="polite"
    >
      <p className="password-rules__single">
        {complete ? (
          <Check size={14} aria-hidden="true" />
        ) : (
          <Info size={14} aria-hidden="true" />
        )}
        <span>{message}</span>
      </p>
    </div>
  );
}

export default PasswordRequirements;

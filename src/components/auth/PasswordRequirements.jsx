import { Check, X } from "lucide-react";
import { getPasswordChecks, PASSWORD_MESSAGE } from "../../utils/passwordPolicy";

/**
 * Live password requirement checklist. Each row updates as the user types so
 * the frontend never marks a password valid when the backend would reject it.
 */
export function PasswordRequirements({ password, id = "password-requirements", showMessage = true }) {
  const checks = getPasswordChecks(password);
  return (
    <div className="password-rules" id={id} aria-live="polite">
      {showMessage && <p className="password-rules__hint">{PASSWORD_MESSAGE}</p>}
      <ul className="password-rules__list">
        {checks.map((check) => (
          <li
            key={check.key}
            className={`password-rules__item${check.satisfied ? " is-satisfied" : ""}`}
            data-rule={check.key}
            data-satisfied={check.satisfied ? "true" : "false"}
          >
            {check.satisfied ? (
              <Check size={13} aria-hidden="true" />
            ) : (
              <X size={13} aria-hidden="true" />
            )}
            <span>
              {check.label}
              <span className="sr-only">{check.satisfied ? " — satisfied" : " — not satisfied yet"}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default PasswordRequirements;

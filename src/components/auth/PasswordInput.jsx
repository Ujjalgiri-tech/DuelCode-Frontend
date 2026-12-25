import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

/**
 * Password field with show/hide toggle. The toggle button never submits.
 */
export function PasswordInput({
  id,
  name,
  label = "Password",
  value,
  onChange,
  error,
  autoComplete,
  placeholder,
  required,
  autoFocus,
  maxLength,
}) {
  const [visible, setVisible] = useState(false);
  const errorId = `${id}-error`;
  const labelLower = label.toLowerCase();

  return (
    <div className="auth-modal__field">
      <label className="auth-modal__label" htmlFor={id}>
        {label}
      </label>
      <div className="auth-modal__password">
        <input
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          value={value ?? ""}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
          autoComplete={autoComplete}
          maxLength={maxLength}
          className={`auth-modal__input auth-modal__input--password${error ? " auth-modal__input--error" : ""}`}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          data-auth-autofocus={autoFocus ? "true" : undefined}
        />
        <button
          type="button"
          className="auth-modal__password-toggle"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? `Hide ${labelLower}` : `Show ${labelLower}`}
          aria-pressed={visible}
          tabIndex={0}
        >
          {visible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
        </button>
      </div>
      {error && (
        <p className="auth-modal__field-error dc-field-error" id={errorId} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export default PasswordInput;

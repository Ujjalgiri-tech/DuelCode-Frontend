/**
 * Shared accessible form field for the auth modal.
 */
export function Field({
  id,
  name,
  label,
  type = "text",
  value,
  onChange,
  error,
  autoComplete,
  placeholder,
  required,
  autoFocus,
  maxLength,
}) {
  const errorId = `${id}-error`;
  return (
    <div className="auth-modal__field">
      <label className="auth-modal__label" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        value={value ?? ""}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        autoComplete={autoComplete}
        maxLength={maxLength}
        className={`auth-modal__input${error ? " auth-modal__input--error" : ""}`}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        data-auth-autofocus={autoFocus ? "true" : undefined}
      />
      {error && (
        <p className="auth-modal__field-error dc-field-error" id={errorId} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export default Field;

/** Validation message displayed beside the field it belongs to. */
export function FieldError({ id, children, className = "" }) {
  if (!children) return null;
  return (
    <p
      id={id}
      className={`auth-modal__field-error dc-field-error${className ? ` ${className}` : ""}`}
      role="alert"
    >
      {children}
    </p>
  );
}

export default FieldError;

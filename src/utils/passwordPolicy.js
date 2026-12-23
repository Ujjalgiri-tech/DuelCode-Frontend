/**
 * DuelCode password policy (must match the backend PasswordPolicy).
 * 8–14 characters with at least one uppercase, one lowercase, one number
 * and one special character from @ / $ ! & *.
 */
export const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@\/$!&*])[A-Za-z\d@\/$!&*]{8,14}$/;

export const PASSWORD_MESSAGE =
  "Password must be 8–14 characters and contain at least one uppercase letter, one lowercase letter, one number, and one special character (@, /, $, !, &, *).";

export const PASSWORD_RULES = [
  { key: "length", label: "8–14 characters", test: (pw) => pw.length >= 8 && pw.length <= 14 },
  { key: "uppercase", label: "One uppercase letter", test: (pw) => /[A-Z]/.test(pw) },
  { key: "lowercase", label: "One lowercase letter", test: (pw) => /[a-z]/.test(pw) },
  { key: "number", label: "One number", test: (pw) => /\d/.test(pw) },
  { key: "special", label: "One special character (@, /, $, !, &, *)", test: (pw) => /[@\/$!&*]/.test(pw) },
];

export function getPasswordChecks(password) {
  const pw = String(password || "");
  return PASSWORD_RULES.map((rule) => ({
    key: rule.key,
    label: rule.label,
    satisfied: pw.length > 0 && rule.test(pw),
  }));
}

export function isPasswordValid(password) {
  return PASSWORD_REGEX.test(String(password || ""));
}

export default PASSWORD_REGEX;

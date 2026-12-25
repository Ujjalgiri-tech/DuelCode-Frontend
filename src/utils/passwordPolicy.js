/**
 * DuelCode password policy (must match the backend PasswordPolicy).
 * 8–14 characters with at least one uppercase, one lowercase, one number
 * and one special character from @ / $ ! & *.
 *
 * Feedback is shown one unmet requirement at a time, in a fixed order.
 */
export const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@\/$!&*])[A-Za-z\d@\/$!&*]{8,14}$/;

export const PASSWORD_INITIAL_HINT = "Password must be at least 8 characters.";

export const PASSWORD_RULE_MESSAGES = {
  minLength: "Your password must contain at least 8 characters.",
  maxLength: "Your password cannot exceed 14 characters.",
  uppercase: "Add at least one uppercase letter (A–Z).",
  lowercase: "Add at least one lowercase letter (a–z).",
  number: "Add at least one number (0–9).",
  special: "Add at least one special character, such as @, /, $, !, & or *.",
};

export const PASSWORD_MESSAGE = PASSWORD_RULE_MESSAGES.minLength;

export const PASSWORD_RULES = [
  { key: "minLength", label: "At least 8 characters", test: (pw) => pw.length >= 8 },
  { key: "maxLength", label: "No more than 14 characters", test: (pw) => pw.length <= 14 },
  { key: "uppercase", label: "One uppercase letter (A–Z)", test: (pw) => /[A-Z]/.test(pw) },
  { key: "lowercase", label: "One lowercase letter (a–z)", test: (pw) => /[a-z]/.test(pw) },
  { key: "number", label: "One number (0–9)", test: (pw) => /\d/.test(pw) },
  { key: "special", label: "One special character (@, /, $, !, &, *)", test: (pw) => /[@\/$!&*]/.test(pw) },
];

/** Ordered rules — the first rule that fails wins. */
const ORDERED_RULES = [
  { key: "minLength", test: (pw) => pw.length >= 8 },
  { key: "maxLength", test: (pw) => pw.length <= 14 },
  { key: "uppercase", test: (pw) => /[A-Z]/.test(pw) },
  { key: "lowercase", test: (pw) => /[a-z]/.test(pw) },
  { key: "number", test: (pw) => /\d/.test(pw) },
  { key: "special", test: (pw) => /[@\/$!&*]/.test(pw) },
];

/** Returns the first unmet requirement message, or null when the password is valid. */
export function getFirstPasswordError(password) {
  const pw = String(password || "");
  for (const rule of ORDERED_RULES) {
    if (!rule.test(pw)) return PASSWORD_RULE_MESSAGES[rule.key];
  }
  return null;
}

/** Returns the key of the first unmet requirement, or null when valid. */
export function getFirstUnmetPasswordRule(password) {
  const pw = String(password || "");
  for (const rule of ORDERED_RULES) {
    if (!rule.test(pw)) return rule.key;
  }
  return null;
}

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

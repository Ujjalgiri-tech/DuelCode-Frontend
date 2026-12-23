/** Shared frontend validation rules that match the backend validators. */

export const USERNAME_REGEX = /^[A-Za-z]{1,10}$/;
export const USERNAME_MESSAGE =
  "Username must be 1–10 letters only (no numbers, spaces or special characters)";

export const FULL_NAME_REGEX = /^[\p{L}][\p{L} .'-]*$/u;
export const FULL_NAME_MESSAGE =
  "Full name must contain letters only (spaces, apostrophes, hyphens and dots are allowed)";

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidUsername(value) {
  return USERNAME_REGEX.test(String(value || "").trim());
}

export function isValidFullName(value) {
  const name = String(value || "").trim();
  return name.length > 0 && name.length <= 200 && FULL_NAME_REGEX.test(name);
}

export function isValidEmail(value) {
  const email = String(value || "").trim();
  return email.length > 0 && email.length <= 254 && EMAIL_REGEX.test(email);
}

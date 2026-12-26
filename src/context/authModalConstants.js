/**
 * Shared constants for the auth modal (kept out of component files so
 * Fast Refresh only reloads components).
 */

export const AUTH_MODAL_MODES = {
  CLOSED: "closed",
  LOGIN: "login",
  REGISTER: "register",
  FORGOT_PASSWORD: "forgot-password",
  RESET_PASSWORD: "reset-password",
  FORCE_PASSWORD_CHANGE: "force-password-change",
};

export default AUTH_MODAL_MODES;

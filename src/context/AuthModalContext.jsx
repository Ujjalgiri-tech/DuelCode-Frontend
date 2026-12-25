import { useCallback, useMemo, useState } from "react";
import { AUTH_MODAL_MODES } from "./authModalConstants";
import { AuthModalContext } from "./authModalContextInstance";

/**
 * Central state for the reusable authentication modal.
 *
 * Modes:
 *   - "closed"
 *   - "login"
 *   - "register"
 *   - "forgot-password"
 *   - "force-password-change" (mustChangePassword accounts, pre-login)
 *
 * Opening any view never navigates; it only switches which form is
 * rendered inside the same centered modal.
 */

export function AuthModalProvider({ children }) {
  const [mode, setMode] = useState(AUTH_MODAL_MODES.CLOSED);
  const [forceChangeIdentifier, setForceChangeIdentifier] = useState("");
  const [notice, setNotice] = useState("");

  const openLogin = useCallback((options) => {
    const text = typeof options === "string" ? options : options?.notice || "";
    setNotice(text);
    setMode(AUTH_MODAL_MODES.LOGIN);
  }, []);
  const openRegister = useCallback(() => {
    setNotice("");
    setMode(AUTH_MODAL_MODES.REGISTER);
  }, []);
  const openForgotPassword = useCallback(() => {
    setNotice("");
    setMode(AUTH_MODAL_MODES.FORGOT_PASSWORD);
  }, []);
  const openForcePasswordChange = useCallback((identifier = "") => {
    setForceChangeIdentifier(identifier);
    setMode(AUTH_MODAL_MODES.FORCE_PASSWORD_CHANGE);
  }, []);
  const closeAuthModal = useCallback(() => {
    setMode(AUTH_MODAL_MODES.CLOSED);
    setNotice("");
  }, []);

  const value = useMemo(
    () => ({
      mode,
      isOpen: mode !== AUTH_MODAL_MODES.CLOSED,
      forceChangeIdentifier,
      notice,
      openLogin,
      openRegister,
      openForgotPassword,
      openForcePasswordChange,
      closeAuthModal,
      // Aliases for switching inside the modal; they keep it open.
      switchToLogin: openLogin,
      switchToRegister: openRegister,
      switchToForcePasswordChange: openForcePasswordChange,
    }),
    [mode, forceChangeIdentifier, notice, openLogin, openRegister, openForgotPassword, openForcePasswordChange, closeAuthModal]
  );

  return <AuthModalContext.Provider value={value}>{children}</AuthModalContext.Provider>;
}

export default AuthModalProvider;

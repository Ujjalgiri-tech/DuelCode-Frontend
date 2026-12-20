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

  const openLogin = useCallback(() => setMode(AUTH_MODAL_MODES.LOGIN), []);
  const openRegister = useCallback(() => setMode(AUTH_MODAL_MODES.REGISTER), []);
  const openForgotPassword = useCallback(() => setMode(AUTH_MODAL_MODES.FORGOT_PASSWORD), []);
  const openForcePasswordChange = useCallback((identifier = "") => {
    setForceChangeIdentifier(identifier);
    setMode(AUTH_MODAL_MODES.FORCE_PASSWORD_CHANGE);
  }, []);
  const closeAuthModal = useCallback(() => setMode(AUTH_MODAL_MODES.CLOSED), []);

  const value = useMemo(
    () => ({
      mode,
      isOpen: mode !== AUTH_MODAL_MODES.CLOSED,
      forceChangeIdentifier,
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
    [mode, forceChangeIdentifier, openLogin, openRegister, openForgotPassword, openForcePasswordChange, closeAuthModal]
  );

  return <AuthModalContext.Provider value={value}>{children}</AuthModalContext.Provider>;
}

export default AuthModalProvider;

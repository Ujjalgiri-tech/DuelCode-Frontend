import { useCallback, useMemo, useState } from "react";
import { AUTH_MODAL_MODES } from "./authModalConstants";
import { AuthModalContext } from "./authModalContextInstance";

/**
 * Central state for the reusable authentication modals.
 *
 * Modes:
 *   - "closed"
 *   - "login"
 *   - "register"
 *   - "forgot-password"       (ForgotPasswordModal: email + send OTP)
 *   - "reset-password"        (ResetPasswordModal: OTP + new password)
 *   - "force-password-change" (mustChangePassword accounts, pre-login)
 *
 * resetFlow carries the verified email / latest delivery metadata between the
 * two reset modals. modalBusy blocks Escape, backdrop and close while a request
 * is being processed so the user cannot lose in-flight state.
 */

export function AuthModalProvider({ children }) {
  const [mode, setMode] = useState(AUTH_MODAL_MODES.CLOSED);
  const [forceChangeIdentifier, setForceChangeIdentifier] = useState("");
  const [notice, setNotice] = useState("");
  const [resetFlow, setResetFlowState] = useState(null);
  const [modalBusy, setModalBusy] = useState(false);

  const openLogin = useCallback((options) => {
    const text = typeof options === "string" ? options : options?.notice || "";
    setNotice(text);
    setResetFlowState(null);
    setModalBusy(false);
    setMode(AUTH_MODAL_MODES.LOGIN);
  }, []);

  const openRegister = useCallback(() => {
    setNotice("");
    setResetFlowState(null);
    setModalBusy(false);
    setMode(AUTH_MODAL_MODES.REGISTER);
  }, []);

  // Keeps the email when moving from ResetPasswordModal back to change email.
  const openForgotPassword = useCallback((options) => {
    setNotice("");
    if (options && typeof options === "object" && options.email) {
      setResetFlowState((prev) => ({
        ...(prev || {}),
        email: String(options.email).trim().toLowerCase(),
      }));
    }
    setModalBusy(false);
    setMode(AUTH_MODAL_MODES.FORGOT_PASSWORD);
  }, []);

  const openResetPassword = useCallback((flow = {}) => {
    setNotice("");
    setResetFlowState((prev) => ({
      ...(prev || {}),
      ...flow,
      email: String(flow.email || prev?.email || "").trim().toLowerCase(),
    }));
    setModalBusy(false);
    setMode(AUTH_MODAL_MODES.RESET_PASSWORD);
  }, []);

  const openForcePasswordChange = useCallback((identifier = "") => {
    setForceChangeIdentifier(identifier);
    setNotice("");
    setResetFlowState(null);
    setModalBusy(false);
    setMode(AUTH_MODAL_MODES.FORCE_PASSWORD_CHANGE);
  }, []);

  const closeAuthModal = useCallback(() => {
    // Never close while a reset request is still processing.
    if (modalBusy) return;
    setMode(AUTH_MODAL_MODES.CLOSED);
    setNotice("");
    setResetFlowState(null);
    setModalBusy(false);
  }, [modalBusy]);

  const value = useMemo(
    () => ({
      mode,
      isOpen: mode !== AUTH_MODAL_MODES.CLOSED,
      forceChangeIdentifier,
      notice,
      resetFlow,
      modalBusy,
      setModalBusy,
      openLogin,
      openRegister,
      openForgotPassword,
      openResetPassword,
      openForcePasswordChange,
      closeAuthModal,
      // Aliases for switching inside the modal; they keep it open.
      switchToLogin: openLogin,
      switchToRegister: openRegister,
      switchToForcePasswordChange: openForcePasswordChange,
    }),
    [mode, forceChangeIdentifier, notice, resetFlow, modalBusy, openLogin, openRegister,
      openForgotPassword, openResetPassword, openForcePasswordChange, closeAuthModal]
  );

  return <AuthModalContext.Provider value={value}>{children}</AuthModalContext.Provider>;
}

export default AuthModalProvider;

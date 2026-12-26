import { useCallback, useEffect, useRef, useState } from "react";
import { authService } from "../../services/authService";

const DEFAULT_COOLDOWN_SECONDS = 60;
const FALLBACK_EXPIRES_SECONDS = 300;
const MAX_POLL_ATTEMPTS = 30;
const POLL_INTERVAL_MS = 1500;

/**
 * Shared OTP delivery state for the forgot/reset modals.
 *
 * The backend answers immediately with ACCEPTED (plus an opaque requestId)
 * when async email delivery is queued, then PROCESSING, SENT or FAILED.
 * This hook polls the delivery endpoint until a terminal state is reached.
 * A null requestId means the backend returned a generic anti-enumeration
 * response (unknown email or cooldown); no polling is needed.
 */
export function useOtpDelivery(initialCountdown = 0) {
  const [delivery, setDelivery] = useState(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [countdown, setCountdown] = useState(() => Math.max(0, Math.ceil(Number(initialCountdown) || 0)));
  const pollTimerRef = useRef(null);
  const pollAttemptsRef = useRef(0);
  const aliveRef = useRef(true);
  const sendingRef = useRef(false);

  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
      clearTimeout(pollTimerRef.current);
      pollTimerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (countdown <= 0) return undefined;
    const id = setTimeout(() => setCountdown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(id);
  }, [countdown]);

  const stopPolling = useCallback(() => {
    clearTimeout(pollTimerRef.current);
    pollTimerRef.current = null;
    pollAttemptsRef.current = 0;
  }, []);

  const startPolling = useCallback((requestId) => {
    stopPolling();
    const tick = async () => {
      if (!aliveRef.current) return;
      pollAttemptsRef.current += 1;
      try {
        const next = await authService.otpDeliveryStatus(requestId);
        if (!aliveRef.current) return;
        if (next && (next.status === "SENT" || next.status === "FAILED")) {
          setDelivery(next);
          stopPolling();
          return;
        }
        if (next) setDelivery((prev) => ({ ...(prev || {}), ...next }));
        if (pollAttemptsRef.current >= MAX_POLL_ATTEMPTS) {
          setDelivery((prev) => prev ? {
            ...prev,
            status: "FAILED",
            errorCode: "DELIVERY_TIMEOUT",
            message: "Email delivery is taking longer than expected. Please check your inbox or request a new code shortly.",
          } : prev);
          stopPolling();
          return;
        }
        pollTimerRef.current = setTimeout(tick, POLL_INTERVAL_MS);
      } catch (err) {
        if (!aliveRef.current) return;
        if (err?.status === 404 && pollAttemptsRef.current < 3) {
          pollTimerRef.current = setTimeout(tick, 1200);
          return;
        }
        setError(err?.message || "Could not check email delivery status. Please try again.");
        setDelivery((prev) => prev ? {
          ...prev,
          status: "FAILED",
          message: "We couldn't confirm email delivery. Please try again.",
        } : prev);
        stopPolling();
      }
    };
    pollTimerRef.current = setTimeout(tick, 800);
  }, [stopPolling]);

  const applyDelivery = useCallback((d) => {
    const next = d || {
      requestId: null,
      status: "ACCEPTED",
      message: "If an account exists for this email, a reset code will be sent. Check your inbox and spam folder.",
      retryAfterSeconds: DEFAULT_COOLDOWN_SECONDS,
      expiresInSeconds: FALLBACK_EXPIRES_SECONDS,
    };
    setDelivery(next);
    const retry = Number(next.retryAfterSeconds);
    setCountdown(Number.isFinite(retry) && retry > 0 ? Math.ceil(retry) : DEFAULT_COOLDOWN_SECONDS);
    if (next.requestId && (next.status === "ACCEPTED" || next.status === "PROCESSING")) {
      startPolling(next.requestId);
    }
  }, [startPolling]);

  const send = useCallback(async (requestFn) => {
    if (sendingRef.current) return null;
    sendingRef.current = true;
    setSending(true);
    setError("");
    stopPolling();
    setDelivery(null);
    try {
      const d = await requestFn();
      applyDelivery(d);
      return d;
    } catch (err) {
      setError(err?.message || "Could not send the reset code. Please try again.");
      return null;
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  }, [applyDelivery, stopPolling]);

  const requestForgot = useCallback(
    (email) => send(() => authService.forgotPassword({ email })),
    [send]
  );

  const resendEmail = useCallback(
    (email) => send(() => authService.resendOtp({ email, purpose: "PASSWORD_RESET" })),
    [send]
  );

  const awaitingDelivery = !!delivery?.requestId
    && (delivery.status === "ACCEPTED" || delivery.status === "PROCESSING");
  const pending = sending || awaitingDelivery;

  return {
    delivery,
    sending,
    pending,
    error,
    setError,
    countdown,
    requestForgot,
    resendEmail,
    stopPolling,
  };
}

export default useOtpDelivery;

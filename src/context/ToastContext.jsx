import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { ToastNotification } from "../components/common/ToastNotification";

const ToastContext = createContext(null);

/**
 * Global, deduplicated toast notifications.
 * Use for general errors/success that do not belong beside a form field.
 * Form validation stays inline and should not also push a toast.
 */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());
  const idRef = useRef(0);

  const dismiss = useCallback((id) => {
    setToasts((list) => list.filter((t) => t.id !== id));
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
  }, []);

  const push = useCallback((message, options = {}) => {
    const text = String(message || "").trim();
    if (!text) return null;
    const type = options.type || "error";
    let createdId = null;
    setToasts((list) => {
      // Avoid duplicate visible notifications with the same type + message.
      if (list.some((t) => t.message === text && t.type === type)) return list;
      const id = ++idRef.current;
      createdId = id;
      const next = [...list, { id, message: text, type, title: options.title }];
      return next.slice(-4);
    });
    const duration = options.duration ?? (type === "error" ? 5500 : 3500);
    if (createdId) {
      const timer = setTimeout(() => {
        setToasts((list) => list.filter((t) => t.id !== createdId));
        timersRef.current.delete(createdId);
      }, duration);
      timersRef.current.set(createdId, timer);
    }
    return createdId;
  }, []);

  const value = useMemo(
    () => ({
      toasts,
      push,
      dismiss,
      error: (msg, opts) => push(msg, { ...opts, type: "error" }),
      success: (msg, opts) => push(msg, { ...opts, type: "success" }),
      info: (msg, opts) => push(msg, { ...opts, type: "info" }),
    }),
    [toasts, push, dismiss]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastNotification toasts={toasts} onDismiss={dismiss} />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    // Safe no-op fallback for components rendered outside the provider (tests).
    return {
      toasts: [],
      push: () => null,
      dismiss: () => {},
      error: () => null,
      success: () => null,
      info: () => null,
    };
  }
  return ctx;
}

export default ToastContext;

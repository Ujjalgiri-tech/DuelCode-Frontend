import { useEffect, useId, useRef, useState } from "react";
import { LogOut, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { Spinner } from "./Spinner";
import { clearExplicitLogout } from "../../services/returnRoute";

/**
 * Single reusable logout confirmation used by user and admin interfaces.
 * Cancel keeps the session and page; Logout clears session state and
 * redirects to the public landing page ("/"), never to a login page.
 */
export function LogoutPopup({ open, onClose }) {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const titleId = useId();
  const messageId = useId();
  const cancelRef = useRef(null);
  const loadingRef = useRef(false);

  useEffect(() => {
    if (!open) {
      loadingRef.current = false;
      setLoading(false);
      return undefined;
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e) => {
      if (e.key === "Escape" && !loadingRef.current) {
        e.preventDefault();
        onClose?.();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    cancelRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const handleCancel = () => {
    if (loadingRef.current) return;
    onClose?.();
  };

  const handleConfirm = async () => {
    if (loadingRef.current) return;
    loadingRef.current = true;
    setLoading(true);
    try {
      await logout();
    } catch {
      /* logout is best-effort server-side; local state is still cleared */
    } finally {
      loadingRef.current = false;
      setLoading(false);
      onClose?.();
      navigate("/", { replace: true });
      setTimeout(clearExplicitLogout, 0);
    }
  };

  return (
    <div
      className="logout-popup-overlay"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) handleCancel();
      }}
    >
      <div
        className="logout-popup"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={messageId}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="logout-popup__close"
          onClick={handleCancel}
          aria-label="Close logout dialog"
          disabled={loading}
        >
          <X size={18} aria-hidden="true" />
        </button>
        <div className="logout-popup__icon" aria-hidden="true">
          <LogOut size={22} />
        </div>
        <h2 id={titleId} className="logout-popup__title">Logout</h2>
        <p id={messageId} className="logout-popup__message">Are you sure you want to log out?</p>
        <div className="logout-popup__actions">
          <button
            type="button"
            ref={cancelRef}
            className="btn secondary logout-popup__cancel"
            onClick={handleCancel}
            disabled={loading}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn primary logout-popup__confirm"
            onClick={handleConfirm}
            disabled={loading}
            aria-busy={loading}
          >
            {loading ? <Spinner size="sm" /> : <LogOut size={16} aria-hidden="true" />}
            Logout
          </button>
        </div>
      </div>
    </div>
  );
}

export default LogoutPopup;

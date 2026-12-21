import React, { useState } from "react";
import { Icon } from "../common/Icon";

/** Inline success modal component used after OTP verification. */
function SuccessModal({ isOpen, onClose, title, subtitle }) {
  if (!isOpen) return null;

  return (
    <div className="success-modal-overlay" onClick={onClose}>
      <div className="success-modal">
        <button type="button" className="success-modal-close" onClick={onClose}>
          <Icon name="x" size={20} />
        </button>
        <div className="success-modal-icon">
          <Icon name="check-circle" size={48} />
        </div>
        <h2 className="success-modal-title">{title}</h2>
        <p className="success-modal-subtitle">{subtitle}</p>
        <button
          type="button"
          className="success-modal-button"
          onClick={onClose}
        >
          Got it
        </button>
      </div>
    </div>
  );
}

/** Hook that provides open/close state and state for the success modal. */
export function useSuccessModal() {
  const [isOpen, setIsOpen] = useState(false);

  const open = (title, subtitle) => {
    setIsOpen(true);
  };

  const close = () => {
    setIsOpen(false);
  };

  return [isOpen, open, close, SuccessModal];
}
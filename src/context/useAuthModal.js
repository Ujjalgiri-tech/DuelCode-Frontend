import { useContext } from "react";
import { AuthModalContext } from "./authModalContextInstance";

export function useAuthModal() {
  const ctx = useContext(AuthModalContext);
  if (!ctx) throw new Error("useAuthModal must be used within an AuthModalProvider");
  return ctx;
}

/** Optional variant for reusable pages tested without the modal provider. */
export function useOptionalAuthModal() {
  return useContext(AuthModalContext);
}

export default useAuthModal;

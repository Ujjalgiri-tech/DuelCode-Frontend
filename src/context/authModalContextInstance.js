import { createContext } from "react";

/** Shared context instance (kept separate for Fast Refresh + hook sharing). */
export const AuthModalContext = createContext(null);

export default AuthModalContext;

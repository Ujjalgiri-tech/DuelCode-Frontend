/**
 * Return-route preservation for guarded pages.
 * Stored per browser tab (sessionStorage) so a page refresh keeps the target
 * while it never leaks to other tabs. Only same-origin relative paths are kept.
 */
export const RETURN_ROUTE_KEY = "duelcode_return_to";

export function isSafeInternalRoute(route) {
  return (
    typeof route === "string" &&
    route.startsWith("/") &&
    !route.startsWith("//") &&
    !route.startsWith("/auth") &&
    !route.includes("\\") &&
    !/[\s\r\n]/.test(route)
  );
}

export function saveReturnRoute(route) {
  if (typeof sessionStorage === "undefined") return;
  if (!isSafeInternalRoute(route)) return;
  try {
    sessionStorage.setItem(RETURN_ROUTE_KEY, route);
  } catch {
    /* storage unavailable */
  }
}

export function getReturnRoute() {
  if (typeof sessionStorage === "undefined") return null;
  try {
    const route = sessionStorage.getItem(RETURN_ROUTE_KEY);
    return isSafeInternalRoute(route) ? route : null;
  } catch {
    return null;
  }
}

export function clearReturnRoute() {
  if (typeof sessionStorage === "undefined") return;
  try {
    sessionStorage.removeItem(RETURN_ROUTE_KEY);
  } catch {
    /* ignore */
  }
}

/** Consume the saved destination, validating it against the signed-in user. */
export function consumeReturnRoute(user, roles = []) {
  const route = getReturnRoute();
  clearReturnRoute();
  if (!route) return null;

  // /home/:username/... belongs to that account only. Never trust the URL
  // username as identity: it must match the authenticated account.
  const homeMatch = route.match(/^\/home\/([^/?#]+)/);
  if (homeMatch) {
    const requested = decodeURIComponent(homeMatch[1]).toLowerCase();
    const actual = String(user?.username || "").toLowerCase();
    if (!actual || requested !== actual) return null;
  }

  // Admin destinations are allowed as a return target; AdminRoute still blocks
  // non-admin accounts with an access-denied screen and never renders data.
  return route;
}

export default { RETURN_ROUTE_KEY, saveReturnRoute, getReturnRoute, clearReturnRoute, consumeReturnRoute, isSafeInternalRoute };

export const EXPLICIT_LOGOUT_KEY = "duelcode_explicit_logout";

/** Marks an intentional logout so route guards do not open the login modal. */
export function markExplicitLogout() {
  try { sessionStorage.setItem(EXPLICIT_LOGOUT_KEY, "1"); } catch { /* ignore */ }
}

export function consumeExplicitLogout() {
  try {
    const set = sessionStorage.getItem(EXPLICIT_LOGOUT_KEY) === "1";
    if (set) sessionStorage.removeItem(EXPLICIT_LOGOUT_KEY);
    return set;
  } catch {
    return false;
  }
}

export function clearExplicitLogout() {
  try { sessionStorage.removeItem(EXPLICIT_LOGOUT_KEY); } catch { /* ignore */ }
}

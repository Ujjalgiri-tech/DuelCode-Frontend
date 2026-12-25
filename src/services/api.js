import axios from "axios";

/**
 * Centralized HTTP client for the DuelCode Spring Boot backend.
 *
 * - Base URL from VITE_API_URL (default http://localhost:8080)
 * - Bearer token (app JWT issued by backend; never Google/Judge0 tokens)
 * - Backend envelope: ApiResponse { success, status, message, data, timestamp }
 * - Normalized errors: { message, status, payload, fieldErrors, networkError }
 */

export const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8080";

export const TOKEN_KEY = "duelcode_token";
export const USER_KEY = "duelcode_user";
export const REMEMBER_KEY = "duelcode_remember";

const http = axios.create({
  baseURL: API_BASE,
  timeout: 30000,
  headers: { "Content-Type": "application/json" },
});

// ---------- session persistence ----------

export function getRemember() {
  if (typeof localStorage === "undefined") return true;
  return localStorage.getItem(REMEMBER_KEY) !== "false";
}

/** Remember-me preference: true keeps the session in localStorage, false in sessionStorage. */
export function setRemember(remember) {
  if (typeof localStorage === "undefined") return;
  localStorage.setItem(REMEMBER_KEY, remember ? "true" : "false");
}

export function getToken() {
  if (typeof sessionStorage !== "undefined") {
    const sessionToken = sessionStorage.getItem(TOKEN_KEY);
    if (sessionToken) return sessionToken;
  }
  if (typeof localStorage === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (typeof localStorage === "undefined") return;
  if (typeof sessionStorage !== "undefined") sessionStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(TOKEN_KEY);
  if (!token) return;
  const remember = getRemember();
  if (remember && typeof localStorage !== "undefined") {
    localStorage.setItem(TOKEN_KEY, token);
  } else if (typeof sessionStorage !== "undefined") {
    sessionStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.setItem(TOKEN_KEY, token);
  }
}

export function getUser() {
  if (typeof localStorage === "undefined") return null;
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setUser(user) {
  if (typeof localStorage === "undefined") return;
  if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
  else localStorage.removeItem(USER_KEY);
}

export function clearAuth() {
  setToken(null);
  setUser(null);
  if (typeof sessionStorage !== "undefined") sessionStorage.removeItem(USER_KEY);
}

/** Clear leftover user-scoped caches on explicit logout. */
export function clearUserCaches() {
  clearAuth();
  if (typeof sessionStorage !== "undefined") {
    try {
      sessionStorage.removeItem("duelcode_return_to");
      Object.keys(sessionStorage)
        .filter((key) => key.startsWith("duelcode_cache") || key.startsWith("duelcode_user_"))
        .forEach((key) => sessionStorage.removeItem(key));
    } catch { /* ignore */ }
  }
  if (typeof localStorage !== "undefined") {
    try {
      Object.keys(localStorage)
        .filter((key) => key.startsWith("duelcode_cache") || key.startsWith("duelcode_user_"))
        .forEach((key) => localStorage.removeItem(key));
    } catch { /* ignore */ }
  }
}

/** Friendly fallback messages by HTTP status (never expose technical internals). */
export const FRIENDLY_STATUS_MESSAGES = {
  400: "Please check the information you entered and try again.",
  401: "Please log in to continue.",
  403: "You don't have permission to access this page.",
  404: "We couldn't find what you're looking for.",
  409: "This account or information already exists.",
  422: "We couldn't complete that request. Please check your details and try again.",
  429: "Too many requests. Please wait a moment and try again.",
  500: "Something went wrong on our side. Please try again.",
  502: "The service is temporarily unavailable. Please try again.",
  503: "The service is temporarily unavailable. Please try again.",
};

/** True when a string looks like a raw technical/backend detail that users must not see. */
export function looksTechnical(message) {
  if (typeof message !== "string") return true;
  return /(Exception|java\.[a-z]|org\.springframework|jakarta\.|\bsql\b|stack ?trace|\bat\s+[\w$.]+\(|\bERROR\b|hibernate|jdbc|tomcat|nullpointer|smtp|localhost:\d+|\/api\/internal)/i.test(message);
}

/** Convert a backend/network error into a safe, user-friendly message. */
export function friendlyMessageFor(status, backendMessage) {
  const fallback = FRIENDLY_STATUS_MESSAGES[status];
  const safeBackend = typeof backendMessage === "string" && backendMessage.trim() && !looksTechnical(backendMessage)
    ? backendMessage.trim()
    : null;
  if (status >= 500) return fallback || "Something went wrong on our side. Please try again.";
  return safeBackend || fallback || "Something went wrong. Please try again.";
}

export function authHeaders() {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

// ---------- interceptors ----------

http.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  // Let the browser set the multipart boundary for FormData uploads.
  if (typeof FormData !== "undefined" && config.data instanceof FormData && config.headers) {
    if (typeof config.headers.delete === "function") config.headers.delete("Content-Type");
    else delete config.headers["Content-Type"];
  }
  return config;
});

export function normalizeError(error) {
  if (axios.isCancel?.(error)) {
    const err = new Error("Request cancelled");
    err.cancelled = true;
    return err;
  }
  if (error?.response) {
    const { status, data } = error.response;
    const body = data && typeof data === "object" ? data : null;
    const rawMessage =
      (body && (body.message || body.error)) ||
      (typeof data === "string" && data) ||
      error.response.statusText ||
      "";

    // Structured validation errors: `fieldErrors` (new envelope) or legacy `data`.
    let fieldErrors = null;
    if (body && body.fieldErrors && typeof body.fieldErrors === "object" && !Array.isArray(body.fieldErrors)) {
      fieldErrors = body.fieldErrors;
    } else if (body && body.success === false && body.data && typeof body.data === "object" && !Array.isArray(body.data)) {
      fieldErrors = body.data;
    }
    if (fieldErrors) {
      fieldErrors = Object.fromEntries(
        Object.entries(fieldErrors).filter(([, value]) => typeof value === "string" && value.trim() && !looksTechnical(value))
      );
      if (!Object.keys(fieldErrors).length) fieldErrors = null;
    }

    let message = friendlyMessageFor(status, rawMessage);
    // For field validation errors the field message is shown beside the input;
    // keep a simple general action when no safe generic message exists.
    if (!looksTechnical(rawMessage) && rawMessage && status < 500) message = rawMessage;
    const err = new Error(message);
    err.status = status;
    err.payload = body;
    err.errorCode = body?.errorCode || null;
    err.traceId = body?.traceId || null;
    err.fieldErrors = fieldErrors;
    // Keep the first field message for compatibility with older callers.
    if (fieldErrors) err.firstFieldError = Object.values(fieldErrors)[0] || null;
    return err;
  }
  if (error?.request) {
    const timedOut = error.code === "ECONNABORTED" || error.code === "ETIMEDOUT";
    const err = new Error(
      timedOut
        ? "The request took too long. Check your connection and try again."
        : "Unable to connect. Check your internet connection."
    );
    err.status = 0;
    err.networkError = true;
    err.timeout = timedOut;
    return err;
  }
  if (error instanceof Error) {
    // Never let raw technical error text reach the UI.
    if (looksTechnical(error.message)) error.message = "Something went wrong. Please try again.";
    return error;
  }
  return new Error("Something went wrong. Please try again.");
}

http.interceptors.response.use(
  (res) => res,
  (error) => {
    const status = error?.response?.status;
    const url = error?.config?.url || "";
    // Auth-flow endpoints run before/without a session: a 401 there is a
    // failed attempt (bad password, wrong OTP, forced rotation), never an
    // expired session — so it must not wipe stored credentials.
    const isAuthFlow = [
      "/api/auth/login",
      "/api/auth/register",
      "/api/auth/verify-email",
      "/api/auth/resend-otp",
      "/api/auth/request-login-otp",
      "/api/auth/verify-login-otp",
      "/api/auth/change-password-on-first-login",
      "/api/auth/refresh",
      "/api/auth/forgot-password",
      "/api/auth/reset-password",
      "/api/auth/oauth2/exchange",
    ].some((p) => url.includes(p));
    if (status === 401 && !isAuthFlow) {
      // Session expired / revoked / invalid: drop stale credentials.
      clearAuth();
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("duelcode:unauthorized"));
      }
    }
    return Promise.reject(normalizeError(error));
  }
);

// ---------- request helpers ----------

function cleanParams(params) {
  if (!params) return undefined;
  const out = {};
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") out[k] = v;
  });
  return out;
}

async function request(config) {
  const res = await http.request(config);
  return res.data;
}

export const api = {
  get(path, params) {
    return request({ method: "GET", url: path, params: cleanParams(params) });
  },
  post(path, body, params) {
    return request({ method: "POST", url: path, data: body ?? {}, params: cleanParams(params) });
  },
  postWithHeaders(path, body, headers) {
    return request({ method: "POST", url: path, data: body ?? {}, headers: headers || {} });
  },
  postForm(path, formData, onUploadProgress) {
    return request({ method: "POST", url: path, data: formData, onUploadProgress });
  },
  put(path, body, params) {
    return request({ method: "PUT", url: path, data: body ?? {}, params: cleanParams(params) });
  },
  patch(path, body, params) {
    return request({ method: "PATCH", url: path, data: body ?? {}, params: cleanParams(params) });
  },
  del(path, params) {
    return request({ method: "DELETE", url: path, params: cleanParams(params) });
  },
};

/**
 * Unwrap ApiResponse.data. Returns null when `data` is null/absent.
 * Works with raw payloads too (returns `res` when no `data` key exists).
 */
/** Resolve a backend-relative media path (for example /uploads/profile-images/x.png). */
export function mediaUrl(path) {
  if (!path) return "";
  if (/^(https?:|data:|blob:)/i.test(path)) return path;
  return `${API_BASE}${path.startsWith("/") ? path : `/${path}`}`;
}

export function unwrap(res) {
  if (res == null) return null;
  if (typeof res === "object" && "data" in res) return res.data ?? null;
  return res;
}

/** Unwrap a Spring `Page`. Returns { content, totalElements, totalPages, page, size, ... }. */
export function unwrapPage(res) {
  const data = unwrap(res);
  if (!data) return { content: [], totalElements: 0, totalPages: 0, number: 0, size: 0 };
  if (Array.isArray(data)) return { content: data, totalElements: data.length, totalPages: 1, number: 0, size: data.length };
  return { ...data, content: data.content || [] };
}

export default api;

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

function normalizeError(error) {
  if (axios.isCancel?.(error)) {
    const err = new Error("Request cancelled");
    err.cancelled = true;
    return err;
  }
  if (error?.response) {
    const { status, data } = error.response;
    const body = data && typeof data === "object" ? data : null;
    let message =
      (body && (body.message || body.error)) ||
      (typeof data === "string" && data) ||
      error.response.statusText ||
      `Request failed (${status})`;
    // Validation failures: data holds { field: message }
    let fieldErrors = null;
    if (body && body.success === false && body.data && typeof body.data === "object" && !Array.isArray(body.data)) {
      fieldErrors = body.data;
      const first = Object.values(fieldErrors)[0];
      if (!body.message || body.message === "Validation failed") message = first || message;
    }
    if (status === 429) message = body?.message || "Too many requests. Please slow down.";
    const err = new Error(message);
    err.status = status;
    err.payload = body;
    err.fieldErrors = fieldErrors;
    return err;
  }
  if (error?.request) {
    const err = new Error(
      error.code === "ECONNABORTED"
        ? "Request timed out. The server may be busy; please retry."
        : "Cannot reach the DuelCode server. Check your connection."
    );
    err.status = 0;
    err.networkError = true;
    err.timeout = error.code === "ECONNABORTED";
    return err;
  }
  return error instanceof Error ? error : new Error(String(error));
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

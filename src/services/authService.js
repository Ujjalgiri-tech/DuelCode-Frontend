import { api, setToken, setUser, clearAuth, getToken, getUser, unwrap } from "./api";

/**
 * Authentication service. Backend issues an application JWT (never Google /
 * Judge0 tokens). Google OAuth2 login happens backend-side; frontend receives
 * ?token= on /auth/callback.
 */

function persistAuth(data) {
  if (data && data.token) {
    setToken(data.token);
    if (data.user) setUser(data.user);
  }
  return data;
}

export const authService = {
  /** POST /api/auth/register {fullName,username,email,password,experienceLevel?,preferredLanguage?} */
  async register(payload) {
    const res = await api.post("/api/auth/register", payload);
    return persistAuth(unwrap(res));
  },

  /** POST /api/auth/login {identifier,password} */
  async login(payload) {
    const res = await api.post("/api/auth/login", payload);
    return persistAuth(unwrap(res));
  },

  /** POST /api/auth/logout - revokes JWT server-side; always clears local. */
  async logout() {
    try {
      await api.post("/api/auth/logout");
    } catch {
      // logout must never strand the user in a stuck session
    } finally {
      clearAuth();
    }
  },

  /** GET /api/auth/me */
  async me() {
    const res = await api.get("/api/auth/me");
    const data = unwrap(res);
    if (data) setUser(data);
    return data;
  },

  /** PUT /api/users/me {username?,fullName?,profilePicture?} */
  async updateProfile(payload) {
    const res = await api.put("/api/users/me", payload);
    const data = unwrap(res);
    if (data) {
      const prev = getUser() || {};
      setUser({ ...prev, ...data });
    }
    return data;
  },

  isAuthenticated() {
    return !!getToken();
  },

  /** URL that starts Google OAuth2 (backend Spring Security). */
  googleLoginUrl(apiBase = "") {
    return `${apiBase}/oauth2/authorization/google`;
  },
};

export { getToken };
export default authService;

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
  /** POST /api/auth/register {fullName,email,password,confirmPassword} → sends OTP, no JWT yet */
  async register(payload) {
    const res = await api.post("/api/auth/register", payload);
    return unwrap(res);
  },

  /** POST /api/auth/login {identifier,password} → requires email-verified, active account */
  async login(payload) {
    const res = await api.post("/api/auth/login", payload);
    return persistAuth(unwrap(res));
  },

  /** POST /api/auth/verify-email {email,otp} → completes registration, returns JWT */
  async verifyEmail(payload) {
    const res = await api.post("/api/auth/verify-email", payload);
    return persistAuth(unwrap(res));
  },

  /** POST /api/auth/resend-otp {email,purpose} → resends OTP */
  async resendOtp(payload) {
    const res = await api.post("/api/auth/resend-otp", payload);
    return unwrap(res);
  },

  /** POST /api/auth/request-login-otp {email} → sends login OTP */
  async requestLoginOtp(payload) {
    const res = await api.post("/api/auth/request-login-otp", payload);
    return unwrap(res);
  },

  /** POST /api/auth/verify-login-otp {email,otp} → verifies login OTP, returns JWT */
  async verifyLoginOtp(payload) {
    const res = await api.post("/api/auth/verify-login-otp", payload);
    return persistAuth(unwrap(res));
  },

  /** POST /api/auth/forgot-password {email} → returns tracked OTP delivery status */
  async forgotPassword(payload) {
    const res = await api.post("/api/auth/forgot-password", payload);
    return unwrap(res);
  },

  /** GET /api/auth/otp-delivery/{requestId} → ACCEPTED | PROCESSING | SENT | FAILED */
  async otpDeliveryStatus(requestId) {
    const res = await api.get(`/api/auth/otp-delivery/${encodeURIComponent(requestId)}`);
    return unwrap(res);
  },

  /** POST /api/auth/reset-password {email,otp,newPassword,confirmNewPassword} */
  async resetPassword(payload) {
    const res = await api.post("/api/auth/reset-password", payload);
    return unwrap(res);
  },

  /**
   * POST /api/users/me/email/verify {newEmail,otp} — verifies the code sent to
   * the new address. The backend returns a refreshed JWT + updated user.
   */
  async verifyEmailChange(payload) {
    const res = await api.post("/api/users/me/email/verify", payload);
    return persistAuth(unwrap(res));
  },

  /** POST /api/users/me/email/resend {newEmail} */
  async resendEmailChange(payload) {
    const res = await api.post("/api/users/me/email/resend", payload);
    return unwrap(res);
  },

  /**
   * POST /api/auth/oauth2/exchange {code} → exchanges the single-use OAuth2
   * handoff code for the DuelCode JWT + user profile. The JWT never appears
   * in a URL.
   */
  async exchangeOAuth2Code(code) {
    const res = await api.post("/api/auth/oauth2/exchange", { code });
    return persistAuth(unwrap(res));
  },

  /** POST /api/auth/refresh {refreshToken} → refreshes access token */
  async refresh(payload) {
    const res = await api.post("/api/auth/refresh", payload);
    return persistAuth(unwrap(res));
  },

  /** POST /api/auth/change-password {currentPassword,newPassword,confirmNewPassword} */
  async changePassword(payload) {
    const res = await api.post("/api/auth/change-password", payload);
    return persistAuth(unwrap(res));
  },

  /**
   * POST /api/auth/change-password-on-first-login
   * {identifier,currentPassword,newPassword,confirmNewPassword} — forced
   * rotation for mustChangePassword accounts (e.g. dev admin bootstrap)
   * before their first login. Public endpoint; current password required.
   */
  async changePasswordOnFirstLogin(payload) {
    const res = await api.post("/api/auth/change-password-on-first-login", payload);
    return persistAuth(unwrap(res));
  },

  /**
   * True when the backend rejected authentication because the account must
   * rotate its password first (401 + must-change message).
   */
  isPasswordChangeRequired(err) {
    return (
      err?.status === 401 &&
      /must change your password/i.test(err?.message || "")
    );
  },

  /** POST /api/auth/logout - revokes JWT server-side; always clears local. */
  async logout() {
    // Capture the token before clearing local auth so the server-side
    // revocation request can still authenticate.
    const token = getToken();
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    const request = api.postWithHeaders("/api/auth/logout", {}, headers).catch(() => {
      // logout must never strand the user in a stuck session
      return null;
    });
    clearAuth();
    return request;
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

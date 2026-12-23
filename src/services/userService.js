import { api, unwrap } from "./api";

/**
 * User profile, avatar upload, preferences and email-change requests.
 * Authenticated identity is resolved by the backend from the JWT; no user id
 * is sent by the caller.
 */
export const userService = {
  /** GET /api/users/me */
  async me() {
    return unwrap(await api.get("/api/users/me"));
  },

  /** PUT /api/users/me {username?, fullName?, phone?, address?, profilePicture?} */
  async updateProfile(payload) {
    return unwrap(await api.put("/api/users/me", payload));
  },

  /** POST /api/users/me/avatar (multipart file, max 10 MB) */
  async uploadAvatar(file, onUploadProgress) {
    const form = new FormData();
    form.append("file", file);
    return unwrap(await api.postForm("/api/users/me/avatar", form, onUploadProgress));
  },

  /** DELETE /api/users/me/avatar */
  async removeAvatar() {
    return unwrap(await api.del("/api/users/me/avatar"));
  },

  /** POST /api/users/me/email/request {newEmail} */
  async requestEmailChange(newEmail) {
    return unwrap(await api.post("/api/users/me/email/request", { newEmail }));
  },

  /** POST /api/users/me/email/resend {newEmail} */
  async resendEmailChange(newEmail) {
    return unwrap(await api.post("/api/users/me/email/resend", { newEmail }));
  },

  /** GET /api/users/{id} */
  async getById(id) {
    return unwrap(await api.get(`/api/users/${id}`));
  },

  /** GET /api/users (admin) */
  async list(params) {
    return unwrap(await api.get("/api/users", params));
  },

  /** GET /api/users/exists?email= */
  async emailExists(email) {
    return unwrap(await api.get("/api/users/exists", { email }));
  },

  /** DELETE /api/users/{id} (admin; soft-deactivate) */
  async deactivate(id) {
    return unwrap(await api.del(`/api/users/${id}`));
  },

  /** GET /api/users/me/preferences */
  async preferences() {
    return unwrap(await api.get("/api/users/me/preferences"));
  },

  /** PUT /api/users/me/preferences (patch) */
  async updatePreferences(payload) {
    return unwrap(await api.put("/api/users/me/preferences", payload));
  },
};

export default userService;

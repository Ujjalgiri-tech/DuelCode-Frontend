import { api, unwrap } from "./api";

/**
 * User profile + preferences. Backend only allows editing
 * username / fullName / profilePicture; email + roles + status are read-only.
 * NO password-change endpoint exists on the backend.
 */
export const userService = {
  /** GET /api/users/me */
  async me() {
    return unwrap(await api.get("/api/users/me"));
  },

  /** PUT /api/users/me {username?,fullName?,profilePicture?} */
  async updateProfile(payload) {
    return unwrap(await api.put("/api/users/me", payload));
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

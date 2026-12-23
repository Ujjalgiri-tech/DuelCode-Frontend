import { api } from "./api";

/** Adaptive skill evaluation + analytics API (authenticated user only). */
export const skillService = {
  overview() { return api.get("/api/skills/overview"); },
  profile() { return api.get("/api/skills/profile"); },
  performance() { return api.get("/api/skills/performance"); },
  recommendations() { return api.get("/api/skills/recommendations"); },
};

export default skillService;

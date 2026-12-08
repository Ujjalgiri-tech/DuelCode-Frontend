import { api } from "./api";

export const moduleService = {
  /** GET /api/modules */
  list() { return api.get("/api/modules"); },
  /** GET /api/modules/{id} */
  get(id) { return api.get(`/api/modules/${id}`); },
};

export default moduleService;

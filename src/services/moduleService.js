import { api } from "./api";

export const moduleService = {
  /** GET /api/modules (raw module rows, kept for admin / filters) */
  list() { return api.get("/api/modules"); },
  /** GET /api/modules/overview -> ModuleCardDTO[] with real counts + user progress */
  overview() { return api.get("/api/modules/overview"); },
  /** GET /api/modules/{id} */
  get(id) { return api.get(`/api/modules/${id}`); },
  /** GET /api/modules/{id}/session -> start or resume the sequential AI learning session */
  startSession(id) { return api.get(`/api/modules/${id}/session`); },
  /** GET /api/modules/{id}/session -> current session state (refresh/resume) */
  session(id) { return api.get(`/api/modules/${id}/session`); },
  /** POST /api/modules/{id}/session/next -> advance after an official ACCEPTED submission */
  nextQuestion(id, currentProblemId) {
    return api.post(`/api/modules/${id}/session/next`, { currentProblemId });
  },
};

export default moduleService;

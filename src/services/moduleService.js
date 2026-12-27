import { api } from "./api";

/**
 * Sequential module learning API (/api/modules/**).
 * The backend owns the current question; the Python adaptive engine chooses
 * each next question for the signed-in user's module session.
 */
export const moduleService = {
  /** GET /api/modules (raw module rows, kept for admin / filters) */
  list() { return api.get("/api/modules"); },
  /** GET /api/modules/overview -> ModuleCardDTO[] with real counts + user progress */
  overview() { return api.get("/api/modules/overview"); },
  /** GET /api/public/modules -> ModuleCardDTO[] catalog counts only (guest landing) */
  publicOverview() { return api.get("/api/public/modules"); },
  /** GET /api/modules/{id} */
  get(id) { return api.get(`/api/modules/${id}`); },
  /** GET /api/modules/{id}/session -> start or resume the sequential AI learning session */
  startSession(id) { return api.get(`/api/modules/${id}/session`); },
  /** GET /api/modules/{id}/session -> current session state (refresh/resume) */
  session(id) { return api.get(`/api/modules/${id}/session`); },
  // Next Question Recommendation Workflow
  /** POST /api/modules/{id}/session/next -> advance after an official ACCEPTED submission */
  nextQuestion(id, currentProblemId) {
    return api.post(`/api/modules/${id}/session/next`, { currentProblemId });
  },
};

export default moduleService;

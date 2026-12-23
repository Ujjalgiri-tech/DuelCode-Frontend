import { api } from "./api";

/**
 * Problem / question-bank API.
 * - User-facing reads: GET /api/questions (active only) + GET /api/questions/{id}
 * - Admin writes: /api/problems + /api/testcases
 */
export const questionService = {
  /** Public landing catalog (10 levels, no user progress). */
  publicLevels() {
    return api.get("/api/public/levels");
  },

  /** Public Level 1 problem with real sample test cases only. */
  levelOne() {
    return api.get("/api/public/level-1");
  },

  /** GET /api/questions list {page,size,sort,difficulty,title,moduleId} */
  list(params) {
    return api.get("/api/questions", params);
  },

  /** GET /api/questions/{id} */
  get(id) {
    return api.get(`/api/questions/${id}`);
  },

  /** GET /api/questions/slug/{slug} */
  getBySlug(slug) {
    return api.get(`/api/questions/slug/${encodeURIComponent(slug)}`);
  },

  /** GET /api/questions/{id}/testcases - public samples only */
  sampleTestCases(id) {
    return api.get(`/api/questions/${id}/testcases`);
  },

  /** GET /api/problems list (admin view; includes inactive) */
  listAdmin(params) {
    return api.get("/api/problems", params);
  },

  /** Admin POST /api/problems */
  create(payload) {
    return api.post("/api/problems", payload);
  },

  /** Admin PUT /api/problems/{id} */
  update(id, payload) {
    return api.put(`/api/problems/${id}`, payload);
  },

  /** Admin DELETE /api/problems/{id} */
  remove(id) {
    return api.del(`/api/problems/${id}`);
  },
};

export default questionService;

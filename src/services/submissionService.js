import { api } from "./api";

/**
 * Submissions. Async pipeline (POST /api/submissions -> PENDING -> poll /{id})
 * or synchronous verdict via codeService.submit (POST /api/code/submit).
 */
export const submissionService = {
  /** POST /api/submissions {problemId,sourceCode,programmingLanguage,contestId?} -> PENDING */
  submit(payload) {
    return api.post("/api/submissions", payload);
  },

  /** GET /api/submissions {page,size,sort} current user */
  history(params) {
    return api.get("/api/submissions", params);
  },

  /** GET /api/submissions/history alias */
  historyAlias(params) {
    return api.get("/api/submissions/history", params);
  },

  /** GET /api/submissions/solved - accepted submissions */
  solved() {
    return api.get("/api/submissions/solved");
  },

  /** GET /api/submissions/{id} */
  get(id) {
    return api.get(`/api/submissions/${id}`);
  },

  /** GET /api/submissions/user/{userId} */
  getUserSubmissions(userId, params) {
    return api.get(`/api/submissions/user/${userId}`, params);
  },

  /** GET /api/submissions/problem/{problemId} (admin) */
  getProblemSubmissions(problemId, params) {
    return api.get(`/api/submissions/problem/${problemId}`, params);
  },

  /**
   * Bounded polling helper for async submissions. Never re-submits.
   * Returns final SubmissionDTO or last known state.
   */
  async poll(id, { intervalMs = 1000, maxAttempts = 45, isCancelled } = {}) {
    const TERMINAL = new Set(["COMPLETED", "FAILED", "INTERNAL_ERROR"]);
    let last = null;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      if (isCancelled?.()) return last;
      last = unwrapSubmission(await this.get(id));
      if (!last) return null;
      if (TERMINAL.has(last.executionStatus)) return last;
      await new Promise((r) => setTimeout(r, intervalMs));
    }
    return last;
  },
};

function unwrapSubmission(res) {
  return res && typeof res === "object" && "data" in res ? res.data ?? null : res;
}

export default submissionService;

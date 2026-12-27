import { api } from "./api";

/**
 * Code execution API (backend-only OnlineCompiler.io key; never sent from here).
 * - languages()          GET  /api/languages (legacy Judge0 list)
 * - executionLanguages() GET  /api/code/languages (OnlineCompiler languages)
 * - run                  POST /api/code/run      (custom input only)
 * - submit               POST /api/code/submit   (database test cases)
 */
export const codeService = {
  /** Legacy language list (GET /api/languages). */
  languages() {
    return api.get("/api/languages");
  },

  /** OnlineCompiler-backed executable languages (Python, Java, C, C++). */
  executionLanguages() {
    return api.get("/api/code/languages");
  },

  // Online Compiler Execution Integration
  // Custom Input Execution Workflow: sends source code + custom input only.
  /** Run against custom input only. */
  run({ sourceCode, language, languageId, input, problemId, timeLimitSeconds, memoryLimitMb }) {
    const payload = {
      sourceCode,
      ...(language ? { language } : { languageId }),
      input: input ?? "",
      ...(problemId != null ? { problemId } : {}),
      ...(timeLimitSeconds ? { timeLimitSeconds } : {}),
      ...(memoryLimitMb ? { memoryLimitMb } : {}),
    };
    return api.post("/api/code/run", payload);
  },

  /** Public Level 1 guest run: custom input only, never records a submission or XP. */
  guestRun({ sourceCode, language, input, timeLimitSeconds, memoryLimitMb }) {
    const payload = {
      sourceCode,
      ...(language ? { language } : {}),
      input: input ?? "",
      ...(timeLimitSeconds ? { timeLimitSeconds } : {}),
      ...(memoryLimitMb ? { memoryLimitMb } : {}),
    };
    return api.post("/api/code/guest/run", payload);
  },

  /** Optional debugging suggestion for a failed/incorrect run or submission. */
  debug({ sourceCode, language, problemId, verdict, compilationOutput, stderr, customInput, customOutput }) {
    return api.post("/api/code/debug", compactDebugPayload({
      sourceCode, language, problemId, verdict, compilationOutput, stderr, customInput, customOutput,
    }));
  },

  /** Guest debugging suggestion (Level 1 preview). Never includes hidden tests. */
  guestDebug({ sourceCode, language, problemId, verdict, compilationOutput, stderr, customInput, customOutput }) {
    return api.post("/api/code/guest/debug", compactDebugPayload({
      sourceCode, language, problemId, verdict, compilationOutput, stderr, customInput, customOutput,
    }));
  },

  // Official Submission Evaluation Workflow
  /** Judge against the problem's database test cases. */
  submit({ problemId, questionId, sourceCode, language, languageId, programmingLanguage }) {
    if (language) {
      return api.post("/api/code/submit", { problemId, sourceCode, language });
    }
    // Legacy call shape kept for older callers/tests.
    return api.post("/api/code/submit", {
      questionId,
      sourceCode,
      ...(languageId != null ? { languageId } : {}),
      ...(programmingLanguage ? { programmingLanguage } : {}),
    });
  },

  /** Current user's submissions for one problem (paginated). */
  problemSubmissions(problemId, params) {
    return api.get(`/api/code/problems/${problemId}/submissions`, params);
  },

  /** Submission detail (owner or admin only). */
  submissionDetail(id) {
    return api.get(`/api/code/submissions/${id}`);
  },

  /** Coding timer session for a problem (or null). */
  getSession(problemId) {
    return api.get(`/api/code/sessions/${problemId}`);
  },

  /** Sync coding timer/analytics session. */
  syncSession(payload) {
    return api.post("/api/code/sessions/sync", payload);
  },
};

function compactDebugPayload(payload) {
  const out = {};
  Object.entries(payload || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null) out[key] = value;
  });
  return out;
}

export default codeService;

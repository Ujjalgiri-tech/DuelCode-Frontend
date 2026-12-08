import { api } from "./api";

/**
 * Code execution API. All execution happens on the backend via Judge0;
 * no Judge0 credentials are ever sent to or stored in the frontend.
 */
export const codeService = {
  /** GET /api/languages -> supported languages with real Judge0 ids */
  languages() {
    return api.get("/api/languages");
  },

  /** POST /api/code/run -> execute against custom input only */
  run({ sourceCode, languageId, input, timeLimitSeconds, memoryLimitMb }) {
    return api.post("/api/code/run", {
      sourceCode,
      languageId,
      input: input ?? "",
      ...(timeLimitSeconds ? { timeLimitSeconds } : {}),
      ...(memoryLimitMb ? { memoryLimitMb } : {}),
    });
  },

  /** POST /api/code/submit -> judge against visible+hidden tests; final verdict */
  submit({ questionId, sourceCode, languageId, programmingLanguage }) {
    return api.post("/api/code/submit", {
      questionId,
      sourceCode,
      ...(languageId != null ? { languageId } : {}),
      ...(programmingLanguage ? { programmingLanguage } : {}),
    });
  },
};

export default codeService;

// Shared code-execution metadata (canonical backend keys -> Monaco ids, verdicts, language labels).

export const LANGUAGE_MAP = { C: "c", CPP: "cpp", JAVA: "java", PYTHON: "python", JAVASCRIPT: "javascript" };
export const LANGUAGE_LABEL = { C: "C", CPP: "C++", JAVA: "Java", PYTHON: "Python 3", JAVASCRIPT: "JavaScript" };

export const VERDICT_LABEL = {
  ACCEPTED: "Accepted",
  WRONG_ANSWER: "Wrong Answer",
  TIME_LIMIT_EXCEEDED: "Time Limit Exceeded",
  MEMORY_LIMIT_EXCEEDED: "Memory Limit Exceeded",
  RUNTIME_ERROR: "Runtime Error",
  COMPILATION_ERROR: "Compilation Error",
  PENDING: "Pending",
  INTERNAL_ERROR: "Internal Error",
};

export const VERDICT_TONE = {
  ACCEPTED: "accepted",
  WRONG_ANSWER: "rejected",
  TIME_LIMIT_EXCEEDED: "rejected",
  MEMORY_LIMIT_EXCEEDED: "rejected",
  RUNTIME_ERROR: "rejected",
  COMPILATION_ERROR: "rejected",
  PENDING: "pending",
  INTERNAL_ERROR: "rejected",
};

export function canonFromPref(p) {
  if (!p) return null;
  const k = String(p).toUpperCase().replace(/[^A-Z]/g, "");
  const alias = { C: "C", CPP: "CPP", CPLUSPLUS: "CPP", CXX: "CPP", JAVA: "JAVA", PYTHON: "PYTHON", PYTHON3: "PYTHON", JAVASCRIPT: "JAVASCRIPT", JS: "JAVASCRIPT", NODE: "JAVASCRIPT" };
  return alias[k] || (LANGUAGE_MAP[k] ? k : null);
}

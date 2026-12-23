// Shared code-execution metadata (canonical backend keys -> Monaco ids, verdicts, language labels).

export const LANGUAGE_MAP = { C: "c", CPP: "cpp", JAVA: "java", PYTHON: "python", JAVASCRIPT: "javascript" };
export const LANGUAGE_LABEL = { C: "C", CPP: "C++", JAVA: "Java", PYTHON: "Python 3", JAVASCRIPT: "JavaScript" };

export const LANGUAGE_ICON = { C: "C", CPP: "C++", JAVA: "Ja", PYTHON: "Py", JAVASCRIPT: "JS" };

/** Fallback starter code when a problem has no stored template for a language. */
export const DEFAULT_STARTER = {
  PYTHON: "import sys\n\n\ndef main():\n    data = sys.stdin.read().split()\n    # TODO: write your solution\n    print(data)\n\n\nif __name__ == \"__main__\":\n    main()\n",
  JAVA: "import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        // TODO: write your solution\n    }\n}\n",
  C: "#include <stdio.h>\n\nint main(void) {\n    // TODO: write your solution\n    return 0;\n}\n",
  CPP: "#include <iostream>\nusing namespace std;\n\nint main() {\n    // TODO: write your solution\n    return 0;\n}\n",
};

export const VERDICT_LABEL = {
  ACCEPTED: "Accepted",
  WRONG_ANSWER: "Wrong Answer",
  TIME_LIMIT_EXCEEDED: "Time Limit Exceeded",
  MEMORY_LIMIT_EXCEEDED: "Memory Limit Exceeded",
  RUNTIME_ERROR: "Runtime Error",
  COMPILATION_ERROR: "Compilation Error",
  PRESENTATION_ERROR: "Presentation Error",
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

export const CONFIDENCE_LABEL = {
  INSUFFICIENT_DATA: "Insufficient Data",
  LOW: "Low Confidence",
  MEDIUM: "Medium Confidence",
  HIGH: "High Confidence",
};

export const TREND_LABEL = {
  IMPROVING: "Improving",
  STABLE: "Stable",
  DECLINING: "Declining",
  NEEDS_PRACTICE: "Needs Practice",
  LEARNING: "Learning",
  INSUFFICIENT_DATA: "Insufficient Data",
};

export function canonFromPref(p) {
  if (!p) return null;
  const k = String(p).toUpperCase().replace(/[^A-Z]/g, "");
  const alias = { C: "C", CPP: "CPP", CPLUSPLUS: "CPP", CXX: "CPP", JAVA: "JAVA", PYTHON: "PYTHON", PYTHON3: "PYTHON", PYTHON314: "PYTHON", JAVASCRIPT: "JAVASCRIPT", JS: "JAVASCRIPT", NODE: "JAVASCRIPT" };
  return alias[k] || (LANGUAGE_MAP[k] ? k : null);
}

export function formatClock(ms) {
  const total = Math.max(0, Math.floor((ms || 0) / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return [h, m, s].map((n) => String(n).padStart(2, "0")).join(":");
}

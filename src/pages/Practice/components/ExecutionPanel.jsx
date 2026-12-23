import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Clock, MemoryStick, Terminal, XCircle } from "lucide-react";
import { Spinner } from "../../../components/common/Spinner";
import { LANGUAGE_LABEL, VERDICT_LABEL, VERDICT_TONE } from "../../../utils/codeMeta";
import { formatDateTime } from "../../../utils/helpers";

const TABS = [
  { key: "cases", label: "Test Cases" },
  { key: "output", label: "Output" },
  { key: "compiler", label: "Compiler" },
  { key: "errors", label: "Error Details" },
  { key: "performance", label: "Performance" },
  { key: "summary", label: "Submission Summary" },
];

function verdictToneClass(v) {
  if (v === "ACCEPTED") return "text-emerald-400";
  if (v === "PENDING") return "text-amber-300";
  return "text-rose-400";
}

function formatKb(kb) {
  if (kb == null) return "-";
  if (kb >= 1024) return `${(kb / 1024).toFixed(1)} MB`;
  return `${kb} KB`;
}

function ConsoleBlock({ title, body, tone, testId }) {
  if (body == null || body === "") return null;
  const color = tone === "red" ? "var(--danger)" : tone === "amber" ? "var(--warning)" : "var(--text)";
  return (
    <div>
      <span className="mb-0.5 block text-[10px] uppercase tracking-wider text-quiet">{title}</span>
      <pre
        data-testid={testId}
        className="max-h-72 overflow-auto whitespace-pre-wrap rounded-md border border-border bg-code-bg p-2.5 font-mono text-[11px]"
        style={{ color }}
      >
        {body}
      </pre>
    </div>
  );
}

function runErrorExplanation(data) {
  switch (data.status) {
    case "Compilation Error":
      return "The program failed to compile. Read the compiler output to fix syntax or type errors.";
    case "Runtime Error":
      return "The program stopped during execution. A runtime error usually comes from invalid indexing, division by zero, or an uncaught exception.";
    case "Time Limit Exceeded":
      return `Execution exceeded the time limit of ${data.timeLimitSeconds ?? "-"} s. Look for unnecessary loops or slow operations.`;
    case "Memory Limit Exceeded":
      return `Execution exceeded the memory limit of ${data.memoryLimitMb ?? "-"} MB. Reduce stored data or release large structures.`;
    case "Output Limit Exceeded":
      return "The program produced too much output. Check for accidental infinite printing.";
    default:
      return "The execution service reported an error. You can retry the Run action.";
  }
}

function submitErrorExplanation(data) {
  const verdict = data.verdict;
  const tl = data.timeLimitSeconds ?? data.problemTimeLimit;
  const ml = data.memoryLimitMb ?? data.problemMemoryLimit;
  switch (verdict) {
    case "COMPILATION_ERROR":
      return "The program failed to compile. Fix the compiler errors and submit again.";
    case "RUNTIME_ERROR":
      return "The program stopped during execution on at least one test case. Check bounds, null values and division by zero.";
    case "WRONG_ANSWER":
      return "The returned output did not match the expected output on at least one test case. Compare the sample results below.";
    case "TIME_LIMIT_EXCEEDED":
      return `Execution exceeded the allowed time limit${tl ? ` of ${tl} s` : ""}. Use a more efficient algorithm.`;
    case "MEMORY_LIMIT_EXCEEDED":
      return `Execution exceeded the allowed memory limit${ml ? ` of ${ml} MB` : ""}. Reduce memory usage.`;
    case "INTERNAL_ERROR":
      return "The evaluation service encountered an issue. Please retry the submission.";
    case "ACCEPTED":
      return "All official test cases passed. Your submission was accepted and recorded.";
    default:
      return "No further error detail is available for this verdict.";
  }
}

/** Results panel under the editor with Test Cases / Output / Compiler / Errors / Performance / Summary tabs. */
export function ExecutionPanel({ result, busy, problem, loadingLabel }) {
  const isSubmit = result?.type === "submit";
  const [tab, setTab] = useState(isSubmit ? "cases" : "output");

  useEffect(() => {
    setTab(result?.type === "submit" ? "cases" : "output");
  }, [result?.type, result?.data?.submissionId, result?.data?.status, result?.error]);

  const data = result?.data || {};
  const caseResults = useMemo(
    () => (Array.isArray(data.testCaseResults) ? data.testCaseResults : []),
    [data.testCaseResults]
  );

  const verdict = data.verdict;
  const hiddenOrVisible = caseResults;

  if (!result && !busy) return null;

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-sm">
      <div className="flex items-center gap-2 border-b border-border bg-raised px-3 py-2">
        {isSubmit ? <CheckCircle2 size={16} className="text-accent" /> : <Terminal size={16} className="text-sub" />}
        <h3 className="text-sm font-semibold text-text-h">{isSubmit ? "Submission result" : "Run result"}</h3>
        {busy && <Spinner size="sm" />}
        {busy && !result && (
          <span className="ml-2 text-xs text-sub">{loadingLabel || (isSubmit ? "Judging against test cases…" : "Executing code…")}</span>
        )}
      </div>

      {busy && !result && (
        <div className="flex items-center gap-2 p-4 text-xs text-sub">
          <Spinner size="sm" /> {isSubmit ? "Judging against all test cases…" : "Running your code with the custom input…"}
        </div>
      )}

      {result?.error && (
        <div className="p-4">
          <div className="rounded-lg border border-danger/30 bg-danger-soft p-3 text-sm text-danger whitespace-pre-wrap" role="alert">
            {result.error}
          </div>
        </div>
      )}

      {result && !result.error && (
        <>
          {/* Always-visible summary strip */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-border px-4 py-2.5">
            {isSubmit ? (
              <>
                <span className="flex items-center gap-2 text-xs text-sub">
                  Verdict
                  <span className={`rounded-md border border-border px-2 py-0.5 text-xs font-semibold ${verdictToneClass(verdict)}`}>
                    {VERDICT_LABEL[verdict] || verdict || "Pending"}
                  </span>
                </span>
                {data.totalTestCases != null && (
                  <span className="text-xs text-sub">
                    Tests passed{" "}
                    <span className="font-semibold text-text-h">
                      {data.passedTestCases ?? 0}/{data.totalTestCases}
                    </span>
                  </span>
                )}
                {data.score != null && (
                  <span className="text-xs text-sub">
                    Score <span className="font-semibold text-text-h">{data.score}%</span>
                  </span>
                )}
                {data.executionTime != null && (
                  <span className="flex items-center gap-1 text-xs text-sub"><Clock size={12} /> {data.executionTime}s</span>
                )}
                {data.memoryUsed != null && (
                  <span className="flex items-center gap-1 text-xs text-sub"><MemoryStick size={12} /> {formatKb(data.memoryUsed)}</span>
                )}
              </>
            ) : (
              <>
                <span className="flex items-center gap-2 text-xs text-sub">
                  Status
                  <span className={`rounded-md border border-border px-2 py-0.5 text-xs font-semibold ${verdictToneClass(data.success ? "ACCEPTED" : "RUNTIME_ERROR")}`}>
                    {data.status || "Completed"}
                  </span>
                </span>
                {data.executionTime != null && (
                  <span className="flex items-center gap-1 text-xs text-sub"><Clock size={12} /> {data.executionTime}s</span>
                )}
                {data.memory != null && (
                  <span className="flex items-center gap-1 text-xs text-sub"><MemoryStick size={12} /> {formatKb(data.memory)}</span>
                )}
                {data.exitCode != null && (
                  <span className="text-xs text-sub">Exit code <span className="font-mono text-text-h">{data.exitCode}</span></span>
                )}
              </>
            )}
          </div>

          {/* Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto border-b border-border px-2 py-1.5" role="tablist" aria-label="Execution result tabs">
            {TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={tab === t.key}
                onClick={() => setTab(t.key)}
                className={`whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium ${
                  tab === t.key ? "bg-indigo-500/15 text-accent" : "text-sub hover:bg-muted hover:text-text"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="space-y-3 p-4 text-sm">
            {tab === "cases" && (
              isSubmit ? (
                caseResults.length === 0 ? (
                  <p className="text-xs text-sub">
                    No per-test details were returned. The summary above shows the official verdict.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {hiddenOrVisible.map((tc, idx) => {
                      const label = tc.hidden ? `Hidden Test Case ${tc.index ?? idx + 1}` : `Test Case ${tc.index ?? idx + 1}`;
                      const v = tc.verdict;
                      return (
                        <div key={tc.index ?? idx} className="rounded-lg border border-border bg-bg/40 p-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 text-xs font-semibold text-text-h">
                              {tc.hidden ? <XCircle size={13} className="text-quiet" /> : (tc.passed ? <CheckCircle2 size={13} className="text-emerald-400" /> : <XCircle size={13} className="text-rose-400" />)}
                              {label}
                              {tc.hidden && !tc.passed && <span className="text-[10px] font-normal text-quiet">(Hidden Test Case Failed)</span>}
                            </div>
                            <div className="flex items-center gap-2 text-[11px]">
                              <span className={verdictToneClass(v)}>{VERDICT_LABEL[v] || v}</span>
                              {tc.executionTime != null && <span className="text-quiet">{tc.executionTime}s</span>}
                              {tc.memoryUsed != null && <span className="text-quiet">{formatKb(tc.memoryUsed)}</span>}
                            </div>
                          </div>
                          {!tc.hidden && (
                            <div className="mt-2 grid gap-2 md:grid-cols-2">
                              <ConsoleBlock title="Input" body={tc.input} />
                              <ConsoleBlock title="Expected output" body={tc.expectedOutput} />
                              <ConsoleBlock title="Your output" body={tc.actualOutput} />
                              {tc.stderr && <ConsoleBlock title="Error" body={tc.stderr} tone="red" />}
                            </div>
                          )}
                          {tc.hidden && (
                            <p className="mt-1 text-[11px] text-quiet">Hidden test data is never shown. Only the result is reported.</p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )
              ) : (
                <p className="text-xs text-sub">
                  Run Code executes with your custom input only and never judges hidden test cases. Use Submit Solution for official test-case judging.
                </p>
              )
            )}

            {tab === "output" && (
              <div className="space-y-3">
                {isSubmit ? (
                  <p className="text-xs text-sub">
                    Standard output is compared on the server against expected outputs. Sample comparisons appear in the Test Cases tab.
                  </p>
                ) : (
                  <>
                    <ConsoleBlock title="stdout" body={data.stdout} testId="run-stdout" />
                    <ConsoleBlock title="stderr" body={data.stderr} tone="red" />
                    {!data.stdout && !data.stderr && <p className="text-xs text-sub">No output.</p>}
                  </>
                )}
                {data.message && <ConsoleBlock title="message" body={data.message} />}
              </div>
            )}

            {tab === "compiler" && (
              <div className="space-y-2">
                {data.compilationOutput ? (
                  <ConsoleBlock title="Compiler output" body={data.compilationOutput} tone="amber" />
                ) : (
                  <p className="text-xs text-sub">No compiler output. The program compiled successfully or no compiler output was returned.</p>
                )}
              </div>
            )}

            {tab === "errors" && (
              <div className="space-y-3">
                <p className="rounded-lg border border-border bg-muted/40 p-3 text-xs leading-relaxed text-sub">
                  {isSubmit ? submitErrorExplanation({ ...data, problemTimeLimit: problem?.timeLimit, problemMemoryLimit: problem?.memoryLimit })
                    : runErrorExplanation(data)}
                </p>
                <ConsoleBlock title="Standard error" body={data.stderr} tone="red" />
                {data.message && <ConsoleBlock title="Message" body={data.message} />}
                {data.verdict === "INTERNAL_ERROR" && (
                  <p className="text-xs text-quiet">You can retry the operation safely; no completion or XP is recorded for failed internal errors.</p>
                )}
              </div>
            )}

            {tab === "performance" && (
              <div className="grid gap-2 text-xs sm:grid-cols-2">
                <Metric label="Status / Verdict" value={isSubmit ? (VERDICT_LABEL[verdict] || verdict || "-") : (data.status || "-")} />
                <Metric label="Language" value={LANGUAGE_LABEL[data.language || ""] || data.language || "-"} />
                <Metric label="Compiler" value={data.compiler || "-"} />
                <Metric label="Execution time" value={data.executionTime != null ? `${data.executionTime}s` : (isSubmit ? (data.executionTime != null ? `${data.executionTime}s` : "-") : "-")} />
                <Metric label="Memory used" value={isSubmit ? formatKb(data.memoryUsed) : formatKb(data.memory)} />
                <Metric label="Time limit" value={data.timeLimitSeconds != null ? `${data.timeLimitSeconds}s` : (problem?.timeLimit != null ? `${problem.timeLimit}s` : "-")} />
                <Metric label="Memory limit" value={data.memoryLimitMb != null ? `${data.memoryLimitMb} MB` : (problem?.memoryLimit != null ? `${problem.memoryLimit} MB` : "-")} />
                {isSubmit && data.passedTestCases != null && <Metric label="Test cases" value={`${data.passedTestCases}/${data.totalTestCases ?? 0}`} />}
                {isSubmit && data.score != null && <Metric label="Score" value={`${data.score}%`} />}
                {isSubmit && data.submittedAt && <Metric label="Submitted" value={formatDateTime(data.submittedAt)} />}
                {!isSubmit && data.exitCode != null && <Metric label="Exit code" value={String(data.exitCode)} />}
              </div>
            )}

            {tab === "summary" && (
              <div className="space-y-2 text-xs">
                {isSubmit ? (
                  <>
                    <Metric label="Official submission" value={data.submissionId ? `#${data.submissionId}` : "-"} />
                    <Metric label="Verdict" value={VERDICT_LABEL[verdict] || verdict || "-"} />
                    <Metric label="Passed test cases" value={`${data.passedTestCases ?? 0}/${data.totalTestCases ?? 0}`} />
                    <Metric label="Score" value={data.score != null ? `${data.score}%` : "-"} />
                    <Metric label="Execution time" value={data.executionTime != null ? `${data.executionTime}s` : "-"} />
                    <Metric label="Memory used" value={formatKb(data.memoryUsed)} />
                    <Metric label="Language" value={LANGUAGE_LABEL[data.language || ""] || data.language || "-"} />
                    <Metric label="Submitted at" value={data.submittedAt ? formatDateTime(data.submittedAt) : "-"} />
                    {data.message && <p className="mt-2 rounded-md border border-border bg-muted/40 p-2.5 text-sub">{data.message}</p>}
                  </>
                ) : (
                  <>
                    <Metric label="Status" value={data.status || "-"} />
                    <Metric label="Exit code" value={data.exitCode != null ? String(data.exitCode) : "-"} />
                    <Metric label="Execution time" value={data.executionTime != null ? `${data.executionTime}s` : "-"} />
                    <Metric label="Memory used" value={formatKb(data.memory)} />
                    <Metric label="Language" value={LANGUAGE_LABEL[data.language || ""] || data.language || "-"} />
                    <Metric label="Compiler" value={data.compiler || "-"} />
                    {data.message && <p className="mt-2 rounded-md border border-border bg-muted/40 p-2.5 text-sub">{data.message}</p>}
                  </>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function Metric({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-md border border-border bg-bg/40 px-2.5 py-1.5">
      <span className="text-quiet">{label}</span>
      <span className="font-medium text-text-h">{value}</span>
    </div>
  );
}

export default ExecutionPanel;

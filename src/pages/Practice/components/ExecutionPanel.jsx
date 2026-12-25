import { useEffect, useState } from "react";
import { CheckCircle2, Clock, Eraser, MemoryStick, Terminal, XCircle } from "lucide-react";
import { Spinner } from "../../../components/common/Spinner";
import { ErrorMessage } from "../../../components/common/ErrorMessage";
import { LANGUAGE_LABEL, VERDICT_LABEL } from "../../../utils/codeMeta";
import { formatDateTime } from "../../../utils/helpers";

const RUN_TABS = [
  { key: "output", label: "Output" },
  { key: "errors", label: "Errors" },
  { key: "compiler", label: "Compiler" },
  { key: "performance", label: "Performance" },
];

const SUBMIT_TABS = [
  { key: "summary", label: "Summary" },
  { key: "compiler", label: "Compiler" },
  { key: "errors", label: "Error Details" },
  { key: "performance", label: "Performance" },
];

const SAFE_SUBMIT_MESSAGES = {
  ACCEPTED: "Accepted — Your solution passed the evaluation.",
  WRONG_ANSWER: "Wrong Answer — Your solution did not produce the expected result for all evaluation checks.",
  COMPILATION_ERROR: "Compilation Error — Your solution did not compile. Review the compiler output.",
  RUNTIME_ERROR: "Runtime Error — Your solution stopped during execution.",
  TIME_LIMIT_EXCEEDED: "Time Limit Exceeded — Your solution ran longer than the allowed limit.",
  MEMORY_LIMIT_EXCEEDED: "Memory Limit Exceeded — Your solution used more memory than allowed.",
  INTERNAL_ERROR: "Internal Error — We could not evaluate your solution. Please try again.",
};

function verdictTone(v) {
  if (v === "ACCEPTED") return "ok";
  if (v === "PENDING") return "pending";
  return "bad";
}

function toneColor(tone) {
  if (tone === "ok") return "var(--success)";
  if (tone === "pending") return "var(--warning)";
  return "var(--danger)";
}

function formatKb(kb) {
  if (kb == null) return "-";
  if (kb >= 1024) return `${(kb / 1024).toFixed(1)} MB`;
  return `${kb} KB`;
}

function ConsoleBlock({ title, body, tone, testId, emptyText }) {
  if (body == null || body === "") {
    if (!emptyText) return null;
    return (
      <div>
        <span className="mb-0.5 block text-[10px] uppercase tracking-wider text-quiet">{title}</span>
        <p className="text-xs text-sub">{emptyText}</p>
      </div>
    );
  }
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
      return `Execution exceeded the time limit${data.timeLimitSeconds != null ? ` of ${data.timeLimitSeconds} s` : ""}. Look for unnecessary loops or slow operations.`;
    case "Memory Limit Exceeded":
      return `Execution exceeded the memory limit${data.memoryLimitMb != null ? ` of ${data.memoryLimitMb} MB` : ""}. Reduce stored data or release large structures.`;
    case "Output Limit Exceeded":
      return "The program produced too much output. Check for accidental infinite printing.";
    default:
      return "The execution service reported an error. You can retry the Run action.";
  }
}

function submitErrorExplanation(data) {
  const verdict = data.verdict;
  const tl = data.timeLimitSeconds;
  const ml = data.memoryLimitMb;
  switch (verdict) {
    case "COMPILATION_ERROR":
      return "The program failed to compile. Fix the compiler errors and submit again.";
    case "RUNTIME_ERROR":
      return "The program stopped during execution during evaluation. Check array bounds, null values and division by zero.";
    case "WRONG_ANSWER":
      return "Your program ran, but its output did not match the expected result for all evaluation checks. Review your logic with the sample inputs and edge cases.";
    case "TIME_LIMIT_EXCEEDED":
      return `Execution exceeded the allowed time limit${tl ? ` of ${tl} s` : ""}. Use a more efficient algorithm.`;
    case "MEMORY_LIMIT_EXCEEDED":
      return `Execution exceeded the allowed memory limit${ml ? ` of ${ml} MB` : ""}. Reduce memory usage.`;
    case "INTERNAL_ERROR":
      return "The evaluation service encountered an issue. Please retry the submission.";
    case "ACCEPTED":
      return "Your solution passed the official evaluation and was recorded.";
    default:
      return "No further error detail is available for this verdict.";
  }
}

/**
 * Safe execution result panel.
 *
 * Run mode shows the real stdout/stderr, compiler output, execution status,
 * time and memory from the backend. Submit mode shows only the official
 * verdict and safe summary — never hidden test inputs, outputs or counts.
 */
export function ExecutionPanel({ result, busy, problem, loadingLabel, onClear }) {
  const isSubmit = result?.type === "submit";
  const [tab, setTab] = useState(isSubmit ? "summary" : "output");

  useEffect(() => {
    setTab(result?.type === "submit" ? "summary" : "output");
  }, [result?.type, result?.data?.submissionId, result?.data?.status, result?.error]);

  if (!result && !busy) return null;

  const data = result?.data || {};
  const verdict = data.verdict;
  const tabs = isSubmit ? SUBMIT_TABS : RUN_TABS;
  const safeSubmitMessage = isSubmit
    ? (SAFE_SUBMIT_MESSAGES[verdict] || data.message || "Evaluation finished.")
    : "";

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-sm">
      <div className="flex items-center gap-2 border-b border-border bg-raised px-3 py-2">
        {isSubmit ? <CheckCircle2 size={16} className="text-accent" /> : <Terminal size={16} className="text-sub" />}
        <h3 className="text-sm font-semibold text-text-h">{isSubmit ? "Submission result" : "Program output"}</h3>
        {busy && <Spinner size="sm" />}
        {busy && !result && (
          <span className="ml-2 text-xs text-sub">{loadingLabel || (isSubmit ? "Evaluating your solution…" : "Executing code…")}</span>
        )}
        {result && !busy && onClear && (
          <button
            type="button"
            onClick={onClear}
            className="ml-auto inline-flex items-center gap-1.5 rounded-md border border-border px-2 py-1 text-[11px] font-medium text-sub hover:bg-muted hover:text-text"
            title="Clear output"
          >
            <Eraser size={13} aria-hidden="true" /> Clear output
          </button>
        )}
      </div>

      {busy && !result && (
        <div className="flex items-center gap-2 p-4 text-xs text-sub">
          <Spinner size="sm" /> {isSubmit ? "Evaluating your solution on the server…" : "Running your code with the custom input…"}
        </div>
      )}

      {result?.error && (
        <div className="p-4">
          <ErrorMessage message={result.error} />
        </div>
      )}

      {result && !result.error && (
        <>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-border px-4 py-2.5">
            {isSubmit ? (
              <>
                <span className="flex items-center gap-2 text-xs text-sub">
                  Verdict
                  <span
                    className="rounded-md border border-border px-2 py-0.5 text-xs font-semibold"
                    style={{ color: toneColor(verdictTone(verdict)) }}
                  >
                    {VERDICT_LABEL[verdict] || verdict || "Pending"}
                  </span>
                </span>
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
                  <span
                    className="rounded-md border border-border px-2 py-0.5 text-xs font-semibold"
                    style={{ color: toneColor(data.success ? "ok" : "bad") }}
                  >
                    {data.status || (data.success ? "Completed" : "Error")}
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

          {isSubmit && (
            <p className="px-4 py-3 text-sm font-medium" style={{ color: toneColor(verdictTone(verdict)) }} role="status">
              {safeSubmitMessage}
            </p>
          )}

          <div className="flex items-center gap-1 overflow-x-auto border-b border-border px-2 py-1.5" role="tablist" aria-label="Execution result tabs">
            {tabs.map((t) => (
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
            {tab === "output" && !isSubmit && (
              <div className="space-y-3">
                <ConsoleBlock title="Program output (stdout)" body={data.stdout} testId="run-stdout" emptyText="No output was printed." />
                <ConsoleBlock title="Standard error (stderr)" body={data.stderr} tone="red" />
                {data.message && <ConsoleBlock title="Message" body={data.message} />}
              </div>
            )}

            {tab === "summary" && isSubmit && (
              <div className="space-y-2 text-xs">
                <Metric label="Official verdict" value={VERDICT_LABEL[verdict] || verdict || "-"} />
                <Metric label="Submission" value={data.submissionId ? `#${data.submissionId}` : "-"} />
                <Metric label="Execution time" value={data.executionTime != null ? `${data.executionTime}s` : "-"} />
                <Metric label="Memory used" value={formatKb(data.memoryUsed)} />
                <Metric label="Language" value={LANGUAGE_LABEL[data.language || ""] || data.language || "-"} />
                <Metric label="Submitted at" value={data.submittedAt ? formatDateTime(data.submittedAt) : "-"} />
                <p className="mt-2 rounded-md border border-border bg-muted/40 p-2.5 text-sub">{safeSubmitMessage}</p>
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
                  {isSubmit ? submitErrorExplanation(data) : runErrorExplanation(data)}
                </p>
                <ConsoleBlock title="Standard error (stderr)" body={data.stderr} tone="red" />
                {data.message && <ConsoleBlock title="Message" body={data.message} />}
                {data.verdict === "INTERNAL_ERROR" && (
                  <p className="text-xs text-quiet">You can retry safely; no completion or XP is recorded for failed internal errors.</p>
                )}
              </div>
            )}

            {tab === "performance" && (
              <div className="grid gap-2 text-xs sm:grid-cols-2">
                <Metric label="Status / Verdict" value={isSubmit ? (VERDICT_LABEL[verdict] || verdict || "-") : (data.status || "-")} />
                <Metric label="Language" value={LANGUAGE_LABEL[data.language || ""] || data.language || "-"} />
                <Metric label="Compiler" value={data.compiler || "-"} />
                <Metric label="Execution time" value={data.executionTime != null ? `${data.executionTime}s` : "-"} />
                <Metric label="Memory used" value={isSubmit ? formatKb(data.memoryUsed) : formatKb(data.memory)} />
                <Metric label="Time limit" value={data.timeLimitSeconds != null ? `${data.timeLimitSeconds}s` : (problem?.timeLimit != null ? `${problem.timeLimit}s` : "-")} />
                <Metric label="Memory limit" value={data.memoryLimitMb != null ? `${data.memoryLimitMb} MB` : (problem?.memoryLimit != null ? `${problem.memoryLimit} MB` : "-")} />
                {isSubmit && data.submittedAt && <Metric label="Submitted" value={formatDateTime(data.submittedAt)} />}
                {!isSubmit && data.exitCode != null && <Metric label="Exit code" value={String(data.exitCode)} />}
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

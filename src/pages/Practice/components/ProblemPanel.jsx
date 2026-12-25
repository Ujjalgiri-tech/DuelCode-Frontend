import { useMemo, useState } from "react";
import { Clock, MemoryStick, Lightbulb } from "lucide-react";
import { Badge } from "../../../components/common/Badge";
import { EmptyState } from "../../../components/common/EmptyState";
import { difficultyColor } from "../../../utils/helpers";
import { LANGUAGE_LABEL } from "../../../utils/codeMeta";
import { SubmissionHistory } from "./SubmissionHistory";

const TABS = [
  { key: "description", label: "Description" },
  { key: "editorial", label: "Editorial" },
  { key: "solutions", label: "Solutions" },
  { key: "submissions", label: "Submissions" },
  { key: "hints", label: "Hints" },
];

function Section({ title, body, mono }) {
  if (!body) return null;
  return (
    <div className="space-y-1">
      <h3 className="text-[11px] font-semibold uppercase tracking-wider text-text-h">{title}</h3>
      <div className={`whitespace-pre-wrap text-sm leading-relaxed text-text ${mono ? "rounded-md bg-muted p-2 font-mono text-xs" : ""}`}>
        {body}
      </div>
    </div>
  );
}

function IoBlock({ label, value }) {
  if (value == null || value === "") return null;
  return (
    <div>
      <span className="mb-0.5 block text-[10px] uppercase tracking-wider text-quiet">{label}</span>
      <pre className="overflow-x-auto whitespace-pre-wrap rounded-md border border-border bg-code-bg p-2 text-xs text-text">{value}</pre>
    </div>
  );
}

function parseLegacyExamples(raw) {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.map((e, i) => ({
        id: i,
        title: e.title || `Example ${i + 1}`,
        input: e.input ?? e.sampleInput ?? e.in ?? "",
        output: e.output ?? e.sampleOutput ?? e.out ?? "",
        explanation: e.explanation ?? e.explanationText ?? "",
      }));
    }
  } catch { /* plain text */ }
  return [{ id: "legacy", title: "Example", input: "", output: "", explanation: String(raw) }];
}

/** Left workspace panel with Description / Editorial / Solutions / Submissions / Hints. */
export function ProblemPanel({ problem, testCases = [], problemId, historyKey = 0, guestMode = false }) {
  const [tab, setTab] = useState("description");

  const examples = useMemo(() => {
    if (problem?.exampleList && problem.exampleList.length) return problem.exampleList;
    return parseLegacyExamples(problem?.examples);
  }, [problem]);

  if (!problem) return null;

  const starterEntries = Object.entries(problem.starterCode || {});

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-xl border border-border bg-surface shadow-sm">
      <div className="flex shrink-0 items-center gap-1 overflow-x-auto border-b border-border bg-raised px-2 py-1.5" role="tablist" aria-label="Problem workspace tabs">
        {TABS.filter((t) => !(guestMode && t.key === "submissions")).map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={`whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
              tab === t.key
                ? "bg-indigo-500/15 text-accent"
                : "text-sub hover:bg-muted hover:text-text"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        {tab === "description" && (
          <div className="space-y-5">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-text-h">Problem description</span>
                <Badge variant={difficultyColor(problem.difficulty)}>{problem.difficulty}</Badge>
                {problem.moduleName && <Badge>{problem.moduleName}</Badge>}
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-sub">
                {problem.timeLimit != null && <span className="flex items-center gap-1"><Clock size={12} /> {problem.timeLimit} s</span>}
                {problem.memoryLimit != null && <span className="flex items-center gap-1"><MemoryStick size={12} /> {problem.memoryLimit} MB</span>}
                {problem.tags?.length ? problem.tags.slice(0, 8).map((t) => <Badge key={t}>{t}</Badge>) : null}
              </div>
            </div>

            <Section title="Problem statement" body={problem.description} />
            <Section title="Input format" body={problem.inputFormat} />
            <Section title="Output format" body={problem.outputFormat} />
            <Section title="Constraints" body={problem.constraints} mono />

            {examples.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-text-h">Examples</h3>
                {examples.map((ex, i) => (
                  <div key={ex.id ?? i} className="space-y-2 rounded-lg border border-border bg-muted/40 p-3">
                    <div className="text-xs font-semibold text-text-h">{ex.title || `Example ${i + 1}`}</div>
                    <IoBlock label="Input" value={ex.input} />
                    <IoBlock label="Output" value={ex.output} />
                    {ex.explanation && (
                      <div className="whitespace-pre-wrap text-xs text-sub">
                        <span className="text-quiet">Explanation: </span>{ex.explanation}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {examples.length === 0 && testCases.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-text-h">Sample test cases</h3>
                {testCases.map((tc, i) => (
                  <div key={tc.id ?? i} className="space-y-2 rounded-lg border border-border p-3">
                    <IoBlock label="Input" value={tc.input} />
                    <IoBlock label="Expected output" value={tc.expectedOutput} />
                  </div>
                ))}
              </div>
            )}

            {problem.editorial && (
              <details className="rounded-lg border border-border p-3">
                <summary className="cursor-pointer text-xs font-semibold text-text-h">Author editorial</summary>
                <div className="mt-2 whitespace-pre-wrap text-sm text-sub">{problem.editorial}</div>
              </details>
            )}
          </div>
        )}

        {tab === "editorial" && (
          problem.editorial ? (
            <div className="space-y-2">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-text-h">Editorial</h3>
              <div className="whitespace-pre-wrap text-sm leading-relaxed text-text">{problem.editorial}</div>
            </div>
          ) : (
            <EmptyState title="Editorial not available" description="This problem does not have an editorial yet." />
          )
        )}

        {tab === "solutions" && (
          <div className="space-y-3">
            <p className="text-xs text-sub">Language templates for this problem. Reference solutions are not published.</p>
            {starterEntries.length === 0 && <p className="text-sm text-sub">No stored templates for this problem.</p>}
            {starterEntries.map(([lang, code]) => (
              <div key={lang}>
                <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-sub">
                  {LANGUAGE_LABEL[lang] || lang}
                </div>
                <pre className="overflow-x-auto whitespace-pre-wrap rounded-lg border border-border bg-code-bg p-3 font-mono text-[11px] text-text">
                  {code}
                </pre>
              </div>
            ))}
          </div>
        )}

        {tab === "submissions" && <SubmissionHistory problemId={problemId} refreshKey={historyKey} />}

        {tab === "hints" && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-text-h">
              <Lightbulb size={14} className="text-[color:var(--warning)]" /> Hints
            </div>
            <ul className="list-disc space-y-2 pl-5 text-sm text-sub">
              <li>Read the input and output format carefully before you start coding.</li>
              <li>
                {problem.timeLimit != null
                  ? `The time limit is ${problem.timeLimit} s. Choose an approach that scales with the constraints.`
                  : "Use an approach that scales with the constraints."}
              </li>
              {problem.memoryLimit != null && <li>The memory limit is {problem.memoryLimit} MB.</li>}
              <li>Use Run Code with the sample input first. Run does not judge hidden tests.</li>
              <li>
                {guestMode
                  ? "Create a free account or sign in to submit. Your code and language are saved automatically."
                  : "Use Submit Solution to judge all sample and hidden test cases on the server."}
              </li>
              {problem.tags?.length ? <li>Related topics: {problem.tags.join(", ")}.</li> : null}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

export default ProblemPanel;

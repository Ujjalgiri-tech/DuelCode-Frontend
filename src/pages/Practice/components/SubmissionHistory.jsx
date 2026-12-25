import { useCallback, useEffect, useState } from "react";
import { codeService } from "../../../services/codeService";
import { unwrap } from "../../../services/api";
import { Button } from "../../../components/common/Button";
import { Spinner } from "../../../components/common/Spinner";
import { EmptyState } from "../../../components/common/EmptyState";
import { VERDICT_LABEL, VERDICT_TONE, LANGUAGE_LABEL } from "../../../utils/codeMeta";
import { formatDateTime } from "../../../utils/helpers";

const PAGE_SIZE = 5;

function pageOf(res) {
  const d = unwrap(res);
  if (!d) return { content: [], totalElements: 0, totalPages: 0 };
  if (Array.isArray(d)) return { content: d, totalElements: d.length, totalPages: 1 };
  return {
    content: Array.isArray(d.content) ? d.content : [],
    totalElements: d.totalElements || 0,
    totalPages: d.totalPages || 0,
  };
}

function verdictColor(verdict) {
  if (verdict === "ACCEPTED") return "text-[color:var(--success)]";
  if (verdict === "PENDING") return "text-[color:var(--warning)]";
  return "text-[color:var(--danger)]";
}

/** Paginated submission history for one problem (owner-only source code). */
export function SubmissionHistory({ problemId, refreshKey = 0 }) {
  const [page, setPage] = useState(0);
  const [data, setData] = useState({ content: [], totalElements: 0, totalPages: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [expanded, setExpanded] = useState(null);
  const [details, setDetails] = useState({});

  const load = useCallback(async () => {
    if (!problemId || typeof codeService.problemSubmissions !== "function") {
      setData({ content: [], totalElements: 0, totalPages: 0 });
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await codeService.problemSubmissions(problemId, {
        page, size: PAGE_SIZE, sort: "submittedAt,desc",
      });
      setData(pageOf(res));
    } catch (e) {
      setError(e.message || "Could not load submission history.");
    } finally {
      setLoading(false);
    }
  }, [problemId, page]);

  useEffect(() => { load(); }, [load, refreshKey]);

  useEffect(() => {
    setPage(0);
    setExpanded(null);
    setDetails({});
  }, [problemId]);

  const toggle = async (row) => {
    const id = row.id;
    setExpanded((prev) => (prev === id ? null : id));
    if (details[id] || row.sourceCode != null) return;
    if (typeof codeService.submissionDetail !== "function") return;
    try {
      const res = await codeService.submissionDetail(id);
      const d = unwrap(res);
      if (d) setDetails((m) => ({ ...m, [id]: d }));
    } catch {
      /* source code stays hidden if detail fails */
    }
  };

  if (loading && !data.content.length) {
    return <div className="flex items-center gap-2 p-4 text-xs text-sub"><Spinner size="sm" /> Loading submissions…</div>;
  }
  if (error) {
    return (
      <div className="p-4 text-xs text-danger">
        {error}
        <Button variant="outline" size="sm" className="ml-2" onClick={load}>Retry</Button>
      </div>
    );
  }
  if (!data.content.length) {
    return (
      <EmptyState
        title="No submissions yet"
        description="Click Submit Solution to judge your code against the official test cases."
      />
    );
  }

  return (
    <div className="space-y-2 p-1">
      {data.content.map((s) => {
        const isOpen = expanded === s.id;
        const detail = details[s.id] || s;
        return (
          <div key={s.id} className="rounded-lg border border-border bg-bg/50">
            <button
              type="button"
              onClick={() => toggle(s)}
              className="flex w-full flex-wrap items-center justify-between gap-2 px-3 py-2 text-left hover:bg-muted/50"
              aria-expanded={isOpen}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs">
                  <span className={`font-semibold ${verdictColor(s.verdict)}`}>
                    {VERDICT_LABEL[s.verdict] || s.verdict || "Pending"}
                  </span>
                  <span className="text-quiet">#{s.id}</span>
                </div>
                <div className="mt-0.5 text-[10px] text-quiet">
                  {LANGUAGE_LABEL[s.programmingLanguage] || s.programmingLanguage || "-"}
                  {s.totalTestCases != null ? ` · ${s.passedTestCases ?? 0}/${s.totalTestCases} tests` : ""}
                  {s.executionTime != null ? ` · ${s.executionTime}s` : ""}
                  {s.memoryUsed != null ? ` · ${formatKb(s.memoryUsed)}` : ""}
                </div>
              </div>
              <span className="text-[10px] text-quiet">{formatDateTime(s.submittedAt)}</span>
            </button>
            {isOpen && (
              <div className="border-t border-border px-3 py-2">
                <div className="mb-1 flex items-center justify-between text-[10px] uppercase tracking-wider text-quiet">
                  <span>Source code</span>
                  <span>{VERDICT_TONE[s.verdict] || "default"}</span>
                </div>
                {detail.sourceCode ? (
                  <pre className="max-h-64 overflow-auto whitespace-pre-wrap rounded-md border border-border bg-code-bg p-2 font-mono text-[11px] text-text">
                    {detail.sourceCode}
                  </pre>
                ) : (
                  <p className="text-xs text-sub">Source code is only visible to its owner.</p>
                )}
              </div>
            )}
          </div>
        );
      })}

      {data.totalPages > 1 && (
        <div className="flex items-center justify-between pt-1 text-[11px] text-sub">
          <span>Page {page + 1} of {data.totalPages} · {data.totalElements} total</span>
          <div className="flex gap-1">
            <Button variant="outline" size="sm" disabled={page === 0 || loading} onClick={() => setPage((p) => Math.max(0, p - 1))}>Previous</Button>
            <Button variant="outline" size="sm" disabled={page + 1 >= data.totalPages || loading} onClick={() => setPage((p) => p + 1)}>Next</Button>
          </div>
        </div>
      )}
    </div>
  );
}

function formatKb(kb) {
  if (kb == null) return "-";
  if (kb >= 1024) return `${(kb / 1024).toFixed(1)} MB`;
  return `${kb} KB`;
}

export default SubmissionHistory;

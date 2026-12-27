import { useState, useEffect, useCallback, useMemo } from "react";
import { Link } from "react-router-dom";
import { submissionService } from "../../services/submissionService";
import { questionService } from "../../services/questionService";
import { unwrapPage } from "../../services/api";
import { Card, CardContent } from "../../components/common/Card";
import { Button } from "../../components/common/Button";
import { Select } from "../../components/common/Input";
import { Input } from "../../components/common/Input";
import { Loading } from "../../components/common/Spinner";
import { EmptyState } from "../../components/common/EmptyState";
import { formatDateTime } from "../../utils/helpers";
import { VERDICT_LABEL, VERDICT_TONE, LANGUAGE_LABEL } from "../../utils/codeMeta";

const VERDICTS = [
  "ACCEPTED", "WRONG_ANSWER", "TIME_LIMIT_EXCEEDED", "MEMORY_LIMIT_EXCEEDED",
  "RUNTIME_ERROR", "COMPILATION_ERROR", "PENDING", "INTERNAL_ERROR",
];
const EXECUTION_STATUSES = ["PENDING", "PROCESSING", "COMPLETED", "FAILED", "INTERNAL_ERROR"];

const SIZE = 15;

export default function SubmissionsPage() {
  const [loading, setLoading] = useState(true);
  const [subs, setSubs] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [problemMap, setProblemMap] = useState(new Map());
  const [error, setError] = useState(null);

  const [page, setPage] = useState(0);
  const [verdict, setVerdict] = useState("");   // client-side filter on loaded rows
  const [language, setLanguage] = useState(""); // client-side filter
  const [executionStatus, setExecutionStatus] = useState(""); // client-side filter
  const [search, setSearch] = useState("");     // client-side title/id search
  const [sort, setSort] = useState("submittedAt,desc"); // server-side

  const [expanded, setExpanded] = useState(null); // submission id

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await submissionService.history({ page, size: SIZE, sort });
      const p = unwrapPage(res);
      setSubs(p.content || []);
      setTotal(p.totalElements || 0);
      setTotalPages(p.totalPages || 0);
    } catch (e) {
      setSubs([]);
      setError(e.message || "Could not load submissions.");
    } finally {
      setLoading(false);
    }
  }, [page, sort]);

  useEffect(() => { load(); }, [load]);

  // Problem titles aren't embedded in SubmissionDTO; join with real problem list.
  useEffect(() => {
    let cancelled = false;
    questionService
      .list({ page: 0, size: 200, sort: "id,asc" })
      .then((res) => {
        const p = unwrapPage(res);
        const m = new Map();
        (p.content || []).forEach((prob) => m.set(prob.id, prob));
        if (!cancelled) setProblemMap(m);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const languages = useMemo(() => [...new Set(subs.map((s) => s.programmingLanguage).filter(Boolean))].sort(), [subs]);

  // Attempt number per submission within the loaded page (chronological per problem).
  const attemptBySubmission = useMemo(() => {
    const counters = new Map();
    const result = new Map();
    [...subs]
      .sort((a, b) => new Date(a.submittedAt) - new Date(b.submittedAt))
      .forEach((s) => {
        const n = (counters.get(s.problemId) || 0) + 1;
        counters.set(s.problemId, n);
        result.set(s.id, n);
      });
    return result;
  }, [subs]);

  const filtered = useMemo(() => {
    let list = subs;
    if (verdict) list = list.filter((s) => s.verdict === verdict);
    if (language) list = list.filter((s) => s.programmingLanguage === language);
    if (executionStatus) list = list.filter((s) => s.executionStatus === executionStatus);
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter((s) => {
        const title = (problemMap.get(s.problemId)?.title || "").toLowerCase();
        return title.includes(q) || String(s.problemId || "").includes(q) || String(s.id).includes(q);
      });
    }
    return list;
  }, [subs, verdict, language, executionStatus, search, problemMap]);

  if (loading) return <Loading message="Loading submissions..." />;

  return (
    <div className="space-y-6">
      <div className="page-head">
        <div>
          <span className="kicker">Your work</span>
          <h1>Submission history</h1>
          <p>Every solution you've submitted, its verdict, execution time, and memory.</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-2 flex-wrap">
        <Input placeholder="Search problem..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full sm:w-56" aria-label="Search submissions" />
        <Select placeholder="All verdicts" value={verdict} onChange={(e) => setVerdict(e.target.value)} options={VERDICTS.map((v) => ({ value: v, label: VERDICT_LABEL[v] || v }))} className="w-full sm:w-48" aria-label="Verdict filter" />
        <Select placeholder="All languages" value={language} onChange={(e) => setLanguage(e.target.value)} options={[...new Set([...languages, ...Object.keys(LANGUAGE_LABEL)])].sort().map((l) => ({ value: l, label: LANGUAGE_LABEL[l] || l }))} className="w-full sm:w-44" aria-label="Language filter" />
        <Select placeholder="All statuses" value={executionStatus} onChange={(e) => setExecutionStatus(e.target.value)} options={EXECUTION_STATUSES.map((s) => ({ value: s, label: s }))} className="w-full sm:w-44" aria-label="Status filter" />
        <Select value={sort} onChange={(e) => { setSort(e.target.value); setPage(0); }} options={[{ value: "submittedAt,desc", label: "Newest" }, { value: "submittedAt,asc", label: "Oldest" }]} className="w-full sm:w-40" aria-label="Sort" />
      </div>
      <p className="text-xs text-quiet">Verdict / language / status filters apply to the currently loaded page; sorting and paging are server-side.</p>

      {error ? (
        <EmptyState title="Could not load submissions" description={error} action={<Button variant="outline" onClick={load}>Retry</Button>} />
      ) : filtered.length === 0 ? (
        <EmptyState
          title={subs.length === 0 ? "No submissions yet" : "No matching submissions"}
          description={subs.length === 0 ? "Submit a solution to see your history here." : "Try clearing filters or checking another page."}
          action={subs.length === 0 ? <Link to="/learning" className="btn primary">Go to My Learning</Link> : <Button variant="outline" onClick={() => { setVerdict(""); setLanguage(""); setExecutionStatus(""); setSearch(""); }}>Clear filters</Button>}
        />
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="table" style={{ overflowX: "auto" }}>
              <div className="row labels row--7" style={{ minWidth: 960 }}>
                <span>Problem</span><span>Language</span><span>Verdict</span><span>Attempt</span><span>Time</span><span>Memory</span><span>Submitted</span>
              </div>
              {filtered.map((s) => {
                const problem = problemMap.get(s.problemId);
                const isOpen = expanded === s.id;
                return (
                  <div key={s.id} style={{ minWidth: 960 }}>
                    <button className="row row--7" onClick={() => setExpanded(isOpen ? null : s.id)} aria-expanded={isOpen} style={{ width: "100%", cursor: "pointer", background: isOpen ? "var(--muted)" : undefined }}>
                      <span>
                        <strong>{problem?.title || `Problem #${s.problemId}`}</strong>
                        <small>#{s.id}{problem?.difficulty ? ` · ${problem.difficulty}` : ""}</small>
                      </span>
                      <span>{LANGUAGE_LABEL[s.programmingLanguage] || s.programmingLanguage || "-"}</span>
                      <span><span className={`difficulty ${VERDICT_TONE[s.verdict] === "accepted" ? "easy" : VERDICT_TONE[s.verdict] === "pending" ? "pending" : "hard"}`}>{VERDICT_LABEL[s.verdict] || s.verdict || "PENDING"}</span></span>
                      <span>#{attemptBySubmission.get(s.id) || "-"}</span>
                      <span>{s.executionTime != null ? `${s.executionTime}s` : "-"}</span>
                      <span>{s.memoryUsed != null ? formatKb(s.memoryUsed) : "-"}</span>
                      <span>{formatDateTime(s.submittedAt)}</span>
                    </button>
                    {isOpen && <SubmissionDetail submission={s} problem={problem} />}
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {total > SIZE && (
        <div className="flex items-center justify-between flex-wrap gap-2">
          <p className="text-sm text-text">Page {page + 1}{totalPages ? ` of ${totalPages}` : ""} · {total} total</p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</Button>
            <Button variant="outline" size="sm" disabled={page + 1 >= totalPages || (page + 1) * SIZE >= total} onClick={() => setPage(page + 1)}>Next</Button>
          </div>
        </div>
      )}
    </div>
  );
}

function SubmissionDetail({ submission, problem }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="p-4 space-y-3 border-b border-border" style={{ borderTop: "1px solid var(--border)", background: "var(--muted)" }}>
      <div className="flex flex-wrap gap-3 text-xs text-sub">
        <span>Verdict: <strong className="text-text-h">{VERDICT_LABEL[submission.verdict] || submission.verdict}</strong></span>
        <span>Status: <strong className="text-text-h">{submission.executionStatus || "-"}</strong></span>
        {submission.totalTestCases != null && <span>Tests: <strong className="text-text-h">{submission.passedTestCases ?? 0}/{submission.totalTestCases}</strong></span>}
        {submission.judge0LanguageId != null && <span>Judge0 language id: {submission.judge0LanguageId}</span>}
        {submission.contestId != null && <span>Contest #{submission.contestId}</span>}
      </div>
      {problem?.title && <Link to={`/questions/${problem.id}`} className="text-xs text-accent hover:underline">Open problem →</Link>}
      {submission.sourceCode ? (
        <div>
          <div className="flex items-center justify-between mb-1">
            <span className="text-[11px] uppercase tracking-wider text-sub">Source code</span>
            <Button variant="ghost" size="sm" onClick={async () => { try { await navigator.clipboard.writeText(submission.sourceCode); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* ignore */ } }}>{copied ? "Copied" : "Copy"}</Button>
          </div>
          <pre className="rounded-md bg-code-bg border border-border p-3 text-xs overflow-x-auto whitespace-pre-wrap max-h-96" style={{ maxHeight: 384, overflowY: "auto" }}>{submission.sourceCode}</pre>
        </div>
      ) : (
        <p className="text-xs text-sub">Source code not available.</p>
      )}
    </div>
  );
}

function formatKb(kb) {
  if (kb == null) return "-";
  if (kb >= 1024) return `${(kb / 1024).toFixed(1)} MB`;
  return `${kb} KB`;
}

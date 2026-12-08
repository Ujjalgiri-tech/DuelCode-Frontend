import { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { questionService } from "../../services/questionService";
import { submissionService } from "../../services/submissionService";
import { moduleService } from "../../services/moduleService";
import { unwrap, unwrapPage } from "../../services/api";
import { Button } from "../../components/common/Button";
import { Input } from "../../components/common/Input";
import { Select } from "../../components/common/Input";
import { Badge } from "../../components/common/Badge";
import { Loading } from "../../components/common/Spinner";
import { EmptyState } from "../../components/common/EmptyState";
import { difficultyColor } from "../../utils/helpers";
import { Search, Code2, Clock, CheckCircle2, Circle } from "lucide-react";

const DIFFICULTIES = ["EASY", "MEDIUM", "HARD"];
const SIZE = 12;

const SORTS = [
  { value: "createdAt,desc", label: "Newest" },
  { value: "createdAt,asc", label: "Oldest" },
  { value: "title,asc", label: "Title A–Z" },
  { value: "title,desc", label: "Title Z–A" },
  { value: "difficulty,asc", label: "Easiest first" },
  { value: "difficulty,desc", label: "Hardest first" },
  { value: "id,asc", label: "Problem number" },
];

export default function QuestionsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [problems, setProblems] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [solvedIds, setSolvedIds] = useState(new Set());
  const [modules, setModules] = useState([]);

  const page = clampInt(searchParams.get("page"), 0, 10000, 0);
  const search = searchParams.get("title") || searchParams.get("search") || "";
  const difficulty = searchParams.get("difficulty") || "";
  const moduleId = searchParams.get("moduleId") || "";
  const sort = searchParams.get("sort") || "createdAt,desc";
  const solvedFilter = searchParams.get("solved") || ""; // "", "solved", "unsolved"
  const tagFilter = searchParams.get("tag") || "";

  const setParam = (key, value, resetPage = true) => {
    const next = new URLSearchParams(searchParams);
    if (value === "" || value == null) next.delete(key);
    else next.set(key, value);
    if (resetPage) next.delete("page");
    setSearchParams(next, { replace: true });
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await questionService.list({
        page, size: SIZE, sort,
        title: search || undefined,
        difficulty: difficulty || undefined,
        moduleId: moduleId || undefined,
      });
      const p = unwrapPage(res);
      setProblems(p.content || []);
      setTotal(p.totalElements || 0);
      setTotalPages(p.totalPages || 0);
    } catch (e) {
      console.error(e);
      setProblems([]);
      setTotal(0);
      setError(e.message || "Could not load problems.");
    } finally {
      setLoading(false);
    }
  }, [page, search, difficulty, moduleId, sort]);

  useEffect(() => { load(); }, [load]);

  // Solved indicators from real accepted submissions
  useEffect(() => {
    let cancelled = false;
    submissionService
      .solved()
      .then((res) => {
        const list = unwrap(res) || [];
        if (!cancelled) setSolvedIds(new Set(list.map((s) => s.problemId ?? s.questionId).filter(Boolean)));
      })
      .catch(() => { if (!cancelled) setSolvedIds(new Set()); });
    return () => { cancelled = true; };
  }, []);

  // Modules for category filtering (topic filter)
  useEffect(() => {
    let cancelled = false;
    moduleService.list().then((res) => { if (!cancelled) setModules(unwrap(res) || []); }).catch(() => {});
    return () => { cancelled = true; };
  }, []);

  // Client-side refinements on currently loaded page (backend filters only title/difficulty/module)
  const visibleProblems = useMemo(() => {
    let list = problems;
    if (solvedFilter === "solved") list = list.filter((p) => solvedIds.has(p.id));
    if (solvedFilter === "unsolved") list = list.filter((p) => !solvedIds.has(p.id));
    if (tagFilter) list = list.filter((p) => (p.tags || []).includes(tagFilter));
    return list;
  }, [problems, solvedFilter, solvedIds, tagFilter]);

  const availableTags = useMemo(() => {
    const tags = new Set();
    problems.forEach((p) => (p.tags || []).forEach((t) => tags.add(t)));
    return [...tags].sort().slice(0, 30);
  }, [problems]);

  const filtersActive = search || difficulty || moduleId || sort !== "createdAt,desc" || solvedFilter || tagFilter;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text-h">Problem library</h1>
          <p className="text-sm text-text">Practice problems across modules; pick a language and solve.</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-2">
        <div className="flex flex-col sm:flex-row gap-2 w-full">
          <Input
            placeholder="Search problems by title..."
            value={search}
            onChange={(e) => setParam("title", e.target.value)}
            leftIcon={<Search size={18} strokeWidth={1.5} />}
            className="w-full sm:w-64"
            aria-label="Search problems"
          />
          <Select
            placeholder="All difficulties"
            value={difficulty}
            onChange={(e) => setParam("difficulty", e.target.value)}
            options={DIFFICULTIES.map((d) => ({ value: d, label: d[0] + d.slice(1).toLowerCase() }))}
            className="w-full sm:w-48"
            aria-label="Difficulty filter"
          />
          <Select
            placeholder="All topics"
            value={moduleId}
            onChange={(e) => setParam("moduleId", e.target.value)}
            options={modules.map((m) => ({ value: String(m.id), label: m.name }))}
            className="w-full sm:w-52"
            aria-label="Topic filter"
          />
          <Select
            value={sort}
            onChange={(e) => setParam("sort", e.target.value)}
            options={SORTS}
            className="w-full sm:w-48"
            aria-label="Sort"
          />
          <Select
            placeholder="All status"
            value={solvedFilter}
            onChange={(e) => setParam("solved", e.target.value)}
            options={[{ value: "solved", label: "Solved" }, { value: "unsolved", label: "Unsolved" }]}
            className="w-full sm:w-40"
            aria-label="Solved filter"
          />
        </div>
        {availableTags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 items-center">
            <span className="text-xs text-sub mr-1">Tags on this page:</span>
            {availableTags.map((t) => (
              <button
                key={t}
                onClick={() => setParam("tag", tagFilter === t ? "" : t)}
                className={`text-xs rounded-full border px-2 py-0.5 transition-colors ${tagFilter === t ? "border-accent bg-accent-bg text-accent" : "border-border text-sub hover:border-accent"}`}
              >
                {t}
              </button>
            ))}
          </div>
        )}
        {filtersActive && (
          <div>
            <Button variant="ghost" size="sm" onClick={() => setSearchParams(new URLSearchParams(), { replace: true })}>Clear filters</Button>
          </div>
        )}
      </div>

      {/* Results */}
      {loading ? (
        <Loading message="Loading problems..." />
      ) : error ? (
        <EmptyState title="Could not load problems" description={error} action={<Button variant="outline" onClick={load}>Retry</Button>} />
      ) : visibleProblems.length === 0 ? (
        <EmptyState
          title="No problems match"
          description={filtersActive ? "Try adjusting your search or filters." : "The problem bank is empty. Check back later."}
          action={filtersActive ? <Button variant="outline" onClick={() => setSearchParams(new URLSearchParams(), { replace: true })}>Clear filters</Button> : null}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleProblems.map((p) => (
            <ProblemCard key={p.id} problem={p} solved={solvedIds.has(p.id)} onOpen={() => navigate(`/questions/${p.id}`)} />
          ))}
        </div>
      )}

      {/* Pagination */}
      {total > SIZE && !loading && (
        <div className="flex items-center justify-between flex-wrap gap-2">
          <p className="text-sm text-text">
            Page {page + 1}{totalPages ? ` of ${totalPages}` : ""} · {total} total{visibleProblems.length !== problems.length ? ` · ${visibleProblems.length} shown on this page` : ""}
          </p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setParam("page", String(page - 1), false)}>Previous</Button>
            <Button variant="outline" size="sm" disabled={(page + 1) * SIZE >= total || (totalPages ? page + 1 >= totalPages : false)} onClick={() => setParam("page", String(page + 1), false)}>Next</Button>
          </div>
        </div>
      )}
    </div>
  );
}

function ProblemCard({ problem, solved, onOpen }) {
  return (
    <div
      onClick={onOpen}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onOpen(); } }}
      role="button"
      tabIndex={0}
      className="card cursor-pointer hover:border-accent transition-colors group"
    >
      <div className="p-4 pb-3">
        <div className="flex items-start justify-between gap-2 mb-2">
          <h3 className="font-semibold text-text-h group-hover:text-accent leading-snug">{problem.title}</h3>
          <Badge variant={difficultyColor(problem.difficulty)}>{problem.difficulty}</Badge>
        </div>
        <p className="text-sm text-text line-clamp-2 mb-3">{stripMarkdown(problem.description || "")}</p>
        <div className="flex flex-wrap items-center gap-1.5 mb-3">
          {problem.moduleName && <span className="text-xs text-sub border border-border rounded-full px-2 py-0.5">{problem.moduleName}</span>}
          {(problem.tags || []).slice(0, 3).map((t) => <Badge key={t}>{t}</Badge>)}
        </div>
        <div className="flex items-center justify-between text-xs text-sub">
          <span className="flex items-center gap-1.5">
            {solved ? <CheckCircle2 size={14} className="text-success" aria-label="Solved" /> : <Circle size={14} className="text-quiet" aria-label="Unsolved" />}
            {solved ? "Solved" : "Unsolved"}
          </span>
          <span className="flex items-center gap-1"><Clock size={12} /> {problem.timeLimit || 2}s</span>
        </div>
      </div>
      <footer className="p-3 pt-2 border-t border-border" style={{ borderTop: "1px solid var(--border)" }}>
        <Button
          variant="outline"
          size="sm"
          onClick={(e) => { e.stopPropagation(); onOpen(); }}
          className="w-full"
        >
          <Code2 size={16} /> {solved ? "Review" : "Solve"}
        </Button>
      </footer>
    </div>
  );
}

function stripMarkdown(text) {
  return String(text).replace(/[#*_`>[\]]/g, "").replace(/\n+/g, " ").trim();
}

function clampInt(raw, min, max, fallback) {
  const n = Number.parseInt(raw, 10);
  if (Number.isNaN(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

export { ProblemCard };

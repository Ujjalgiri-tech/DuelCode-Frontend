import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { submissionService } from "../../services/submissionService";
import { questionService } from "../../services/questionService";
import { unwrap, unwrapPage } from "../../services/api";
import { Icon } from "../../components/common/Icon";
import { Loading } from "../../components/common/Spinner";
import { EmptyState } from "../../components/common/EmptyState";
import { Button } from "../../components/common/Button";
import { formatDateTime } from "../../utils/helpers";
import { LANGUAGE_LABEL } from "../../utils/codeMeta";

export default function SolvedPage() {
  const [loading, setLoading] = useState(true);
  const [subs, setSubs] = useState([]);       // accepted submissions
  const [problems, setProblems] = useState([]); // known problems
  const [error, setError] = useState(null);

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const [solvedRes, probsRes] = await Promise.allSettled([
        submissionService.solved(),
        questionService.list({ page: 0, size: 200, sort: "id,asc" }),
      ]);
      if (solvedRes.status === "fulfilled") setSubs(unwrap(solvedRes.value) || []);
      else throw solvedRes.reason;
      if (probsRes.status === "fulfilled") setProblems(unwrapPage(probsRes.value).content || []);
    } catch (e) {
      console.error(e);
      setError(e.message || "Could not load solved problems.");
    } finally { setLoading(false); }
  }

  // one row per distinct accepted problem
  const solvedProblems = [];
  const seen = new Set();
  const attemptsByProblem = {};
  subs.forEach((s) => { attemptsByProblem[s.problemId] = (attemptsByProblem[s.problemId] || 0) + 1; });
  const firstAccepted = new Map();
  subs.forEach((s) => {
    if (!s.problemId || seen.has(s.problemId)) return;
    seen.add(s.problemId);
    firstAccepted.set(s.problemId, s);
  });
  firstAccepted.forEach((s, problemId) => {
    const problem = problems.find((p) => p.id === problemId);
    solvedProblems.push({
      problemId,
      title: problem?.title || `Problem #${problemId}`,
      difficulty: problem?.difficulty || null,
      moduleName: problem?.moduleName || null,
      tags: problem?.tags || [],
      language: s.programmingLanguage,
      submittedAt: s.submittedAt,
      attempts: attemptsByProblem[problemId] || 1,
      slug: problem?.slug,
    });
  });
  solvedProblems.sort((a, b) => (b.submittedAt || "").localeCompare(a.submittedAt || ""));

  const knownSolved = problems.filter((p) => seen.has(p.id));
  const byDifficulty = { EASY: 0, MEDIUM: 0, HARD: 0 };
  knownSolved.forEach((p) => { if (byDifficulty[p.difficulty] != null) byDifficulty[p.difficulty]++; });

  const totalSolved = solvedProblems.length;

  if (loading) return <Loading message="Loading solved problems..." />;

  return (
    <>
      <div className="page-head">
        <div>
          <span className="kicker">Your progress</span>
          <h1>Solved problems</h1>
          <p>Problems you've solved with at least one accepted submission.</p>
        </div>
        <div className="solved-ring">
          <strong>{totalSolved}</strong>
          <small>total solved</small>
        </div>
      </div>

      {error ? (
        <EmptyState title="Could not load solved problems" description={error} action={<Button variant="outline" onClick={load}>Retry</Button>} />
      ) : (
        <>
          <div className="summaries">
            {[["Easy", byDifficulty.EASY], ["Medium", byDifficulty.MEDIUM], ["Hard", byDifficulty.HARD]].map(([x, n]) => {
              // denominator only counts known problems of that difficulty in loaded bank
              const key = x === "Easy" ? "EASY" : x === "Medium" ? "MEDIUM" : "HARD";
              const total = problems.filter((p) => p.difficulty === key).length;
              return (
                <article key={x}>
                  <small>{x}</small>
                  <strong>{n}</strong>
                  <div className="progress"><i style={{ width: total ? `${Math.round((n / total) * 100)}%` : "0%" }} /></div>
                  {total > 0 && <small style={{ clear: "right" }}>of {total}</small>}
                </article>
              );
            })}
          </div>

          <section className="card table-card">
            <header>
              <div><h2>Accepted solutions</h2><p>One row per solved problem, with your accepted submission</p></div>
              <Link to="/questions" className="text-xs text-accent hover:underline">Browse problems</Link>
            </header>
            {solvedProblems.length === 0 ? (
              <div className="p-4"><EmptyState title="No accepted submissions yet" description="Solve problems to see them here." /></div>
            ) : (
              <div className="table" style={{ overflowX: "auto" }}>
                <div className="row labels row--5" style={{ minWidth: 640 }}><span>Problem</span><span>Difficulty</span><span>Language</span><span>Solved at</span><span>Attempts</span></div>
                {solvedProblems.map((s) => (
                  <Link to={`/questions/${s.problemId}`} className="row row--5" key={s.problemId} style={{ minWidth: 640 }}>
                    <span><strong>{s.title}</strong><small>{s.moduleName || `#${s.problemId}`}</small></span>
                    <span><span className={`difficulty ${(s.difficulty || "default").toLowerCase()}`}>{s.difficulty || "?"}</span></span>
                    <span>{LANGUAGE_LABEL[s.language] || s.language || "-"}</span>
                    <span>{formatDateTime(s.submittedAt)}</span>
                    <span className="flex items-center justify-between">{s.attempts}<Icon name="chevron" size={15} /></span>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </>
  );
}

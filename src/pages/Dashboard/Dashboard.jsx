import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { submissionService } from "../../services/submissionService";
import { questionService } from "../../services/questionService";
import { recommendationService } from "../../services/recommendationService";
import { unwrap, unwrapPage } from "../../services/api";
import { Card, CardHeader, CardTitle, CardContent } from "../../components/common/Card";
import { Badge } from "../../components/common/Badge";
import { Icon } from "../../components/common/Icon";
import { Loading } from "../../components/common/Spinner";
import { EmptyState } from "../../components/common/EmptyState";
import { formatDateTime, verdictColor } from "../../utils/helpers";

export default function DashboardPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [subs, setSubs] = useState([]);
  const [problems, setProblems] = useState([]);
  const [totalProblems, setTotalProblems] = useState(0);
  const [recommended, setRecommended] = useState(null);
  const [error, setError] = useState(null);

  async function loadData() {
    setLoading(true);
    setError(null);
    const results = await Promise.allSettled([
      submissionService.history({ page: 0, size: 100, sort: "submittedAt,desc" }),
      questionService.list({ page: 0, size: 200, sort: "id,asc" }),
      recommendationService.next(),
    ]);

    const subsPage = results[0].status === "fulfilled" ? unwrapPage(results[0].value) : { content: [] };
    const probsPage = results[1].status === "fulfilled" ? unwrapPage(results[1].value) : { content: [], totalElements: 0 };
    const recommendation = results[2].status === "fulfilled" ? unwrap(results[2].value) : null;

    setSubs(subsPage.content || []);
    setProblems(probsPage.content || []);
    setTotalProblems(probsPage.totalElements || (probsPage.content || []).length || 0);
    setRecommended(recommendation || pickRecommended(probsPage.content || [], subsPage.content || []));
    if (results[0].status === "rejected" && results[1].status === "rejected") {
      setError(results[0].reason?.message || "Could not load dashboard data.");
    }
    setLoading(false);
  }

  useEffect(() => { loadData(); }, []);

  const stats = computeStats(subs);
  const recent = subs.slice(0, 8);

  if (loading) return <Loading message="Loading dashboard..." />;

  return (
    <>
      <div className="welcome">
        <div>
          <span className="kicker">{new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}</span>
          <h1>Welcome back, {user?.fullName || user?.username}.</h1>
          <p>{subs.length ? "Here's your progress across DuelCode." : "Start solving problems to build your progress."}</p>
        </div>
        <Link to="/questions" className="btn primary"><Icon name="play" size={16} /> Practice</Link>
      </div>

      {error && (
        <Card className="mb-4"><CardContent><p className="text-sm text-danger">{error}</p></CardContent></Card>
      )}

      <div className="stats">
        <StatCard icon="check" label="Problems solved" value={stats.solved} detail={`${totalProblems ? Math.round((stats.solved / totalProblems) * 100) : 0}% of problem bank`} />
        <StatCard icon="target" label="Accuracy" value={stats.accuracy + "%"} detail={`${stats.accepted} accepted of ${stats.total}`} />
        <StatCard icon="terminal" label="Total submissions" value={stats.total} detail={`${stats.attemptedProblems} problems attempted`} />
        <StatCard icon="chart" label="Problems attempted" value={stats.attemptedProblems} detail={`${stats.acceptedProblems} with accepted solutions`} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mt-4">
        {/* Recommended */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2"><Icon name="sparkle" size={16} /> Recommended for you</CardTitle>
          </CardHeader>
          <CardContent>
            {recommended ? (
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <span className={`difficulty ${(recommended.difficulty || "").toLowerCase()}`}>{recommended.difficulty || "?"}</span>
                  {recommended.moduleName && <span className="text-xs text-sub">{recommended.moduleName}</span>}
                </div>
                <h3 className="font-semibold text-text-h">{recommended.title}</h3>
                {recommended.description && (
                  <p className="text-sm text-sub line-clamp-4">{stripMarkdown(recommended.description)}</p>
                )}
                {recommended.tags?.length ? (
                  <div className="flex flex-wrap gap-1">
                    {recommended.tags.slice(0, 4).map((t) => <Badge key={t}>{t}</Badge>)}
                  </div>
                ) : null}
                <Link to={`/questions/${recommended.id}`} className="btn primary w-full">Solve <Icon name="arrow" size={14} /></Link>
              </div>
            ) : (
              <EmptyState title="No recommendation yet" description="Solve a few problems and we'll suggest what to tackle next." />
            )}
          </CardContent>
        </Card>

        {/* Progress by difficulty */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Progress by difficulty</CardTitle>
            <Link to="/solved" className="text-xs text-accent hover:underline">View solved</Link>
          </CardHeader>
          <CardContent className="space-y-4">
            {["EASY", "MEDIUM", "HARD"].map((d) => {
              const total = problems.filter((p) => p.difficulty === d).length;
              const solved = countSolved(subs, problems, d);
              const pct = total ? Math.round((solved / total) * 100) : 0;
              return (
                <div key={d}>
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className={`difficulty ${d.toLowerCase()}`}>{d}</span>
                    <span className="text-sub text-xs">{solved} / {total} solved</span>
                  </div>
                  <div className="progress"><i style={{ width: `${pct}%` }} /></div>
                </div>
              );
            })}
            <p className="text-xs text-quiet">Based on loaded problem bank and your accepted submissions.</p>
          </CardContent>
        </Card>
      </div>

      <section className="card mt-4" style={{ marginTop: 28 }}>
        <header>
          <div><h2>Recent submissions</h2><p>Your latest activity</p></div>
          <Link to="/submissions" className="text-xs text-accent hover:underline">View all</Link>
        </header>
        {recent.length === 0 ? (
          <div className="p-4"><EmptyState title="No submissions yet" description="Submit your first solution to see it here." /></div>
        ) : (
          <div className="table" style={{ overflowX: "auto" }}>
            <div className="row labels" style={{ minWidth: 560 }}><span>Problem</span><span>Language</span><span>Verdict</span><span>Time</span><span>Memory</span></div>
            {recent.map((s) => {
              const problem = problems.find((p) => p.id === s.problemId);
              return (
                <Link to={s.problemId ? `/questions/${s.problemId}` : "/submissions"} className="row" key={s.id} style={{ minWidth: 560 }}>
                  <span><strong>{problem?.title || `Problem #${s.problemId}`}</strong><small>{formatDateTime(s.submittedAt)}</small></span>
                  <span>{languageLabel(s.programmingLanguage)}</span>
                  <span><span className={`difficulty ${verdictColor(s.verdict)}`}>{s.verdict || "PENDING"}</span></span>
                  <span>{s.executionTime != null ? `${s.executionTime}s` : "-"}</span>
                  <span>{s.memoryUsed != null ? formatKb(s.memoryUsed) : "-"}</span>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}

function StatCard({ icon, label, value, detail }) {
  return (
    <article>
      <span><Icon name={icon} /></span>
      <div>
        <small>{label}</small>
        <strong>{value}</strong>
        <em>{detail}</em>
      </div>
    </article>
  );
}

function computeStats(subs) {
  const accepted = subs.filter((s) => s.verdict === "ACCEPTED");
  const attemptedProblems = new Set(subs.map((s) => s.problemId).filter(Boolean)).size;
  const acceptedProblems = new Set(accepted.map((s) => s.problemId).filter(Boolean)).size;
  const total = subs.length;
  const accuracy = total ? Math.round((accepted.length / total) * 100) : 0;
  return {
    total,
    accepted: accepted.length,
    accuracy,
    attemptedProblems,
    acceptedProblems,
  };
}

function countSolved(subs, problems, difficulty) {
  const accepted = new Set(subs.filter((s) => s.verdict === "ACCEPTED").map((s) => s.problemId).filter(Boolean));
  return problems.filter((p) => p.difficulty === difficulty && accepted.has(p.id)).length;
}

function pickRecommended(problems, subs) {
  if (!problems.length) return null;
  const solvedIds = new Set(subs.filter((s) => s.verdict === "ACCEPTED").map((s) => s.problemId));
  const unsolved = problems.filter((p) => !solvedIds.has(p.id));
  const pool = unsolved.length ? unsolved : problems;
  const order = { EASY: 0, MEDIUM: 1, HARD: 2 };
  return [...pool].sort((a, b) => (order[a.difficulty] ?? 1) - (order[b.difficulty] ?? 1))[0] || null;
}

function stripMarkdown(text) {
  return String(text).replace(/[#*_`>\-[\]]/g, "").replace(/\n+/g, " ").trim();
}

function languageLabel(lang) {
  const map = { C: "C", CPP: "C++", JAVA: "Java", PYTHON: "Python 3", JAVASCRIPT: "JavaScript" };
  return map[(lang || "").toUpperCase()] || lang || "-";
}

function formatKb(kb) {
  if (kb == null) return "-";
  if (kb >= 1024) return `${(kb / 1024).toFixed(1)} MB`;
  return `${kb} KB`;
}

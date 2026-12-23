import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { skillService } from "../../services/skillService";
import { learningService } from "../../services/learningService";
import { unwrap } from "../../services/api";
import { Card, CardHeader, CardTitle, CardContent } from "../../components/common/Card";
import { Badge } from "../../components/common/Badge";
import { Loading } from "../../components/common/Spinner";
import { EmptyState, Alert } from "../../components/common/EmptyState";
import { difficultyColor } from "../../utils/helpers";
import { CONFIDENCE_LABEL, TREND_LABEL, LANGUAGE_LABEL } from "../../utils/codeMeta";

const TREND_TONE = {
  IMPROVING: "accepted",
  STABLE: "pending",
  DECLINING: "rejected",
  NEEDS_PRACTICE: "rejected",
  LEARNING: "pending",
  INSUFFICIENT_DATA: "default",
};

function pct(v) {
  if (v == null) return "—";
  return `${Math.round(Number(v) * 10) / 10}%`;
}

function formatSeconds(sec) {
  if (sec == null) return "—";
  const s = Math.max(0, Math.round(Number(sec)));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${r}s`;
  return `${r}s`;
}

function formatKb(kb) {
  if (kb == null) return "—";
  if (kb >= 1024) return `${(kb / 1024).toFixed(1)} MB`;
  return `${Math.round(kb)} KB`;
}

/**
 * Skill analytics dashboard: coding performance, per-skill sliding-window
 * ratings, adaptive next-best-challenge recommendations and progress. Every
 * value comes from the backend /api/skills/overview and /api/learning data.
 */
export default function SkillAnalyticsPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [overview, setOverview] = useState(null);
  const [progress, setProgress] = useState(null);
  const [levelMap, setLevelMap] = useState(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await skillService.overview();
      setOverview(unwrap(res) || null);
    } catch (e) {
      setError(e.message || "Could not load skill analytics.");
    } finally {
      setLoading(false);
    }
    // Supplementary real progress data (best-effort; analytics still render without it).
    try {
      const p = await learningService.progress();
      setProgress(unwrap(p) || null);
    } catch { /* optional */ }
    try {
      const m = await learningService.levelMap();
      setLevelMap(unwrap(m) || null);
    } catch { /* optional */ }
  };

  useEffect(() => { load(); }, []);

  const skills = overview?.skills || [];
  const perf = overview?.performance || {};
  const recs = overview?.recommendations || [];

  const xpEarned = useMemo(() => {
    const nodes = levelMap?.levels || [];
    return nodes.reduce((sum, n) => sum + (Number(n.xpEarned) || 0), 0);
  }, [levelMap]);

  const completedLevels = useMemo(() => {
    const nodes = levelMap?.levels || [];
    return nodes.filter((n) => String(n.status || "").toUpperCase() === "COMPLETED" || String(n.status || "").toUpperCase() === "MASTERED").length;
  }, [levelMap]);

  const weeklySubmissions = useMemo(() => {
    const timeline = progress?.timeline || [];
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 7);
    return timeline
      .filter((t) => t.date && new Date(t.date) >= cutoff)
      .reduce((sum, t) => sum + (Number(t.submissions) || 0), 0);
  }, [progress]);

  const improving = skills.filter((s) => s.trend === "IMPROVING");
  const needsPractice = skills.filter((s) => s.trend === "NEEDS_PRACTICE" || s.trend === "DECLINING" || (s.confidence !== "INSUFFICIENT_DATA" && (s.accuracy ?? 100) < 60));
  const insufficient = skills.filter((s) => s.confidence === "INSUFFICIENT_DATA" || s.trend === "INSUFFICIENT_DATA");
  const hasAnyData = (perf.totalOfficialSubmissions || 0) > 0 || skills.length > 0;

  if (loading) return <Loading message="Loading skill analytics..." />;

  return (
    <div className="space-y-5">
      <div className="page-head">
        <div>
          <span className="kicker">Skill analytics</span>
          <h1>Coding performance dashboard</h1>
          <p>Every number is calculated from your real judged submissions and coding sessions.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/questions" className="btn primary">Practice problems</Link>
          <Link to="/progress" className="btn secondary">Learning progress</Link>
        </div>
      </div>

      {error && <Alert type="error">{error}</Alert>}

      {!hasAnyData && !error ? (
        <Card>
          <CardContent>
            <EmptyState
              title="No analytics yet"
              description="Submit your first solution and your coding performance, skill ratings and recommendations will appear here."
              action={<Link to="/questions" className="btn primary">Browse problems</Link>}
            />
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="stats">
            <Stat icon="target" label="Problems attempted" value={perf.totalProblemsAttempted ?? 0} detail={`${perf.totalOfficialSubmissions ?? 0} official submissions`} />
            <Stat icon="check" label="Unique problems solved" value={perf.uniqueProblemsSolved ?? 0} detail={`${perf.acceptedSubmissions ?? 0} accepted`} />
            <Stat icon="chart" label="Acceptance rate" value={pct(perf.acceptanceRate)} detail={`Recent accuracy ${pct(perf.recentAccuracy)}`} />
            <Stat icon="flame" label="Current streak" value={`${perf.currentStreakDays ?? 0}d`} detail={`${perf.activeDays ?? 0} active day(s)`} />
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            <Card className="xl:col-span-2">
              <CardHeader><CardTitle className="text-base">Skill Intelligence</CardTitle></CardHeader>
              <CardContent>
                {skills.length === 0 ? (
                  <p className="text-sm text-sub">
                    No eligible skill attempts yet. Compilation errors and internal errors are not counted as skill attempts.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs" style={{ borderCollapse: "collapse", minWidth: 660 }}>
                      <thead>
                        <tr className="text-[10px] uppercase tracking-wider text-quiet">
                          <th className="py-2 pr-3">Skill</th>
                          <th className="py-2 pr-3">Accuracy</th>
                          <th className="py-2 pr-3">Mastery</th>
                          <th className="py-2 pr-3">Confidence</th>
                          <th className="py-2 pr-3">Trend</th>
                          <th className="py-2 pr-3">Samples</th>
                        </tr>
                      </thead>
                      <tbody>
                        {skills.map((s) => {
                          const insufficientData = s.confidence === "INSUFFICIENT_DATA";
                          return (
                            <tr key={s.skill} className="border-t border-border">
                              <td className="py-2.5 pr-3 font-medium text-text-h">{s.skill}</td>
                              <td className="py-2.5 pr-3">
                                {insufficientData ? (
                                  <span className="text-quiet">Insufficient Data</span>
                                ) : (
                                  <div>
                                    <span className="text-text-h">{pct(s.accuracy)}</span>
                                    <div className="mt-1 h-1.5 w-28 overflow-hidden rounded-full bg-muted">
                                      <div className="h-full rounded-full bg-accent" style={{ width: `${Math.max(2, Math.min(100, s.accuracy || 0))}%` }} />
                                    </div>
                                  </div>
                                )}
                              </td>
                              <td className="py-2.5 pr-3">
                                {insufficientData ? <span className="text-quiet">Not Rated</span> : <span className="font-semibold text-text-h">{Math.round(s.mastery ?? 0)}</span>}
                              </td>
                              <td className="py-2.5 pr-3 text-sub">{CONFIDENCE_LABEL[s.confidence] || s.confidence}</td>
                              <td className="py-2.5 pr-3">
                                <Badge variant={TREND_TONE[s.trend] || "default"}>{TREND_LABEL[s.trend] || s.trend}</Badge>
                              </td>
                              <td className="py-2.5 pr-3 text-sub">
                                {s.sampleCount ?? 0}
                                {s.recentAccuracy != null ? <span className="text-quiet"> · recent {pct(s.recentAccuracy)}</span> : null}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
                <p className="mt-3 text-[11px] text-quiet">
                  Accuracy = difficulty- and recency-weighted success rate over the latest 20 eligible attempts per skill (latest attempt per problem).
                  Mastery scales accuracy by sample size. Confidence: low ≥ 3, medium ≥ 8, high ≥ 15 attempts.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="text-base">Your Next Best Challenge</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {recs.length === 0 ? (
                  <p className="text-sm text-sub">No unsolved recommendation is available right now.</p>
                ) : recs.map((r) => (
                  <div key={`${r.problemId}-${r.skill}`} className="rounded-lg border border-border bg-muted/40 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Link to={`/questions/${r.problemId}`} className="text-sm font-semibold text-accent hover:underline">
                        {r.title}
                      </Link>
                      {r.difficulty && <Badge variant={difficultyColor(r.difficulty)}>{r.difficulty}</Badge>}
                    </div>
                    <div className="mt-1 text-[11px] text-sub">
                      Skill: <strong className="text-text-h">{r.skill}</strong>
                      {r.mastery != null ? ` · mastery ${Math.round(r.mastery)}/100` : ""}
                      {r.accuracy != null ? ` · accuracy ${pct(r.accuracy)}` : ""}
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-sub">{r.reason}</p>
                    <p className="mt-1 text-[11px] text-quiet">Objective: {r.objective}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader><CardTitle className="text-base">Improving &amp; practice focus</CardTitle></CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div>
                  <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-quiet">Improving skills</div>
                  {improving.length === 0 ? <p className="text-xs text-sub">No improving skill yet (needs a recent gain of 8+ points over older attempts).</p> : (
                    <div className="flex flex-wrap gap-1.5">
                      {improving.map((s) => <Badge key={s.skill} variant="accepted">{s.skill} · {pct(s.accuracy)}</Badge>)}
                    </div>
                  )}
                </div>
                <div>
                  <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-quiet">Needs practice</div>
                  {needsPractice.length === 0 ? <p className="text-xs text-sub">No weak skill detected.</p> : (
                    <div className="flex flex-wrap gap-1.5">
                      {needsPractice.map((s) => <Badge key={s.skill} variant="rejected">{s.skill} · {pct(s.accuracy)}</Badge>)}
                    </div>
                  )}
                </div>
                <div>
                  <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-quiet">Insufficient data</div>
                  {insufficient.length === 0 ? <p className="text-xs text-sub">All measured skills have enough data.</p> : (
                    <div className="flex flex-wrap gap-1.5">
                      {insufficient.map((s) => <Badge key={s.skill}>{s.skill}</Badge>)}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="text-base">Performance details</CardTitle></CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <Metric label="Avg active solving time" value={formatSeconds(perf.avgActiveSolvingTimeSeconds)} />
                  <Metric label="Total coding time" value={formatSeconds(perf.totalCodingTimeSeconds)} />
                  <Metric label="Run attempts" value={perf.totalRunAttempts ?? 0} />
                  <Metric label="Sessions tracked" value={perf.sessionsTracked ?? 0} />
                  <Metric label="Avg accepted runtime" value={perf.avgExecutionTimeSeconds != null ? `${perf.avgExecutionTimeSeconds}s` : "—"} />
                  <Metric label="Avg accepted memory" value={formatKb(perf.avgMemoryUsedKb)} />
                </div>
                {(perf.difficultyStats || []).map((d) => (
                  <div key={d.difficulty}>
                    <div className="mb-1 flex justify-between">
                      <span className={`difficulty ${String(d.difficulty || "").toLowerCase()}`}>{d.difficulty}</span>
                      <span className="text-quiet">{pct(d.acceptanceRate)} · {d.submissions} submissions · {d.solvedProblems}/{d.attemptedProblems} solved</span>
                    </div>
                    <div className="progress"><i style={{ width: `${Math.max(2, Math.min(100, d.acceptanceRate || 0))}%` }} /></div>
                  </div>
                ))}
                {(perf.languageStats || []).length > 0 && (
                  <div className="pt-1">
                    <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-quiet">By language</div>
                    {perf.languageStats.map((l) => (
                      <div key={l.language} className="flex justify-between border-t border-border py-1">
                        <span>{LANGUAGE_LABEL[l.language] || l.language}</span>
                        <span className="text-quiet">{pct(l.acceptanceRate)} · {l.accepted}/{l.submissions} accepted</span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader><CardTitle className="text-base">Progress</CardTitle></CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                <Metric label="Current level" value={progress?.profile?.overallLevel || "BEGINNER"} />
                <Metric label="Skill score" value={progress?.profile?.overallSkillScore != null ? `${Math.round(progress.profile.overallSkillScore)}/100` : "—"} />
                <Metric label="XP earned" value={levelMap ? xpEarned : "—"} />
                <Metric label="Completed levels" value={levelMap ? `${completedLevels}/10` : "—"} />
                <Metric label="Weekly submissions" value={weeklySubmissions} />
                <Metric label="Learning streak" value={`${perf.currentStreakDays ?? 0} day(s)`} />
                <Metric label="Evaluation window" value="Last 20 eligible attempts" />
                <Metric label="Recent window" value="Latest 5 attempts" />
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

function Stat({ icon, label, value, detail }) {
  return (
    <article>
      <span>{icon === "target" ? "◎" : icon === "check" ? "✓" : icon === "chart" ? "▥" : "▲"}</span>
      <div>
        <small>{label}</small>
        <strong>{value}</strong>
        <em>{detail}</em>
      </div>
    </article>
  );
}

function Metric({ label, value }) {
  return (
    <div className="rounded-md border border-border bg-bg/40 px-2.5 py-2">
      <div className="text-[10px] uppercase tracking-wider text-quiet">{label}</div>
      <div className="mt-0.5 text-sm font-semibold text-text-h">{value}</div>
    </div>
  );
}

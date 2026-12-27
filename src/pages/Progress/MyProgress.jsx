import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { learningService } from "../../services/learningService";
import { unwrap } from "../../services/api";
import { Card, CardHeader, CardTitle, CardContent } from "../../components/common/Card";
import { Icon } from "../../components/common/Icon";
import { Loading } from "../../components/common/Spinner";
import { EmptyState, Alert } from "../../components/common/EmptyState";
import { formatDateTime, verdictColor } from "../../utils/helpers";

const pct = (v) => `${Math.round((v || 0) * 100)}%`;

/**
 * My Progress — analytics computed by the backend from real Judge0
 * submissions (accuracy by topic/difficulty, CE/RE history, optimization
 * ratios, streak/consistency, timeline). Nothing is invented here.
 */
export default function MyProgressPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [data, setData] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await learningService.progress();
        setData(unwrap(res));
      } catch (e) {
        setError(e.message || "Could not load your progress.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <Loading message="Loading your progress..." />;

  const profile = data?.profile || {};
  const topics = data?.topics || [];
  const attempted = topics.filter((t) => (t.questionsAttempted || 0) > 0);
  const timeline = data?.timeline || [];
  const maxSubs = Math.max(1, ...timeline.map((t) => t.submissions || 0));
  const hasData = (profile.completedSubmissions || 0) > 0;

  return (
    <>
      <div className="welcome">
        <div>
          <span className="kicker">My Progress</span>
          <h1>How you're improving</h1>
          <p>Every number below comes from your actual Judge0-evaluated submissions.</p>
        </div>
        <Link to="/learning" className="btn primary"><Icon name="play" size={16} /> Continue Learning</Link>
      </div>

      {error && <div className="mb-4"><Alert type="error">{error}</Alert></div>}

      {!hasData && !error ? (
        <Card>
          <CardContent>
            <EmptyState
              icon={<Icon name="chart" size={32} />}
              title="No progress yet"
              description="Submit your first judged solution and your accuracy, topic skills, and streaks will be measured here."
              action={<Link to="/learning" className="btn primary"><Icon name="graduation" size={15} /> Go to My Learning</Link>}
            />
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="stats">
            <StatCard icon="graduation" label="Current level" value={profile.overallLevel || "BEGINNER"} />
            <StatCard icon="target" label="Overall accuracy" value={pct(profile.overallAccuracy)} />
            <StatCard icon="check" label="Questions solved" value={profile.problemsSolved || 0} />
            <StatCard icon="flame" label="Current streak" value={`${data?.currentStreakDays || 0} day${data?.currentStreakDays === 1 ? "" : "s"}`} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-4">
            <Card>
              <CardHeader><CardTitle className="text-base">Topic-wise accuracy</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {attempted.length === 0 ? (
                  <p className="text-sm text-sub">No topic attempts yet.</p>
                ) : attempted.map((t) => {
                  const accuracy = Math.max(0, Math.min(100, Math.round((Number(t.accuracy) || 0) * 100)));
                  return (
                    <div key={t.moduleId} className="dc-topic-row">
                      <div className="dc-topic-row__head">
                        <span className="dc-topic-row__name">{t.moduleName}</span>
                        <span className="dc-topic-row__meta">
                          <span className="dc-topic-row__pct">{pct(t.accuracy)}</span>
                        </span>
                      </div>
                      <div className="progress"><i style={{ width: `${accuracy}%` }} /></div>
                      <p className="dc-topic-row__sub">
                        {t.questionsSolved || 0} of {t.questionsAttempted || 0} questions solved
                        {(t.compilationErrors > 0 || t.runtimeErrors > 0) && (
                          <>
                            {" · "}{t.compilationErrors || 0} compilation, {t.runtimeErrors || 0} runtime errors
                          </>
                        )}
                      </p>
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="text-base">Accuracy by difficulty</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {(data?.difficultyStats || []).map((d) => {
                  const accuracy = Math.max(0, Math.min(100, Math.round((Number(d.accuracy) || 0) * 100)));
                  return (
                    <div key={d.difficulty} className="dc-topic-row">
                      <div className="dc-topic-row__head">
                        <span className={`difficulty ${d.difficulty.toLowerCase()}`}>{d.difficulty}</span>
                        <span className="dc-topic-row__meta">
                          <span className="dc-topic-row__pct">{pct(d.accuracy)}</span>
                        </span>
                      </div>
                      <div className="progress"><i style={{ width: `${accuracy}%` }} /></div>
                      <p className="dc-topic-row__sub">
                        Acceptance · {pct(d.testCaseAccuracy)} test cases · {d.distinctSolved} solved
                      </p>
                    </div>
                  );
                })}
                <div className="grid grid-cols-2 gap-3 pt-2 text-sm">
                  <div><span className="text-sub">Compilation errors:</span> <strong>{data?.compilationErrors || 0}</strong></div>
                  <div><span className="text-sub">Runtime errors:</span> <strong>{data?.runtimeErrors || 0}</strong></div>
                  <div><span className="text-sub">Wrong answers:</span> <strong>{data?.wrongAnswers || 0}</strong></div>
                  <div><span className="text-sub">Time limit exceeded:</span> <strong>{data?.timeLimitExceeded || 0}</strong></div>
                  <div><span className="text-sub">Memory limit exceeded:</span> <strong>{data?.memoryLimitExceeded || 0}</strong></div>
                  <div>
                    <span className="text-sub">Avg. accepted time-limit use:</span>{" "}
                    <strong>{data?.avgTimeRatioAccepted != null ? `${Math.round(data.avgTimeRatioAccepted * 100)}%` : "-"}</strong>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="mt-4">
            <CardHeader><CardTitle className="text-base">Progress over time</CardTitle></CardHeader>
            <CardContent>
              {timeline.length === 0 ? (
                <p className="text-sm text-sub">No judged activity yet.</p>
              ) : (
                <>
                  <div className="flex items-end gap-1 h-32 overflow-x-auto" aria-hidden="true">
                    {timeline.map((t) => (
                      <div key={t.date} className="flex flex-col items-center gap-1 min-w-[28px]" title={`${t.date}: ${t.submissions} submission(s), ${pct(t.accuracy)} accepted`}>
                        <span className="text-[11px] text-sub">{t.submissions}</span>
                        <div
                          className="w-6 rounded-t bg-accent"
                          style={{ height: `${Math.max(4, Math.round(((t.submissions || 0) / maxSubs) * 100))}px`, opacity: 0.35 + 0.65 * (t.accuracy || 0) }}
                        />
                        <span className="text-[11px] text-sub">{t.date.slice(5)}</span>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-quiet mt-2">
                    Bar height = submissions that day; opacity ≈ acceptance rate that day. Optimization trend (avg. time-limit use)
                    is tracked per topic above and in the summary statistics.
                  </p>
                </>
              )}
            </CardContent>
          </Card>

          {(data?.recentSubmissions || []).length > 0 && (
            <section className="card mt-4" style={{ marginTop: 28 }}>
              <header>
                <div><h2>Recent submissions</h2><p>Your latest judged results</p></div>
                <Link to="/submissions" className="text-xs text-accent hover:underline">View all</Link>
              </header>
              <div className="table" style={{ overflowX: "auto" }}>
                <div className="row labels row--6" style={{ minWidth: 640 }}>
                  <span>Problem</span><span>Verdict</span><span>Tests</span><span>Time</span><span>Memory</span><span>Date</span>
                </div>
                {data.recentSubmissions.map((s) => (
                  <Link to={`/questions/${s.problemId}`} className="row row--6" key={s.submissionId} style={{ minWidth: 640 }}>
                    <span><strong>{s.problemTitle || `Problem #${s.problemId}`}</strong><small>{s.moduleName || ""}</small></span>
                    <span><span className={`difficulty ${verdictColor(s.verdict)}`}>{s.verdict}</span></span>
                    <span>{s.passedTestCases ?? "-"}/{s.totalTestCases ?? "-"}</span>
                    <span>{s.executionTime != null ? `${s.executionTime}s` : "-"}</span>
                    <span>{s.memoryUsed != null ? `${s.memoryUsed} KB` : "-"}</span>
                    <span>{formatDateTime(s.submittedAt)}</span>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </>
  );
}

function StatCard({ icon, label, value }) {
  return (
    <article>
      <span><Icon name={icon} /></span>
      <div><small>{label}</small><strong>{value}</strong></div>
    </article>
  );
}

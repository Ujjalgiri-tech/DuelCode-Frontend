import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { learningService } from "../../services/learningService";
import { unwrap } from "../../services/api";
import { Card, CardHeader, CardTitle, CardContent } from "../../components/common/Card";
import { Icon } from "../../components/common/Icon";
import { Loading } from "../../components/common/Spinner";
import { EmptyState, Alert } from "../../components/common/EmptyState";
import { RecommendedQuestionCard } from "../../components/learning/RecommendedQuestionCard";
import { formatDateTime, verdictColor } from "../../utils/helpers";

const pct = (v) => `${Math.round((v || 0) * 100)}%`;

/**
 * Adaptive-learning dashboard. All values come from GET /api/learning/progress
 * and GET /api/learning/recommendation/next — computed by the backend from
 * real Judge0 submissions. The next question is never picked client-side.
 */
export default function DashboardPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [progress, setProgress] = useState(null);
  const [recommendation, setRecommendation] = useState(null);

  // Next Question Recommendation Workflow: reads the backend-computed recommendation and progress.
  useEffect(() => {
    (async () => {
      const results = await Promise.allSettled([
        learningService.progress(),
        learningService.nextRecommendation(),
      ]);
      if (results[0].status === "fulfilled") setProgress(unwrap(results[0].value));
      if (results[1].status === "fulfilled") setRecommendation(unwrap(results[1].value));
      if (results[0].status === "rejected" && results[1].status === "rejected") {
        setError(results[0].reason?.message || "Could not load your dashboard.");
      }
      setLoading(false);
    })();
  }, []);

  if (loading) return <Loading message="Loading dashboard..." />;

  const profile = progress?.profile || {};
  const hasHistory = (profile.completedSubmissions || 0) > 0;
  const weakest = progress?.weakestTopics || [];
  const strongest = progress?.strongestTopics || [];
  // The backend returns top-5 and bottom-5 lists that overlap when only a few
  // topics have attempts. Show each topic once: top 3 as strongest, and at most
  // 3 different remaining topics as weakest. No new scores are calculated here.
  const attemptedTopics = (progress?.topics || []).filter(
    (t) => (t.questionsAttempted || 0) > 0 && t.moduleName
  );
  const fallbackTopics = [...strongest, ...weakest]
    .filter((t) => t && t.moduleName)
    .filter((t, i, arr) => arr.findIndex((x) => x.moduleId === t.moduleId) === i);
  const sortedTopics = [...(attemptedTopics.length ? attemptedTopics : fallbackTopics)].sort(
    (a, b) => (Number(b.skillScore) || 0) - (Number(a.skillScore) || 0)
  );
  const strongestTopics = sortedTopics.slice(0, 3);
  const strongestIds = new Set(strongestTopics.map((t) => t.moduleId));
  const weakestTopics = sortedTopics.length > 3
    ? sortedTopics.slice(-3).reverse().filter((t) => !strongestIds.has(t.moduleId))
    : [];
  const recent = progress?.recentSubmissions || [];
  const timeline = progress?.timeline || [];
  const maxSubs = Math.max(1, ...timeline.map((t) => t.submissions || 0));
  const needsAssessment = !profile.assessmentCompleted && !hasHistory;

  return (
    <>
      <div className="welcome">
        <div>
          <span className="kicker">{new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}</span>
          <h1>Welcome back, {user?.fullName || user?.username}.</h1>
          <p>{hasHistory ? "Here's your adaptive learning progress." : "Your guided path starts with a short initial assessment."}</p>
        </div>
        <div className="flex gap-2">
          <Link to="/learning" className="btn primary"><Icon name="play" size={16} /> {hasHistory ? "Continue Learning" : "Start Learning"}</Link>
        </div>
      </div>

      {error && <div className="mb-4"><Alert type="error">{error}</Alert></div>}

      <div className="stats">
        <StatCard icon="graduation" label="Current learning level" value={profile.overallLevel || "BEGINNER"} />
        <StatCard icon="target" label="Overall accuracy" value={pct(profile.overallAccuracy)} />
        <StatCard icon="check" label="Problems solved" value={profile.problemsSolved || 0} />
        <StatCard icon="flame" label="Current streak" value={`${progress?.currentStreakDays || 0} day${progress?.currentStreakDays === 1 ? "" : "s"}`} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mt-4">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Icon name="sparkle" size={16} /> Recommended next question
            </CardTitle>
          </CardHeader>
          <CardContent>
            {recommendation ? (
              <RecommendedQuestionCard
                recommendation={recommendation}
                ctaLabel={needsAssessment ? "Start Assessment" : "Start Question"}
              />
            ) : needsAssessment ? (
              <EmptyState
                icon={<Icon name="graduation" size={32} />}
                title="Start your initial assessment"
                description="Answer a few manageable problems and we will measure your starting level from real Judge0 results, then guide you one question at a time."
                action={<Link to="/learning" className="btn primary"><Icon name="play" size={15} /> Start Learning</Link>}
              />
            ) : (
              <EmptyState
                title="No recommendation yet"
                description="Submit a solution and the engine will choose your next question."
              />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Strongest &amp; weakest topics</CardTitle>
            <Link to="/progress" className="text-xs font-medium text-accent hover:underline">Details</Link>
          </CardHeader>
          <CardContent>
            {strongestTopics.length === 0 ? (
              <p className="text-sm text-sub">No topic data yet — it is measured from your submissions.</p>
            ) : (
              <div className="space-y-4">
                {strongestTopics.map((t) => (
                  <TopicRow key={`s-${t.moduleId ?? t.moduleName}`} topic={t} tone="strong" />
                ))}
                {weakestTopics.map((t) => (
                  <TopicRow key={`w-${t.moduleId ?? t.moduleName}`} topic={t} tone="weak" />
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mt-4">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Learning progress</CardTitle>
            <Link to="/progress" className="text-xs text-accent hover:underline">View analytics</Link>
          </CardHeader>
          <CardContent>
            {timeline.length === 0 ? (
              <p className="text-sm text-sub">Your day-by-day activity will chart here once you submit judged solutions.</p>
            ) : (
              <div className="flex items-end gap-1 h-28 overflow-x-auto" aria-hidden="true">
                {timeline.map((t) => (
                  <div key={t.date} className="flex flex-col items-center gap-1 min-w-[26px]" title={`${t.date}: ${t.submissions} submission(s), ${pct(t.accuracy)} accepted`}>
                    <span className="text-[11px] text-sub">{t.submissions}</span>
                    <div className="w-5 rounded-t bg-accent" style={{ height: `${Math.max(4, Math.round(((t.submissions || 0) / maxSubs) * 84))}px`, opacity: 0.35 + 0.65 * (t.accuracy || 0) }} />
                    <span className="text-[11px] text-sub">{t.date.slice(5)}</span>
                  </div>
                ))}
              </div>
            )}
            <p className="text-xs text-quiet mt-2">
              Skill score: <strong className="text-text-h">{Math.round(profile.overallSkillScore || 0)} / 100</strong>
              {" · "}Test-case accuracy: <strong className="text-text-h">{pct(profile.testCaseAccuracy)}</strong>
              {" · "}Compilation errors: <strong className="text-text-h">{profile.compilationErrors || 0}</strong>
              {" · "}Runtime errors: <strong className="text-text-h">{profile.runtimeErrors || 0}</strong>
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent execution results</CardTitle>
            <Link to="/submissions" className="text-xs text-accent hover:underline">View all</Link>
          </CardHeader>
          <CardContent>
            {recent.length === 0 ? (
              <p className="text-sm text-sub">No execution results yet.</p>
            ) : (
              <ul className="space-y-2">
                {recent.slice(0, 5).map((s) => (
                  <li key={s.submissionId} className="flex items-center justify-between gap-2 text-sm">
                    <Link to={`/questions/${s.problemId}`} className="min-w-0">
                      <span className="font-medium text-text-h block truncate">{s.problemTitle || `Problem #${s.problemId}`}</span>
                      <small className="text-xs text-sub">{formatDateTime(s.submittedAt)}</small>
                    </Link>
                    <span className={`difficulty ${verdictColor(s.verdict)}`}>{s.verdict}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}

function TopicRow({ topic, tone }) {
  const accuracy = Math.max(0, Math.min(100, Math.round((Number(topic.accuracy) || 0) * 100)));
  return (
    <div className="dc-topic-row" title={`Skill score: ${Math.round(Number(topic.skillScore) || 0)} / 100`}>
      <div className="dc-topic-row__head">
        <span className="dc-topic-row__name">{topic.moduleName}</span>
        <span className="dc-topic-row__meta">
          <span className="dc-topic-row__label">{tone === "strong" ? "Strongest" : "Weakest"}</span>
          <span className="dc-topic-row__pct">{pct(topic.accuracy)}</span>
        </span>
      </div>
      <div className="progress"><i style={{ width: `${accuracy}%` }} /></div>
    </div>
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

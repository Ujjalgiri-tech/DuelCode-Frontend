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
        <StatCard icon="graduation" label="Current learning level" value={profile.overallLevel || "BEGINNER"} detail={profile.assessmentCompleted ? "Assessment completed" : "Assessment pending"} />
        <StatCard icon="target" label="Overall accuracy" value={pct(profile.overallAccuracy)} detail={`${profile.acceptedSubmissions || 0} accepted of ${profile.completedSubmissions || 0} completed`} />
        <StatCard icon="check" label="Problems solved" value={profile.problemsSolved || 0} detail={`${profile.totalSubmissions || 0} total submissions`} />
        <StatCard icon="flame" label="Current streak" value={`${progress?.currentStreakDays || 0} day${progress?.currentStreakDays === 1 ? "" : "s"}`} detail={`${progress?.activeDays || 0} active day(s)`} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mt-4">
        {/* AI RECOMMENDED NEXT QUESTION — the primary component */}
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

        {/* Topics snapshot */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Strongest &amp; weakest topics</CardTitle>
            <Link to="/progress" className="text-xs text-accent hover:underline">Full progress</Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {strongest.length === 0 && weakest.length === 0 ? (
              <p className="text-sm text-sub">No topic data yet — it is measured from your submissions.</p>
            ) : (
              <>
                {strongest.slice(0, 3).map((t) => (
                  <TopicRow key={`s-${t.moduleId}`} topic={t} tone="strong" />
                ))}
                {weakest.slice(0, 3).map((t) => (
                  <TopicRow key={`w-${t.moduleId}`} topic={t} tone="weak" />
                ))}
              </>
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
                    <span className="text-[10px] text-quiet">{t.submissions}</span>
                    <div className="w-5 rounded-t bg-accent" style={{ height: `${Math.max(4, Math.round(((t.submissions || 0) / maxSubs) * 84))}px`, opacity: 0.35 + 0.65 * (t.accuracy || 0) }} />
                    <span className="text-[9px] text-quiet">{t.date.slice(5)}</span>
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
                      <small className="text-quiet">{formatDateTime(s.submittedAt)}</small>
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
  return (
    <div>
      <div className="flex justify-between text-sm mb-1">
        <span className="font-medium">{topic.moduleName}</span>
        <span className="text-xs text-sub">{tone === "strong" ? "Strongest" : "Weakest"} · {pct(topic.accuracy)} · score {Math.round(topic.skillScore || 0)}</span>
      </div>
      <div className="progress"><i style={{ width: `${Math.round((topic.accuracy || 0) * 100)}%` }} /></div>
    </div>
  );
}

function StatCard({ icon, label, value, detail }) {
  return (
    <article>
      <span><Icon name={icon} /></span>
      <div><small>{label}</small><strong>{value}</strong><em>{detail}</em></div>
    </article>
  );
}

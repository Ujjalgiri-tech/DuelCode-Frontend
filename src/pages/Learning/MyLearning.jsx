import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { learningService } from "../../services/learningService";
import { unwrap } from "../../services/api";
import { Card, CardHeader, CardTitle, CardContent } from "../../components/common/Card";
import { Button } from "../../components/common/Button";
import { Icon } from "../../components/common/Icon";
import { Loading } from "../../components/common/Spinner";
import { EmptyState, Alert } from "../../components/common/EmptyState";
import { RecommendedQuestionCard } from "../../components/learning/RecommendedQuestionCard";
import { formatDateTime, verdictColor } from "../../utils/helpers";

/**
 * My Learning — the guided path. The question is always selected by the
 * backend adaptive engine; previous work can be reviewed without bypassing
 * the recommendation workflow.
 */
export default function MyLearningPage() {
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [skipping, setSkipping] = useState(false);
  const [error, setError] = useState(null);
  const [profile, setProfile] = useState(null);
  const [session, setSession] = useState(null);
  const [recommendation, setRecommendation] = useState(null);
  const [history, setHistory] = useState([]);
  const [needsAssessment, setNeedsAssessment] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const results = await Promise.allSettled([
      learningService.profile(),
      learningService.session(),
      learningService.nextRecommendation(),
      learningService.history(10),
    ]);
    const prof = results[0].status === "fulfilled" ? unwrap(results[0].value) : null;
    const sess = results[1].status === "fulfilled" ? unwrap(results[1].value) : null;
    const rec = results[2].status === "fulfilled" ? unwrap(results[2].value) : null;
    const hist = results[3].status === "fulfilled" ? (unwrap(results[3].value) || []) : [];
    setProfile(prof);
    setSession(sess);
    setRecommendation(rec);
    setHistory(Array.isArray(hist) ? hist : []);
    // New learner: no completed submissions and no assessment yet.
    setNeedsAssessment(!prof?.assessmentCompleted && (prof?.completedSubmissions || 0) === 0 && !rec);
    if (results[0].status === "rejected") {
      setError(results[0].reason?.message || "Could not load your learning path.");
    }
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleStartAssessment = async () => {
    setStarting(true);
    setError(null);
    try {
      const res = await learningService.startAssessment();
      const data = unwrap(res);
      setSession(data?.session || null);
      setProfile(data?.profile || profile);
      setRecommendation(data?.recommendation || null);
      setNeedsAssessment(false);
    } catch (e) {
      setError(e.message || "Could not start the initial assessment.");
    } finally {
      setStarting(false);
    }
  };

  const handleSkip = async () => {
    if (!recommendation) return;
    setSkipping(true);
    setError(null);
    try {
      const res = await learningService.feedback({
        recommendationId: recommendation.recommendationId,
        action: "SKIP",
      });
      setRecommendation(unwrap(res));
    } catch (e) {
      setError(e.message || "Could not load another recommendation.");
    } finally {
      setSkipping(false);
    }
  };

  if (loading) return <Loading message="Preparing your guided learning path..." />;

  const inAssessment = session?.assessmentType === "INITIAL_ASSESSMENT" && session?.status === "ACTIVE";
  const previous = history[0] || null;
  const problemId = recommendation?.problemId ?? recommendation?.questionId;

  return (
    <>
      <div className="welcome">
        <div>
          <span className="kicker">My Learning</span>
          <h1>Your guided path</h1>
          <p>We pick the next question from your measured performance — just follow the path.</p>
        </div>
        {profile?.overallLevel && (
          <span className="text-sm text-sub">
            Current level: <strong className="text-text-h">{profile.overallLevel}</strong>
          </span>
        )}
      </div>

      {error && <div className="mb-4"><Alert type="error">{error}</Alert></div>}

      {needsAssessment && !recommendation ? (
        <Card>
          <CardContent>
            <EmptyState
              icon={<Icon name="graduation" size={32} />}
              title="Start with a short initial assessment"
              description="We will give you a few manageable problems one at a time and adapt the difficulty to your answers. Your starting level is measured from real Judge0 results — not guessed."
              action={
                <Button onClick={handleStartAssessment} loading={starting}>
                  <Icon name="play" size={15} /> Start Assessment
                </Button>
              }
            />
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Icon name="sparkle" size={16} />
                {inAssessment ? "Assessment — your next question" : "Recommended next question"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {recommendation ? (
                <RecommendedQuestionCard
                  recommendation={recommendation}
                  ctaLabel={inAssessment ? "Start Assessment Question" : "Continue Learning"}
                  showSkip={!inAssessment}
                  onSkip={handleSkip}
                  skipping={skipping}
                />
              ) : (
                <EmptyState
                  title="No recommendation available"
                  description="Complete a submission and the engine will build your next step."
                />
              )}

              {(inAssessment || session) && (
                <div className="mt-4 text-sm text-sub space-y-1">
                  {session?.assessmentType === "INITIAL_ASSESSMENT" && (
                    <p>
                      Assessment progress: {session.attemptsInSession ?? 0} of {session.targetQuestions || 5} answered.
                      Difficulty adapts after each answer.
                    </p>
                  )}
                  {recommendation?.skillBeingEvaluated && (
                    <p>Learning objective: practice <strong>{recommendation.skillBeingEvaluated}</strong>
                      {recommendation.difficulty ? ` at ${recommendation.difficulty} level` : ""}.</p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          <div className="space-y-4">
            <Card>
              <CardHeader><CardTitle className="text-base">Previous question result</CardTitle></CardHeader>
              <CardContent>
                {previous ? (
                  <div className="space-y-2 text-sm">
                    <Link to={`/questions/${previous.problemId}`} className="font-semibold text-text-h hover:underline">
                      {previous.problemTitle || `Problem #${previous.problemId}`}
                    </Link>
                    <div className="flex items-center gap-2">
                      <span className={`difficulty ${verdictColor(previous.verdict)}`}>{previous.verdict}</span>
                      {previous.moduleName && <span className="text-xs text-sub">{previous.moduleName}</span>}
                    </div>
                    <p className="text-sub text-xs">
                      {previous.passedTestCases ?? "-"}/{previous.totalTestCases ?? "-"} test cases passed
                      {previous.executionTime != null ? ` · ${previous.executionTime}s` : ""}
                      {previous.memoryUsed != null ? ` · ${previous.memoryUsed} KB` : ""}
                    </p>
                    <p className="text-quiet text-xs">{formatDateTime(previous.createdAt)}</p>
                  </div>
                ) : (
                  <p className="text-sm text-sub">No judged attempts yet. Your first result will appear here.</p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="text-base">Review recent work</CardTitle></CardHeader>
              <CardContent>
                {history.length === 0 ? (
                  <p className="text-sm text-sub">Nothing to review yet.</p>
                ) : (
                  <ul className="space-y-2 text-sm">
                    {history.slice(0, 5).map((h) => (
                      <li key={h.attemptId} className="flex items-center justify-between gap-2">
                        <Link to={`/questions/${h.problemId}`} className="hover:underline font-medium text-text-h truncate">
                          {h.problemTitle || `Problem #${h.problemId}`}
                        </Link>
                        <span className={`difficulty ${verdictColor(h.verdict)}`}>{h.verdict}</span>
                      </li>
                    ))}
                  </ul>
                )}
                <p className="text-xs text-quiet mt-2">
                  Reviewing past questions is for revision — your next new question still comes from the recommendation above.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </>
  );
}

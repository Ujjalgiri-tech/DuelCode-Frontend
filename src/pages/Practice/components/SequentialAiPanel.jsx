import { Sparkles } from "lucide-react";

const DIFFICULTY_LABEL = { EASY: "Easy", MEDIUM: "Medium", HARD: "Hard" };
const DIFFICULTY_CLASS = { EASY: "dc-diff-chip--easy", MEDIUM: "dc-diff-chip--medium", HARD: "dc-diff-chip--hard" };

function formatPct(value) {
  if (value === null || value === undefined) return "—";
  const num = Number(value);
  if (!Number.isFinite(num)) return "—";
  return `${Number.isInteger(num) ? num : num.toFixed(2)}%`;
}

// Formats backend window verdicts using their first letter (A, W, C, R, T, M).
function formatWindow(values) {
  return Array.isArray(values) ? values.map((v) => String(v || "").slice(0, 1)).join(" · ") : "";
}

/**
 * AI performance panel for a sequential learning session. It never shows the
 * next question title or future questions.
 */
// Sliding Window Analysis Integration
// Displays the backend-computed overall accuracy, recent sliding-window
// accuracy, window status and recommended difficulty for the current session.
export function SequentialAiPanel({ session, loading = false, error = null }) {
  if (!session && !loading && !error) return null;
  const rec = session || {};
  const difficulty = String(rec.recommendedDifficulty || "").toUpperCase();
  const active = !!rec.slidingWindowActive;
  const threshold = rec.slidingWindowMinAttempts ?? 5;
  const windowSize = rec.recentWindowSize ?? 3;
  const evaluated = rec.evaluatedAttempts ?? 0;
  const windowVerdicts = formatWindow(rec.windowVerdicts);

  return (
    <aside className="dc-ai-panel dc-sequence-ai" aria-label="DuelCode AI Learning Assistant">
      <div className="dc-ai-panel__head">
        <span className="dc-ai-panel__badge"><Sparkles size={19} aria-hidden="true" /></span>
        <div>
          <h2 className="dc-ai-panel__title">DuelCode AI Learning Assistant</h2>
          <p className="dc-ai-panel__subtitle">
            Your own evaluated performance in this module decides the next challenge.
          </p>
        </div>
      </div>

      <div className="dc-ai-panel__body">
        {loading && !session && (
          <div className="dc-ai-state" role="status">Analyzing your performance...</div>
        )}
        {error && <div className="dc-ai-error" role="alert">{error}</div>}

        {session && (
          <>
            <div className="dc-ai-metrics">
              <div className="dc-ai-metric dc-ai-metric--wide">
                <span>Current module</span>
                <strong>{rec.moduleDisplayName || rec.moduleName}</strong>
              </div>
              <div className="dc-ai-metric">
                <span>Overall accuracy</span>
                <strong>{formatPct(rec.overallAccuracy)}</strong>
                <small>
                  {evaluated
                    ? `${rec.acceptedAttempts ?? 0} accepted of ${evaluated} evaluated attempt(s)`
                    : "No evaluated attempts yet"}
                </small>
              </div>
              <div className="dc-ai-metric">
                <span>Recent accuracy</span>
                <strong>{formatPct(rec.recentAccuracy)}</strong>
                <small>
                  {rec.attemptsInWindow
                    ? `Last ${rec.attemptsInWindow} attempt(s), ${rec.acceptedInWindow ?? 0} accepted`
                    : `Sliding window of ${windowSize}`}
                </small>
              </div>
              <div className="dc-ai-metric">
                <span>Questions evaluated</span>
                <strong>{evaluated}</strong>
                <small>{rec.solvedQuestions ?? 0} solved in this module</small>
              </div>
              <div className="dc-ai-metric">
                <span>Recommended difficulty</span>
                <strong>
                  <span className={`dc-diff-chip ${DIFFICULTY_CLASS[difficulty] || "dc-diff-chip--total"}`}>
                    {DIFFICULTY_LABEL[difficulty] || "—"}
                  </span>
                </strong>
                <small>below 40% Easy · 40–80% Medium · above 80% Hard</small>
              </div>
              <div className="dc-ai-metric dc-ai-metric--wide">
                <span>Sliding Window status</span>
                <strong style={{ fontSize: 14 }}>
                  {active
                    ? `Active · last ${windowSize} attempts (${rec.attemptsInWindow ?? 0}/${windowSize})`
                    : `Starts after ${threshold} evaluated attempts (${Math.min(evaluated, threshold)}/${threshold})`}
                </strong>
                <small>
                  {active
                    ? `${windowVerdicts ? `Window: ${windowVerdicts} · ` : ""}${rec.possibleWindows ?? 0} possible window(s) · n − k + 1`
                    : "Overall accuracy drives difficulty before the window activates."}
                </small>
              </div>
            </div>

            {rec.reason && (
              <p className="dc-ai-reason">
                <strong>Why?</strong>
                {rec.reason}
              </p>
            )}

            <p className="dc-ai-panel__footnote">
              Decisions use only your own evaluated submissions in this module. Overall accuracy counts every
              evaluated submission; recent accuracy uses the configured {windowSize}-attempt sliding window.
            </p>
          </>
        )}
      </div>
    </aside>
  );
}

export default SequentialAiPanel;

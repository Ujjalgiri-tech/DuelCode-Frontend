import { useEffect, useId, useState } from "react";
import { BookOpen, Check, ClipboardCopy, Code2, Lightbulb, Sparkles, Wrench, X } from "lucide-react";
import { Spinner } from "../../../components/common/Spinner";
import { ErrorMessage } from "../../../components/common/ErrorMessage";

/**
 * Structured debugging suggestion card.
 * - Shows category, line (only if backend provided one), explanation, fix and learning tip.
 * - Never overwrites code automatically; "Apply suggestion" opens a review dialog first.
 */
export function DebugSuggestionCard({ suggestion, loading, error, currentCode, onApply }) {
  const [reviewOpen, setReviewOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const titleId = useId();

  useEffect(() => {
    setReviewOpen(false);
    setCopied(false);
  }, [suggestion]);

  if (!loading && !error && !suggestion) return null;

  const hasCodeFix = typeof suggestion?.suggestedCode === "string" && suggestion.suggestedCode.length > 0;
  const suggestionText = [
    suggestion?.problemExplanation,
    suggestion?.suggestedFix ? `Suggestion: ${suggestion.suggestedFix}` : "",
    suggestion?.learningTip ? `Learning tip: ${suggestion.learningTip}` : "",
  ].filter(Boolean).join("\n\n");

  const copySuggestion = async () => {
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(suggestionText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard unavailable */
    }
  };

  const applyCode = () => {
    if (!hasCodeFix) return;
    onApply?.(suggestion.suggestedCode);
    setReviewOpen(false);
  };

  return (
    <section className="debug-card" aria-label="Debugging suggestion">
      <header className="debug-card__head">
        <span className="debug-card__icon" aria-hidden="true"><Sparkles size={16} /></span>
        <div className="debug-card__heading">
          <h3>Debugging suggestion</h3>
          {suggestion?.category ? <span className="debug-card__category">{suggestion.category}</span> : null}
        </div>
        {suggestion?.fallback && (
          <span className="debug-card__badge">Guidance from diagnostics</span>
        )}
      </header>

      {loading && (
        <div className="debug-card__loading" role="status">
          <Spinner size="sm" /> Analyzing your code and diagnostics…
        </div>
      )}

      {!loading && error && (
        <ErrorMessage message={error} className="debug-card__error" />
      )}

      {!loading && suggestion && (
        <div className="debug-card__body">
          {suggestion.fallbackMessage && (
            <p className="debug-card__notice">{suggestion.fallbackMessage}</p>
          )}

          <div className="debug-card__grid">
            <div className="debug-card__item">
              <span className="debug-card__label"><Code2 size={14} aria-hidden="true" /> Error category</span>
              <strong>{suggestion.category || "Code issue"}</strong>
              {suggestion.lineNumber != null && (
                <span className="debug-card__line">Line {suggestion.lineNumber}</span>
              )}
            </div>
            <div className="debug-card__item">
              <span className="debug-card__label"><Wrench size={14} aria-hidden="true" /> Problem explanation</span>
              <p>{suggestion.problemExplanation || "Review the error details above."}</p>
            </div>
            <div className="debug-card__item">
              <span className="debug-card__label"><Lightbulb size={14} aria-hidden="true" /> Suggested fix</span>
              <p>{suggestion.suggestedFix || "Apply the fix described in the compiler message."}</p>
            </div>
            <div className="debug-card__item">
              <span className="debug-card__label"><BookOpen size={14} aria-hidden="true" /> Learning tip</span>
              <p>{suggestion.learningTip || "Test a small example after each change."}</p>
            </div>
          </div>

          <div className="debug-card__actions">
            {hasCodeFix ? (
              <button type="button" className="btn primary btn-sm" onClick={() => setReviewOpen(true)}>
                Apply suggestion
              </button>
            ) : (
              <button type="button" className="btn secondary btn-sm" onClick={copySuggestion}>
                {copied ? <Check size={14} aria-hidden="true" /> : <ClipboardCopy size={14} aria-hidden="true" />}
                {copied ? "Copied" : "Copy suggestion"}
              </button>
            )}
            {suggestion?.diagnostics && (
              <details className="debug-card__details">
                <summary>Compiler / runtime diagnostics</summary>
                <pre>{suggestion.diagnostics}</pre>
              </details>
            )}
          </div>
        </div>
      )}

      {reviewOpen && hasCodeFix && (
        <div
          className="debug-review-overlay"
          role="presentation"
          onMouseDown={(e) => { if (e.target === e.currentTarget) setReviewOpen(false); }}
        >
          <div className="debug-review" role="dialog" aria-modal="true" aria-labelledby={titleId}>
            <div className="debug-review__head">
              <h3 id={titleId}>Review suggested change</h3>
              <button type="button" className="debug-review__close" onClick={() => setReviewOpen(false)} aria-label="Close review">
                <X size={17} aria-hidden="true" />
              </button>
            </div>
            {suggestion.lineNumber != null && (
              <p className="debug-review__line">Suggested change at line {suggestion.lineNumber}: {suggestion.suggestedFix}</p>
            )}
            <p className="debug-review__note">Your current code is not changed until you confirm.</p>
            <div className="debug-review__preview">
              <span>Suggested code</span>
              <pre>{suggestion.suggestedCode}</pre>
            </div>
            {currentCode ? (
              <details className="debug-review__current">
                <summary>View current code</summary>
                <pre>{currentCode}</pre>
              </details>
            ) : null}
            <div className="debug-review__actions">
              <button type="button" className="btn secondary" onClick={() => setReviewOpen(false)}>Cancel</button>
              <button type="button" className="btn primary" onClick={applyCode}>Apply to editor</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default DebugSuggestionCard;

import { Link } from "react-router-dom";
import { Icon } from "../common/Icon";
import { Badge } from "../common/Badge";

/**
 * The single most important dashboard/my-learning component:
 * AI (rule-based engine) RECOMMENDED NEXT QUESTION.
 * All content comes from the backend recommendation — title, module,
 * difficulty, measured-performance reason, and skill being evaluated.
 */
export function RecommendedQuestionCard({ recommendation, ctaLabel = "Start Question", showSkip, onSkip, skipping }) {
  if (!recommendation) return null;
  const problemId = recommendation.problemId ?? recommendation.questionId ?? recommendation.id;
  const isAssessment = recommendation.assessmentMode;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 flex-wrap">
        <span className={`difficulty ${(recommendation.difficulty || "").toLowerCase()}`}>
          {recommendation.difficulty || "?"}
        </span>
        {recommendation.moduleName && <Badge>{recommendation.moduleName}</Badge>}
        {isAssessment && (
          <Badge>
            Initial assessment{recommendation.assessmentStep && recommendation.assessmentTotal
              ? ` ${recommendation.assessmentStep}/${recommendation.assessmentTotal}` : ""}
          </Badge>
        )}
      </div>

      <h3 className="font-semibold text-text-h">{recommendation.title || "Recommended question"}</h3>

      {recommendation.description && (
        <p className="text-sm text-sub line-clamp-3">{stripMarkdown(recommendation.description)}</p>
      )}

      {recommendation.reason && (
        <div className="rounded-lg border px-3 py-2 text-sm bg-bg">
          <strong className="flex items-center gap-1 text-text-h">
            <Icon name="sparkle" size={14} /> Why this question?
          </strong>
          <p className="text-sub mt-1">{recommendation.reason}</p>
        </div>
      )}

      {recommendation.skillBeingEvaluated && (
        <p className="text-xs text-quiet">
          Skill being evaluated: <strong>{recommendation.skillBeingEvaluated}</strong>
        </p>
      )}

      <div className="flex gap-2 flex-wrap">
        {problemId && (
          <Link to={`/questions/${problemId}`} className="btn primary">
            {ctaLabel} <Icon name="arrow" size={14} />
          </Link>
        )}
        {showSkip && onSkip && (
          <button type="button" className="btn ghost" onClick={onSkip} disabled={skipping}>
            {skipping ? "Loading…" : "Skip for now"}
          </button>
        )}
      </div>
    </div>
  );
}

function stripMarkdown(text) {
  return String(text).replace(/[#*_`>\-[\]]/g, "").replace(/\n+/g, " ").trim();
}

export default RecommendedQuestionCard;

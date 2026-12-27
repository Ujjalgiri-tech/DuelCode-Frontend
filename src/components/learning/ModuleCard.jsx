import { Link } from "react-router-dom";
import {
  ArrowRight, ArrowUpDown, Boxes, Brain, Code2, Database, GitBranch, Hash, Layers,
  LayoutGrid, Link2, ListOrdered, MoveHorizontal, PanelRight, Repeat, Search, Share2,
  Target, Type,
} from "lucide-react";

export const MODULE_ICONS = {
  layers: Layers,
  listOrdered: ListOrdered,
  link: Link2,
  gitBranch: GitBranch,
  type: Type,
  hash: Hash,
  database: Database,
  brain: Brain,
  blocks: Boxes,
  search: Search,
  arrowUpDown: ArrowUpDown,
  share2: Share2,
  repeat: Repeat,
  grid2x2: LayoutGrid,
  target: Target,
  moveHorizontal: MoveHorizontal,
  panelRight: PanelRight,
  code: Code2,
};

const TONES = new Set([
  "indigo", "sky", "violet", "emerald", "cyan", "pink", "blue", "rose",
  "amber", "teal", "orange", "fuchsia", "purple", "yellow", "lime", "slate",
]);

export function toneOf(card) {
  return TONES.has(card?.tone) ? card.tone : "indigo";
}

function ModuleArt({ icon, index }) {
  const ArtIcon = MODULE_ICONS[icon] || Code2;
  return (
    <div className="dc-module-card__art">
      <svg className="dc-module-card__pattern" viewBox="0 0 150 110" fill="none" aria-hidden="true">
        <circle cx="118" cy="22" r="44" stroke="currentColor" strokeWidth="1.2" />
        <circle cx="118" cy="22" r="29" stroke="currentColor" strokeWidth="1.2" strokeDasharray="4 5" />
        <path d="M64 96 96 64m0 0h-22m22 0v22" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        <rect x="74" y="8" width="58" height="40" rx="10" stroke="currentColor" strokeWidth="1.1" />
        <path d="M84 20h20M84 28h32M84 36h14" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
      <span className="dc-module-card__icon"><ArtIcon size={24} aria-hidden="true" /></span>
      <span className="dc-module-card__number">Module {String(index + 1).padStart(2, "0")}</span>
    </div>
  );
}

/**
 * Shared learning-module block.
 * - Default (signed-in Modules page): Start Learning links to the module workspace.
 * - Guest (landing page): the action asks the visitor to sign in/register.
 * The card shows category information only, never an individual question list.
 */
export function ModuleCard({ card, index, guest = false, onGuestStart }) {
  const IconCmp = MODULE_ICONS[card.icon] || Code2;
  const total = Number(card.totalQuestions) || 0;
  const solved = Number(card.solvedCount) || 0;
  const pct = Math.max(0, Math.min(100, Number(card.progressPercent) || 0));
  const hasQuestions = total > 0;
  const name = card.displayName || card.name;
  const showAccuracy = !guest && (Number(card.overallAccuracy) > 0 || card.overallAccuracy === 0);

  return (
    <article
      className={`dc-module-card dc-tone-${toneOf(card)}`}
      aria-label={`${name} module`}
    >
      <ModuleArt icon={card.icon} index={index} />
      <div className="dc-module-card__body">
        <div>
          <h2 className="dc-module-card__name">{name}</h2>
          <p className="dc-module-card__desc">{card.description}</p>
        </div>

        <div className="dc-module-card__difficulty" aria-label="Question counts by difficulty">
          <span className="dc-diff-chip dc-diff-chip--total">Total {total}</span>
          <span className="dc-diff-chip dc-diff-chip--easy">Easy {Number(card.easyCount) || 0}</span>
          <span className="dc-diff-chip dc-diff-chip--medium">Medium {Number(card.mediumCount) || 0}</span>
          <span className="dc-diff-chip dc-diff-chip--hard">Hard {Number(card.hardCount) || 0}</span>
        </div>

        {!guest && (
          <div>
            <div className="dc-module-card__progress-row">
              <span>
                <strong>{solved}</strong> of {total} solved
                {showAccuracy ? <span> · {card.overallAccuracy}% accuracy</span> : null}
              </span>
              <span className="dc-progress-pct">{pct}%</span>
            </div>
            <div
              className="dc-progress-track"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={pct}
              aria-label={`${name} progress`}
              style={{ marginTop: 7 }}
            >
              <div className="dc-progress-fill" style={{ width: `${pct}%` }} />
            </div>
          </div>
        )}

        <div className="dc-module-card__footer">
          {hasQuestions ? (
            guest ? (
              <button
                type="button"
                className="dc-module-btn dc-module-btn--wide"
                aria-label={`Sign in to start ${name} module`}
                onClick={onGuestStart}
              >
                Start Learning
                <ArrowRight size={15} aria-hidden="true" />
              </button>
            ) : (
              <Link
                to={`/levels/module/${card.id}`}
                className="dc-module-btn dc-module-btn--wide"
                aria-label={`Start learning ${name} module`}
              >
                Start Learning
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            )
          ) : (
            <>
              <button type="button" className="dc-module-btn dc-module-btn--wide" disabled>
                <IconCmp size={15} aria-hidden="true" />
                Coming Soon
              </button>
              <span className="dc-module-card__empty-hint">No questions yet</span>
            </>
          )}
        </div>
      </div>
    </article>
  );
}

export default ModuleCard;

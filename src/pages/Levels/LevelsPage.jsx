import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft, ArrowRight, ArrowUpDown, BookOpen, Boxes, Brain, CheckCircle2, Code2, Database,
  GitBranch, Hash, Layers, LayoutGrid, Link2, ListOrdered, MoveHorizontal, PanelRight, Repeat,
  Search, Share2, Sparkles, Target, Type,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { moduleService } from "../../services/moduleService";
import { unwrap } from "../../services/api";
import "./Modules.css";

const ICONS = {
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

function toneOf(card) {
  return TONES.has(card?.tone) ? card.tone : "indigo";
}

function ModuleArt({ icon, tone, index }) {
  const ArtIcon = ICONS[icon] || Code2;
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

function ModuleCard({ card, index }) {
  const icon = ICONS[card.icon] || Code2;
  const IconCmp = icon;
  const total = Number(card.totalQuestions) || 0;
  const solved = Number(card.solvedCount) || 0;
  const pct = Math.max(0, Math.min(100, Number(card.progressPercent) || 0));
  const hasQuestions = total > 0;

  return (
    <article
      className={`dc-module-card dc-tone-${toneOf(card)}`}
      aria-label={`${card.displayName || card.name} module`}
    >
      <ModuleArt icon={card.icon} tone={toneOf(card)} index={index} />
      <div className="dc-module-card__body">
        <div>
          <h2 className="dc-module-card__name">{card.displayName || card.name}</h2>
          <p className="dc-module-card__desc">{card.description}</p>
        </div>

        <div className="dc-module-card__difficulty" aria-label="Question counts by difficulty">
          <span className="dc-diff-chip dc-diff-chip--total">Total {total}</span>
          <span className="dc-diff-chip dc-diff-chip--easy">Easy {Number(card.easyCount) || 0}</span>
          <span className="dc-diff-chip dc-diff-chip--medium">Medium {Number(card.mediumCount) || 0}</span>
          <span className="dc-diff-chip dc-diff-chip--hard">Hard {Number(card.hardCount) || 0}</span>
        </div>

        <div>
          <div className="dc-module-card__progress-row">
            <span>
              <strong>{solved}</strong> of {total} solved
              {Number(card.overallAccuracy) > 0 || card.overallAccuracy === 0 ? (
                <span> · {card.overallAccuracy}% accuracy</span>
              ) : null}
            </span>
            <span className="dc-progress-pct">{pct}%</span>
          </div>
          <div
            className="dc-progress-track"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={pct}
            aria-label={`${card.displayName || card.name} progress`}
            style={{ marginTop: 7 }}
          >
            <div className="dc-progress-fill" style={{ width: `${pct}%` }} />
          </div>
        </div>

        <div className="dc-module-card__footer">
          {hasQuestions ? (
            <Link
              to={`/levels/module/${card.id}`}
              className="dc-module-btn dc-module-btn--wide"
              aria-label={`Start learning ${card.displayName || card.name} module`}
            >
              Start Learning
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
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

/**
 * Level page - independent learning modules.
 * Every card and every count comes from GET /api/modules/overview, which reads
 * the active question bank and the signed-in user's own accepted submissions.
 */
export default function LevelsPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [cards, setCards] = useState([]);

  const loadCards = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await moduleService.overview();
      const data = unwrap(res);
      setCards(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(e?.message || "Could not load learning modules. Please try again.");
      setCards([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const userId = user?.id;
  const userEmail = user?.email;
  useEffect(() => {
    if (!userId && !userEmail) return;
    loadCards();
  }, [userId, userEmail, loadCards]);

  const totalQuestions = cards.reduce((sum, c) => sum + (Number(c.totalQuestions) || 0), 0);
  const totalSolved = cards.reduce((sum, c) => sum + (Number(c.solvedCount) || 0), 0);
  const overallPct = totalQuestions > 0 ? Math.round((totalSolved / totalQuestions) * 100) : 0;

  return (
    <div className="dc-modules-page">
      <div>
        <Link to="/dashboard" className="dc-back-link">
          <ArrowLeft size={15} aria-hidden="true" />
          Back to Dashboard
        </Link>
        <div className="dc-modules-head" style={{ marginTop: 12 }}>
          <div>
            <span className="dc-modules-eyebrow">
              <Sparkles size={13} aria-hidden="true" /> DuelCode Learning Modules
            </span>
            <h1 className="dc-modules-title">Choose Your Next Module</h1>
            <p className="dc-modules-subtitle">
              Each topic is its own focused module with Easy, Medium and Hard challenges.
              Open a module and DuelCode AI will assign your first question and guide you sequentially.
            </p>
          </div>
          {!loading && !error && cards.length > 0 && (
            <div className="dc-modules-summary" aria-label="Your overall module progress">
              <span className="dc-summary-pill">
                <BookOpen size={15} aria-hidden="true" /> <strong>{cards.length}</strong> modules
              </span>
              <span className="dc-summary-pill">
                <CheckCircle2 size={15} aria-hidden="true" /> <strong>{totalSolved}</strong> solved
              </span>
              <span className="dc-summary-pill">
                <Target size={15} aria-hidden="true" /> <strong>{overallPct}%</strong> complete
              </span>
            </div>
          )}
        </div>
      </div>

      {loading && (
        <div className="dc-modules-loading" aria-busy="true" aria-label="Loading modules">
          {[0, 1, 2, 3].map((n) => <div key={n} className="dc-module-skeleton" />)}
        </div>
      )}

      {!loading && error && (
        <div className="dc-modules-error" role="alert">
          <span>{error}</span>
          <button type="button" className="dc-module-btn dc-module-btn--outline" onClick={loadCards}>
            Try again
          </button>
        </div>
      )}

      {!loading && !error && cards.length === 0 && (
        <div className="dc-modules-error" role="status">
          <span>No learning modules are available yet. Please check back soon.</span>
        </div>
      )}

      {!loading && !error && cards.length > 0 && (
        <div className="dc-modules-grid">
          {cards.map((card, index) => (
            <ModuleCard key={card.id} card={card} index={index} />
          ))}
        </div>
      )}
    </div>
  );
}

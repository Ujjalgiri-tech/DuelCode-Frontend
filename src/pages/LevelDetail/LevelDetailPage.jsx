import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { learningService } from "../../services/learningService";
import { unwrap } from "../../services/api";
import { Icon } from "../../components/common/Icon";
import { Loading } from "../../components/common/Spinner";
import { Alert } from "../../components/common/EmptyState";

const STATUS_LABEL = {
  LOCKED: "Locked",
  AVAILABLE: "Available",
  IN_PROGRESS: "In Progress",
  COMPLETED: "Completed",
  MASTERED: "Mastered",
};

const STATUS_STYLE = {
  LOCKED: "bg-slate-500/15 text-slate-300 border-slate-500/30",
  AVAILABLE: "bg-indigo-500/15 text-indigo-300 border-indigo-500/30",
  IN_PROGRESS: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  COMPLETED: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  MASTERED: "bg-amber-500/15 text-[color:var(--warning)] border-amber-500/30",
};

const PROGRESS_BY_STATUS = {
  LOCKED: 0,
  AVAILABLE: 10,
  IN_PROGRESS: 50,
  COMPLETED: 85,
  MASTERED: 100,
};

const DIFFICULTY_STYLE = {
  EASY: "bg-emerald-500/15 text-emerald-300",
  MEDIUM: "bg-amber-500/15 text-[color:var(--warning)]",
  HARD: "bg-rose-500/15 text-rose-300",
};

/**
 * Level detail page (/levels/:level).
 * Loads the personalized level (catalog content + user status + assigned
 * question) from GET /api/levels/{n}. "Start / Continue" calls
 * POST /api/levels/{n}/start, where the backend validates unlock rules and
 * can reject locked levels.
 */
export default function LevelDetailPage() {
  const { level: levelParam } = useParams();
  const navigate = useNavigate();
  const levelNumber = Number.parseInt(levelParam, 10);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [detail, setDetail] = useState(null);
  const [starting, setStarting] = useState(false);
  const [actionError, setActionError] = useState(null);

  const loadDetail = useCallback(async () => {
    if (!Number.isFinite(levelNumber) || levelNumber < 1) {
      setError("This level does not exist.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await learningService.levelDetail(levelNumber);
      setDetail(unwrap(res));
    } catch (e) {
      setError(e?.message || "Could not load level details. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [levelNumber]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadDetail();
  }, [loadDetail]);

  const handleStart = async () => {
    if (starting) return;
    setStarting(true);
    setActionError(null);
    try {
      const res = await learningService.startLevel(levelNumber);
      const updated = unwrap(res);
      setDetail(updated);
      if (updated?.questionId) {
        navigate(`/questions/${updated.questionId}`);
      }
    } catch (e) {
      setActionError(e?.message || "Could not start this level. Please try again.");
    } finally {
      setStarting(false);
    }
  };

  if (loading) return <Loading message="Loading level details..." />;

  if (error) {
    return (
      <div className="space-y-4">
        <Alert type="error">{error}</Alert>
        <div className="flex gap-2">
          <button type="button" className="btn primary" onClick={loadDetail}>Try again</button>
          <Link to="/levels" className="btn secondary">Back to Levels</Link>
        </div>
      </div>
    );
  }

  if (!detail) return null;

  const status = String(detail.status || "LOCKED").toUpperCase();
  const difficulty = String(detail.difficulty || "EASY").toUpperCase();
  const locked = status === "LOCKED";
  const completed = status === "COMPLETED" || status === "MASTERED";
  const progress = PROGRESS_BY_STATUS[status] ?? 0;
  const stars = detail.stars ?? 0;

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div>
        <Link to="/levels" className="inline-flex items-center gap-2 text-sm text-sub hover:text-accent">
          <Icon name="arrow" size={15} className="rotate-180" />
          <span>Back to Learning Path</span>
        </Link>
      </div>

      {/* Overview header */}
      <section className="relative overflow-hidden rounded-2xl border border-border bg-surface p-6 shadow-card">
        <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-indigo-500/10 blur-2xl" />
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 text-xl font-extrabold ${
              locked ? "border-border bg-muted text-quiet" : "border-indigo-400 bg-indigo-500 text-white"
            }`}>
              {locked ? <Icon name="lock" size={22} /> : completed ? <Icon name="check" size={26} /> : detail.levelNumber}
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-quiet">Level {detail.levelNumber}</span>
              <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-text-h">{detail.title}</h1>
              <p className="mt-1 max-w-2xl text-sm text-sub">{detail.description}</p>
            </div>
          </div>
          <span className={`rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-wide ${STATUS_STYLE[status] || STATUS_STYLE.LOCKED}`}>
            {STATUS_LABEL[status] || status}
          </span>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-border bg-bg p-3">
            <p className="text-[11px] uppercase tracking-wide text-quiet">Difficulty</p>
            <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-bold ${DIFFICULTY_STYLE[difficulty] || DIFFICULTY_STYLE.EASY}`}>
              {difficulty}
            </span>
          </div>
          <div className="rounded-xl border border-border bg-bg p-3">
            <p className="text-[11px] uppercase tracking-wide text-quiet">XP reward</p>
            <p className="mt-1 text-sm font-bold text-[color:var(--warning)]">+{detail.xpReward ?? 100} XP</p>
          </div>
          <div className="rounded-xl border border-border bg-bg p-3">
            <p className="text-[11px] uppercase tracking-wide text-quiet">Topic</p>
            <p className="mt-1 truncate text-sm font-bold text-text-h">{detail.moduleName || "General"}</p>
          </div>
          <div className="rounded-xl border border-border bg-bg p-3">
            <p className="text-[11px] uppercase tracking-wide text-quiet">Available challenges</p>
            <p className="mt-1 text-sm font-bold text-text-h">{detail.availableChallenges ?? 0}</p>
          </div>
        </div>

        <div className="mt-5">
          <div className="flex items-center justify-between text-xs text-sub">
            <span>Progress</span>
            <span className="font-semibold text-text-h">{progress}%</span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-cyan-400 transition-all" style={{ width: `${progress}%` }} />
          </div>
        </div>

        {actionError && <div className="mt-4"><Alert type="error">{actionError}</Alert></div>}

        {locked ? (
          <div className="mt-5 flex flex-wrap items-center gap-3 rounded-xl border border-border bg-bg p-4">
            <Icon name="lock" size={20} className="text-quiet" />
            <p className="flex-1 text-sm text-sub">
              {detail.unlockRequirement || "Complete the previous level to unlock this level."}
            </p>
            <Link to="/levels" className="btn secondary">Back to Path</Link>
          </div>
        ) : (
          <div className="mt-5 flex flex-wrap items-center gap-3">
            {!completed && (
              <button type="button" className="btn primary" onClick={handleStart} disabled={starting}>
                <Icon name="play" size={15} />
                {starting ? "Preparing..." : status === "IN_PROGRESS" ? "Continue Level" : "Start Level"}
              </button>
            )}
            {detail.questionId && (
              <Link to={`/questions/${detail.questionId}`} className="btn secondary">
                <Icon name="code" size={15} /> Open Assigned Question
              </Link>
            )}
            {completed && detail.nextLevelNumber && (
              <Link to={`/levels/${detail.nextLevelNumber}`} className="btn primary">
                Next: Level {detail.nextLevelNumber} <Icon name="chevron" size={14} />
              </Link>
            )}
          </div>
        )}
      </section>

      {/* Objectives + skills */}
      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-2xl border border-border bg-surface p-5">
          <h2 className="flex items-center gap-2 text-sm font-bold text-text-h">
            <Icon name="target" size={16} /> Learning Objectives
          </h2>
          <ul className="mt-3 space-y-2">
            {(detail.learningObjectives || []).map((obj, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-sub">
                <Icon name="check" size={15} className="mt-0.5 shrink-0 text-[color:var(--success)]" />
                <span>{obj}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-border bg-surface p-5">
          <h2 className="flex items-center gap-2 text-sm font-bold text-text-h">
            <Icon name="graduation" size={16} /> Required Skills
          </h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {(detail.requiredSkills || []).map((skill, i) => (
              <span key={i} className="rounded-full border border-border bg-bg px-3 py-1 text-xs font-semibold text-sub">
                {skill}
              </span>
            ))}
          </div>
          {detail.recommendationReason && (
            <p className="mt-4 rounded-xl border border-border bg-bg p-3 text-xs leading-relaxed text-sub">
              {detail.recommendationReason}
            </p>
          )}
        </section>
      </div>

      {/* Assigned question */}
      <section className="rounded-2xl border border-border bg-surface p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-bold text-text-h">
              <Icon name="book" size={16} /> Level Challenge
            </h2>
            {detail.questionId ? (
              <div className="mt-2">
                <p className="text-base font-bold text-text-h">{detail.questionTitle || `Question #${detail.questionId}`}</p>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-sub">
                  {detail.questionDifficulty && (
                    <span className={`rounded-full px-2 py-0.5 font-bold ${DIFFICULTY_STYLE[String(detail.questionDifficulty).toUpperCase()] || DIFFICULTY_STYLE.EASY}`}>
                      {String(detail.questionDifficulty).toUpperCase()}
                    </span>
                  )}
                  {detail.questionModuleName && <span>{detail.questionModuleName}</span>}
                </div>
              </div>
            ) : (
              <p className="mt-2 text-sm text-sub">
                {locked ? "Complete the previous level to reveal this challenge." : "A challenge will be assigned when you start the level."}
              </p>
            )}
          </div>
          {detail.questionId && !locked && (
            <Link to={`/questions/${detail.questionId}`} className="btn primary">
              <Icon name="code" size={15} /> Solve Challenge
            </Link>
          )}
        </div>

        {completed && (
          <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-border bg-bg p-4 sm:grid-cols-3">
            <div>
              <p className="text-[11px] uppercase tracking-wide text-quiet">Score</p>
              <p className="mt-1 text-sm font-bold text-text-h">{detail.score != null ? `${Math.round(detail.score)}%` : "—"}</p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wide text-quiet">XP earned</p>
              <p className="mt-1 text-sm font-bold text-emerald-300">+{detail.xpEarned ?? 0} XP</p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wide text-quiet">Stars</p>
              <p className="mt-1 text-sm font-bold text-[color:var(--warning)]">{stars} / 3</p>
            </div>
          </div>
        )}
      </section>

      {detail.nextLevelNumber && !completed && !locked && (
        <section className="rounded-2xl border border-border bg-surface p-5">
          <h2 className="flex items-center gap-2 text-sm font-bold text-text-h">
            <Icon name="trend" size={16} /> Next on your path
          </h2>
          <p className="mt-2 text-sm text-sub">
            Complete this level to unlock Level {detail.nextLevelNumber}: {detail.nextLevelTitle}.
          </p>
        </section>
      )}
    </div>
  );
}

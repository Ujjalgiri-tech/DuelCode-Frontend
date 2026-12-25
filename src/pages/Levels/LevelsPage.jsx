import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { learningService } from "../../services/learningService";
import { unwrap } from "../../services/api";
import { Icon } from "../../components/common/Icon";
import { Loading } from "../../components/common/Spinner";
import { Alert } from "../../components/common/EmptyState";

const STATUS_META = {
  LOCKED: {
    label: "Locked",
    badge: "bg-slate-500/15 text-slate-400 border-slate-500/30",
    card: "border-border bg-surface/70 opacity-80",
    circle: "bg-muted text-quiet border-border",
    action: "Locked",
  },
  AVAILABLE: {
    label: "Available",
    badge: "bg-indigo-500/15 text-indigo-300 border-indigo-500/30",
    card: "border-indigo-500/60 bg-surface shadow-[0_10px_40px_-12px_rgba(99,102,241,0.55)]",
    circle: "bg-indigo-500 text-white border-indigo-400",
    action: "Start Level",
  },
  IN_PROGRESS: {
    label: "In Progress",
    badge: "bg-sky-500/15 text-sky-300 border-sky-500/30",
    card: "border-sky-500/60 bg-surface ring-2 ring-sky-500/25",
    circle: "bg-sky-500 text-white border-sky-400",
    action: "Continue",
  },
  COMPLETED: {
    label: "Completed",
    badge: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    card: "border-emerald-500/50 bg-surface",
    circle: "bg-emerald-500 text-white border-emerald-400",
    action: "Review Level",
  },
  MASTERED: {
    label: "Mastered",
    badge: "bg-amber-500/15 text-[color:var(--warning)] border-amber-500/30",
    card: "border-amber-400/60 bg-surface",
    circle: "bg-amber-400 text-slate-950 border-amber-300",
    action: "Review Level",
  },
};

const DIFFICULTY_META = {
  EASY: "bg-emerald-500/15 text-emerald-300",
  MEDIUM: "bg-amber-500/15 text-[color:var(--warning)]",
  HARD: "bg-rose-500/15 text-rose-300",
};

function normalizeLevel(level) {
  const status = String(level.status || "LOCKED").toUpperCase();
  return {
    number: level.levelNumber,
    title: level.title || `Level ${level.levelNumber}`,
    description: level.description || "",
    difficulty: String(level.difficulty || "EASY").toUpperCase(),
    status,
    xpReward: level.xpReward ?? 100,
    xpEarned: level.xpEarned ?? 0,
    stars: level.stars ?? 0,
    availableChallenges: level.availableChallenges ?? 0,
    questionId: level.questionId ?? null,
    score: level.score ?? 0,
    recommendationReason: level.recommendationReason || "",
  };
}

/**
 * Levels page — personalized gamified learning path.
 * Data comes from GET /api/levels/map (backend catalog + per-user progression);
 * no progression is computed or unlocked on the client.
 */
export default function LevelsPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [map, setMap] = useState(null);

  const loadMap = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await learningService.levelMap();
      const data = unwrap(res);
      const levels = Array.isArray(data?.levels) ? data.levels.map(normalizeLevel) : [];
      setMap({
        overallLevel: data?.overallLevel || "BEGINNER",
        overallSkillScore: data?.overallSkillScore ?? 0,
        currentLevelNumber: data?.currentLevelNumber ?? 1,
        currentStatus: data?.currentStatus || null,
        levels,
      });
    } catch (e) {
      setError(e?.message || "Could not load your learning path. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadMap();
  }, [user, loadMap]);

  if (loading) return <Loading message="Loading your learning path..." />;

  if (error) {
    return (
      <div className="space-y-4">
        <Alert type="error">{error}</Alert>
        <button type="button" className="btn primary" onClick={loadMap}>Try again</button>
      </div>
    );
  }

  const levels = map?.levels || [];
  const completedCount = levels.filter((l) => l.status === "COMPLETED" || l.status === "MASTERED").length;
  const totalXp = levels.reduce((sum, l) => sum + (l.xpEarned || 0), 0);
  const progressPct = levels.length ? Math.round((completedCount / levels.length) * 100) : 0;
  const currentLevel = levels.find((l) => l.number === map?.currentLevelNumber);

  return (
    <div className="space-y-6">
      <div>
        <Link to="/dashboard" className="inline-flex items-center gap-2 text-sm text-sub hover:text-accent">
          <Icon name="arrow" size={15} className="rotate-180" />
          <span>Back to Dashboard</span>
        </Link>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-text-h">Learning Path</h1>
            <p className="mt-1 text-sm text-sub">
              Follow the winding path. Finish each level to unlock the next challenge.
            </p>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-sub">
            <Icon name="graduation" size={15} />
            {map?.overallLevel || "BEGINNER"} · {Math.round(map?.overallSkillScore || 0)} / 100 skill
          </span>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-border bg-surface p-4">
          <p className="text-xs text-quiet">Levels completed</p>
          <p className="mt-1 text-2xl font-extrabold text-text-h">{completedCount}<span className="text-sm font-medium text-sub"> / {levels.length}</span></p>
        </div>
        <div className="rounded-xl border border-border bg-surface p-4">
          <p className="text-xs text-quiet">Total XP earned</p>
          <p className="mt-1 text-2xl font-extrabold text-[color:var(--warning)]">{totalXp}</p>
        </div>
        <div className="rounded-xl border border-border bg-surface p-4">
          <p className="text-xs text-quiet">Current level</p>
          <p className="mt-1 text-2xl font-extrabold text-text-h">{map?.currentLevelNumber ?? "—"}</p>
          <p className="truncate text-xs text-sub">{currentLevel?.title || ""}</p>
        </div>
        <div className="rounded-xl border border-border bg-surface p-4">
          <p className="text-xs text-quiet">Journey progress</p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-300">{progressPct}%</p>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-emerald-400 transition-all" style={{ width: `${progressPct}%` }} />
          </div>
        </div>
      </div>

      {levels.length === 0 ? (
        <div className="rounded-2xl border border-border bg-surface p-10 text-center">
          <Icon name="target" size={36} className="mx-auto text-quiet" />
          <h2 className="mt-3 text-lg font-bold text-text-h">No levels yet</h2>
          <p className="mt-1 text-sm text-sub">Your learning path will appear here after your account is ready.</p>
          <button type="button" className="btn primary mt-4" onClick={loadMap}>Reload path</button>
        </div>
      ) : (
        <div className="relative mx-auto max-w-3xl pb-4">
          {/* Winding connector path drawn behind the nodes */}
          {levels.length > 1 && (
            <svg
              className="pointer-events-none absolute inset-0 hidden h-full w-full sm:block"
              viewBox={`0 0 400 ${levels.length * 190}`}
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              {levels.slice(1).map((level, idx) => {
                const i = idx + 1;
                const prev = i - 1;
                const x1 = prev % 2 === 0 ? 105 : 295;
                const x2 = i % 2 === 0 ? 105 : 295;
                const y1 = prev * 190 + 95;
                const y2 = i * 190 + 95;
                const unlocked = level.status !== "LOCKED";
                return (
                  <path
                    key={`connector-${level.number}`}
                    d={`M ${x1} ${y1} C ${x1} ${y1 + 85}, ${x2} ${y2 - 85}, ${x2} ${y2}`}
                    fill="none"
                    stroke={unlocked ? "#6366f1" : "var(--border)"}
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeDasharray={unlocked ? "0" : "8 12"}
                    opacity={unlocked ? 0.85 : 0.8}
                  />
                );
              })}
            </svg>
          )}

          {levels.map((level, index) => {
            const meta = STATUS_META[level.status] || STATUS_META.LOCKED;
            const locked = level.status === "LOCKED";
            const isCurrent = level.number === map?.currentLevelNumber && !locked;
            const completed = level.status === "COMPLETED" || level.status === "MASTERED";
            const diffClass = DIFFICULTY_META[level.difficulty] || DIFFICULTY_META.EASY;
            const alignClass = index % 2 === 0 ? "justify-start pl-[3%] sm:pl-[5%]" : "justify-end pr-[3%] sm:pr-[5%]";

            const cardBody = (
              <>
                <div className="flex items-start gap-3">
                  <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 text-base font-extrabold shadow-inner ${meta.circle}`}>
                    {completed ? <Icon name="check" size={22} /> : locked ? <Icon name="lock" size={18} /> : level.number}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-widest text-quiet">Level {level.number}</span>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${diffClass}`}>{level.difficulty}</span>
                    </div>
                    <h3 className="mt-1 truncate text-base font-bold text-text-h">{level.title}</h3>
                    {level.description && (
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-sub">{level.description}</p>
                    )}
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[color:var(--warning)]">
                    <Icon name="sparkle" size={14} /> +{level.xpReward} XP
                  </span>
                  <div className="flex items-center gap-1" aria-label={`${level.stars} of 3 stars`}>
                    {[1, 2, 3].map((n) => (
                      <svg key={n} width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"
                        fill={n <= level.stars ? "#fbbf24" : "none"}
                        stroke={n <= level.stars ? "#fbbf24" : "var(--quiet)"}
                        strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3Z" />
                      </svg>
                    ))}
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${meta.badge}`}>
                    {meta.label}
                  </span>
                  {level.availableChallenges > 0 && (
                    <span className="text-[11px] text-sub">{level.availableChallenges} challenges</span>
                  )}
                  {completed && level.xpEarned > 0 && (
                    <span className="text-[11px] font-semibold text-emerald-300">+{level.xpEarned} XP earned</span>
                  )}
                </div>

                {locked ? (
                  <p className="mt-3 flex items-center gap-1.5 text-[11px] text-sub">
                    <Icon name="lock" size={12} /> Complete the previous level to unlock
                  </p>
                ) : (
                  <div className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-accent">
                    {meta.action}
                    <Icon name="chevron" size={13} />
                  </div>
                )}
              </>
            );

            return (
              <div key={level.number} className="relative flex h-[190px] items-center">
                <div className={`flex w-full ${alignClass}`}>
                  {locked ? (
                    <div
                      className={`relative w-[280px] max-w-[86vw] rounded-2xl border p-4 shadow-lg ${meta.card}`}
                      aria-label={`Level ${level.number}: ${level.title} (locked)`}
                    >
                      {cardBody}
                    </div>
                  ) : (
                    <Link
                      to={`/levels/${level.number}`}
                      className={`relative w-[280px] max-w-[86vw] rounded-2xl border p-4 shadow-lg transition-transform duration-200 hover:-translate-y-1 hover:border-indigo-400 focus-visible:-translate-y-1 ${meta.card} ${isCurrent ? "ring-2 ring-indigo-400/60" : ""}`}
                      aria-label={`Level ${level.number}: ${level.title} (${meta.label})`}
                    >
                      {isCurrent && (
                        <span className="absolute -top-2.5 right-4 rounded-full bg-indigo-500 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white shadow">
                          You are here
                        </span>
                      )}
                      {cardBody}
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

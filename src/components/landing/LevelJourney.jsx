import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowRight, CheckCircle2, ChevronRight, LockKeyhole, Play, Sparkles, Star, Zap,
} from "lucide-react";
import { Reveal, SectionHeading } from "./Reveal";
import { useAuthModal } from "../../context/useAuthModal";
import { LEVELS_PREVIEW } from "../../data/landingPreview";

const DIFFICULTY_LABEL = { EASY: "Easy", MEDIUM: "Medium", HARD: "Hard" };
const ROW_HEIGHT = 158;

function buildPath(count) {
  if (count < 2) return "";
  const xL = 32;
  const xR = 968;
  let d = `M ${xL} ${ROW_HEIGHT / 2}`;
  for (let i = 1; i < count; i++) {
    const prevEven = (i - 1) % 2 === 0;
    const x1 = prevEven ? xL : xR;
    const x2 = prevEven ? xR : xL;
    const y1 = (i - 1) * ROW_HEIGHT + ROW_HEIGHT / 2;
    const y2 = i * ROW_HEIGHT + ROW_HEIGHT / 2;
    d += ` C ${x1} ${y1 + 64}, ${x2} ${y2 - 64}, ${x2} ${y2}`;
  }
  return d;
}

/**
 * Connected gamified level map. The catalog can come from the backend, but
 * progression on this public page is clearly a preview: only Level 1 is open
 * to every visitor; real progress and unlocks live in the signed-in account.
 */
export function LevelJourney({ levels = LEVELS_PREVIEW, catalogSource = "preview" }) {
  const reduce = useReducedMotion();
  const { openRegister } = useAuthModal();
  const rows = levels.length ? levels : LEVELS_PREVIEW;
  const height = rows.length * ROW_HEIGHT;
  const pathD = buildPath(rows.length);
  const totalXp = rows.reduce((sum, l) => sum + (Number(l.xpReward) || 0), 0);

  return (
    <section id="levels" className="dc-section dc-levels-section" aria-labelledby="dc-levels-title">
      <div className="dc-container">
        <Reveal>
          <SectionHeading
            eyebrow="Gamified progression"
            title="YOUR CODING JOURNEY STARTS HERE"
            text="Every problem is a challenge. Every solution moves you forward."
            id="dc-levels-title"
          />
        </Reveal>

        <Reveal className="dc-journey-top" delay={0.08}>
          <div className="dc-preview-pill">
            <span className="dc-preview-dot" aria-hidden="true" />
            Journey preview · {catalogSource === "backend" ? "live DuelCode catalog" : "sample catalog"}
          </div>
          <div className="dc-journey-legend" aria-label="Level state legend">
            <span><i className="dot-lime" /> Completed</span>
            <span><i className="dot-indigo" /> Available</span>
            <span><i className="dot-muted" /> Locked preview</span>
          </div>
          <div className="dc-journey-xp">
            <Sparkles size={15} aria-hidden="true" />
            <span>{totalXp.toLocaleString()} XP total path reward</span>
          </div>
        </Reveal>

        <div className="dc-journey" style={{ minHeight: height }}>
          <svg
            className="dc-journey-svg"
            viewBox={`0 0 1000 ${height}`}
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              d={pathD}
              fill="none"
              stroke="rgba(148,163,184,0.18)"
              strokeWidth="3"
              strokeDasharray="5 10"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
            <motion.path
              d={pathD}
              fill="none"
              stroke="url(#dc-path-gradient)"
              strokeWidth="3"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
              initial={reduce ? false : { pathLength: 0, opacity: 0.4 }}
              whileInView={{ pathLength: 1, opacity: 1 }}
              viewport={{ once: true, amount: 0.12 }}
              transition={{ duration: reduce ? 0 : 1.7, ease: [0.22, 1, 0.36, 1] }}
            />
            <defs>
              <linearGradient id="dc-path-gradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#34d399" />
                <stop offset="35%" stopColor="#22d3ee" />
                <stop offset="100%" stopColor="#6366f1" />
              </linearGradient>
            </defs>
          </svg>

          <ol className="dc-journey-list" aria-label="DuelCode level preview">
            {rows.map((level, index) => {
              const side = index % 2 === 0 ? "left" : "right";
              const available = level.levelNumber === 1;
              const difficulty = String(level.difficulty || "EASY").toUpperCase();
              const showCompletedSample = false; // no invented user progress
              return (
                <li
                  key={level.levelNumber}
                  className={`dc-level-row dc-level-row--${side}${available ? " is-available" : " is-locked"}`}
                  style={{ minHeight: ROW_HEIGHT }}
                >
                  <div className="dc-level-node-slot">
                    <motion.div
                      className={`dc-level-node${available ? " dc-level-node--available" : " dc-level-node--locked"}`}
                      initial={reduce ? false : { scale: 0.65, opacity: 0 }}
                      whileInView={{ scale: 1, opacity: 1 }}
                      viewport={{ once: true, amount: 0.5 }}
                      transition={{ duration: 0.5, delay: index * 0.045, ease: [0.22, 1, 0.36, 1] }}
                      aria-hidden="true"
                    >
                      {available ? <Play size={22} fill="currentColor" /> : <LockKeyhole size={19} />}
                      {available && <span className="dc-node-pulse" />}
                    </motion.div>
                  </div>

                  <Reveal delay={Math.min(index * 0.04, 0.32)} y={18} className="dc-level-card-wrap">
                    {available ? (
                      <Link
                        to="/level-1"
                        className="dc-level-card dc-level-card--available"
                        aria-label={`Level ${level.levelNumber}: ${level.title}. Open Level 1`}
                      >
                        <LevelCardBody
                          level={level}
                          available
                          difficulty={difficulty}
                          completedSample={showCompletedSample}
                        />
                      </Link>
                    ) : (
                      <button
                        type="button"
                        className="dc-level-card dc-level-card--locked"
                        onClick={openRegister}
                        aria-label={`Level ${level.levelNumber}: ${level.title}. Locked preview. Get started to unlock.`}
                      >
                        <LevelCardBody level={level} available={false} difficulty={difficulty} />
                      </button>
                    )}
                  </Reveal>
                </li>
              );
            })}
          </ol>
        </div>

        <Reveal className="dc-journey-foot" delay={0.1}>
          <Link to="/level-1" className="dc-btn dc-btn--primary dc-btn--lg">
            Start Your First Level <ArrowRight size={18} aria-hidden="true" />
          </Link>
          <p>
            <strong>Preview only.</strong> Locked nodes show the real DuelCode catalog. Your own completed
            levels, XP and unlocks are calculated by the backend after accepted submissions.
          </p>
        </Reveal>
      </div>
    </section>
  );
}

function LevelCardBody({ level, available, difficulty }) {
  return (
    <>
      <div className="dc-level-card-head">
        <span className="dc-level-number">LEVEL {String(level.levelNumber).padStart(2, "0")}</span>
        <span className={`dc-difficulty dc-difficulty--${difficulty.toLowerCase()}`}>
          {DIFFICULTY_LABEL[difficulty] || difficulty}
        </span>
      </div>
      <h3>{level.title}</h3>
      <p>{level.description}</p>
      <div className="dc-level-meta">
        <span className="dc-level-xp"><Zap size={14} aria-hidden="true" /> +{level.xpReward ?? 100} XP</span>
        {level.moduleName && <span className="dc-level-topic">{level.moduleName}</span>}
        {available ? (
          <span className="dc-level-status dc-level-status--available">
            Available now · Free preview <ChevronRight size={14} aria-hidden="true" />
          </span>
        ) : (
          <span className="dc-level-status dc-level-status--locked">
            <LockKeyhole size={13} aria-hidden="true" /> Locked preview
          </span>
        )}
      </div>
      {!available && (
        <div className="dc-level-lock-hint">
          Complete the previous level in your account to unlock <Star size={12} aria-hidden="true" />
        </div>
      )}
    </>
  );
}

export default LevelJourney;

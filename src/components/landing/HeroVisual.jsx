import { motion, useReducedMotion } from "motion/react";
import { CheckCircle2, Code2, LockKeyhole, Play, Sparkles, Terminal, Zap } from "lucide-react";

const CODE_LINES = [
  { n: 1, parts: [["kw", "def"], [" ", " two_sum"], ["fn", "(nums, target)"], ["p", ":"]] },
  { n: 2, parts: [[" ", "    seen = "], ["str", "{}"]] },
  { n: 3, parts: [["kw", "    for"], [" ", " i, value "], ["kw", "in"], [" ", " enumerate(nums):"]] },
  { n: 4, parts: [[" ", "        diff = target - value"]] },
  { n: 5, parts: [["kw", "        if"], [" ", " diff "], ["kw", "in"], [" ", " seen:"]] },
  { n: 6, parts: [["kw", "            return"], [" ", " [seen[diff], i]"]] },
  { n: 7, parts: [[" ", "        seen[value] = i"]] },
];

const EASE = [0.22, 1, 0.36, 1];

function MiniPath() {
  return (
    <div className="dc-mini-path" aria-hidden="true">
      <svg viewBox="0 0 220 74" preserveAspectRatio="none">
        <path d="M 26 38 C 66 38, 72 12, 110 12 S 154 38, 194 38" fill="none" stroke="rgba(148,163,184,0.22)" strokeWidth="3" strokeLinecap="round" />
        <path d="M 26 38 C 66 38, 72 12, 110 12" fill="none" stroke="var(--dc-lime)" strokeWidth="3" strokeLinecap="round" />
      </svg>
      <span className="dc-mini-node dc-mini-node--done"><CheckCircle2 size={16} /></span>
      <span className="dc-mini-node dc-mini-node--active"><Play size={13} /></span>
      <span className="dc-mini-node dc-mini-node--locked"><LockKeyhole size={13} /></span>
    </div>
  );
}

/**
 * Original DuelCode hero UI composition: editor preview, connected level path,
 * completed/locked states, XP and a successful result. It is an illustrative
 * interface preview, not a live user record.
 */
export function HeroVisual() {
  const reduce = useReducedMotion();
  const float = (delay = 0, range = 7) => (
    reduce ? {} : { animate: { y: [0, -range, 0] }, transition: { duration: 5.2, repeat: Infinity, ease: "easeInOut", delay } }
  );

  return (
    <div className="dc-hero-visual" aria-label="Illustrative preview of the DuelCode coding workspace">
      <div className="dc-hero-aura" aria-hidden="true" />
      <div className="dc-hero-symbols" aria-hidden="true">
        <span>{'{}'}</span>
        <span>{'</>'}</span>
        <span>#</span>
      </div>

      <motion.div
        className="dc-hero-window"
        initial={reduce ? false : { opacity: 0, y: 26, rotateX: 4 }}
        animate={{ opacity: 1, y: 0, rotateX: 0 }}
        transition={{ duration: 0.85, delay: 0.12, ease: EASE }}
      >
        <div className="dc-window-bar">
          <div className="dc-window-dots" aria-hidden="true"><i /><i /><i /></div>
          <span className="dc-window-file"><Code2 size={13} aria-hidden="true" /> two_sum.py</span>
          <span className="dc-window-tag"><Sparkles size={12} aria-hidden="true" /> UI preview</span>
        </div>

        <div className="dc-hero-window-body">
          <div className="dc-hero-editor">
            <div className="dc-editor-tabs" aria-hidden="true">
              <span className="is-active">two_sum.py</span>
              <span>test_cases</span>
              <span>output</span>
            </div>
            <pre className="dc-hero-code" aria-hidden="true">
              {CODE_LINES.map((line, i) => (
                <motion.div
                  key={line.n}
                  className="dc-code-line"
                  initial={reduce ? false : { opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.32, delay: 0.35 + i * 0.07, ease: EASE }}
                >
                  <b>{line.n}</b>
                  <span>
                    {line.parts.map(([cls, text], j) => (
                      <em key={j} className={`dc-tok-${cls.trim() || "plain"}`}>{text}</em>
                    ))}
                  </span>
                </motion.div>
              ))}
            </pre>

            <div className="dc-hero-terminal">
              <div className="dc-terminal-head">
                <span><Terminal size={13} aria-hidden="true" /> Run result</span>
                <span className="dc-status-pill dc-status-pill--ok"><CheckCircle2 size={12} aria-hidden="true" /> Accepted</span>
              </div>
              <div className="dc-terminal-output">
                <span className="dc-term-key">stdout</span>
                <code>[0, 1]</code>
                <span className="dc-term-meta">Sample tests passed · 0.04s · 12.4 MB</span>
              </div>
            </div>
          </div>

          <aside className="dc-hero-aside">
            <div className="dc-hero-panel">
              <div className="dc-panel-label"><span>Your path</span><small>preview</small></div>
              <MiniPath />
              <div className="dc-mini-legend">
                <span><i className="dot-lime" /> Completed</span>
                <span><i className="dot-indigo" /> Current</span>
                <span><i className="dot-muted" /> Locked</span>
              </div>
            </div>

            <div className="dc-hero-panel dc-hero-panel--result">
              <div className="dc-result-icon"><CheckCircle2 size={18} aria-hidden="true" /></div>
              <div>
                <strong>Solution accepted</strong>
                <small>Real judge result after official submit</small>
              </div>
            </div>

            <div className="dc-hero-panel dc-hero-panel--xp">
              <div className="dc-panel-label"><span>Level progress</span><strong>1 / 10</strong></div>
              <div className="dc-progress-track" aria-hidden="true">
                <motion.div
                  className="dc-progress-fill"
                  initial={reduce ? false : { width: 0 }}
                  animate={{ width: "12%" }}
                  transition={{ duration: 1.1, delay: 0.7, ease: EASE }}
                />
              </div>
              <div className="dc-xp-row"><span><Zap size={13} aria-hidden="true" /> +100 XP reward</span><small>Level 1</small></div>
            </div>
          </aside>
        </div>
      </motion.div>

      <motion.div className="dc-float dc-float--xp" {...float(0.2, 6)}>
        <span className="dc-float-icon"><Zap size={17} aria-hidden="true" /></span>
        <span><strong>+100 XP</strong><small>Level 1 reward</small></span>
      </motion.div>

      <motion.div className="dc-float dc-float--done" {...float(1.1, 5)}>
        <span className="dc-float-icon dc-float-icon--lime"><CheckCircle2 size={17} aria-hidden="true" /></span>
        <span><strong>Level complete</strong><small>Accepted verdict</small></span>
      </motion.div>
    </div>
  );
}

export default HeroVisual;

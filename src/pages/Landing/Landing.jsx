import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { motion, useReducedMotion } from "motion/react";
import {
  Activity, AlertTriangle, ArrowRight, Award, BarChart3, BookOpen, BrainCircuit, Check,
  ChevronDown, Code2, Cpu, Gauge, History, Layers, LockKeyhole, Play, Rocket, ShieldCheck,
  Sparkles, Swords, Target, Terminal, TrendingUp, Trophy, Unlock, Zap,
} from "lucide-react";
import { LandingNavbar } from "../../components/landing/LandingNavbar";
import { LandingFooter } from "../../components/landing/LandingFooter";
import { HeroVisual } from "../../components/landing/HeroVisual";
import { LandingModules } from "../../components/landing/LandingModules";
import { Reveal, SectionHeading } from "../../components/landing/Reveal";
import CodeShowcaseLazy from "../../components/landing/CodeShowcaseLazy";
import { jumpToTop, scrollToId } from "../../components/landing/scroll";
import { useAuthModal } from "../../context/useAuthModal";
import { useAuth } from "../../context/AuthContext";
import { questionService } from "../../services/questionService";
import { codeService } from "../../services/codeService";
import { moduleService } from "../../services/moduleService";
import { unwrap } from "../../services/api";
import {
  ADAPTIVE_METRICS, HOW_IT_WORKS_STEPS, LANGUAGES_PREVIEW, LEVELS_PREVIEW,
  MODULES_PREVIEW, SKILL_DEMO, XP_FEATURES,
} from "../../data/landingPreview";
import "../../styles/landing.css";

const STEP_ICONS = { rocket: Rocket, code: Code2, terminal: Terminal, unlock: Unlock, swords: Swords };
const METRIC_ICONS = {
  target: Target, layers: Layers, "bar-chart": BarChart3, activity: Activity,
  "alert-triangle": AlertTriangle, "trending-up": TrendingUp,
};
const XP_ICONS = { sparkles: Sparkles, unlock: Unlock, award: Award, history: History };

const TRUST_POINTS = [
  { icon: ShieldCheck, label: "Real judge verdicts" },
  { icon: BrainCircuit, label: "Adaptive skill insights" },
  { icon: Trophy, label: "10-level journey" },
  { icon: Swords, label: "Contests & skill challenges" },
];

const ABOUT_PILLARS = [
  { title: "Programming practice", text: "A curated problem bank with samples, constraints and starter code for real coding practice.", icon: Code2 },
  { title: "Adaptive learning", text: "Skill profiles and recommendations built from your real accuracy, difficulty and topic history.", icon: BrainCircuit },
  { title: "Gamified progression", text: "A connected ten-level path where accepted solutions unlock the next challenge.", icon: Unlock },
  { title: "Competitive problem solving", text: "Contests, leaderboards and a preview Challenge Arena to compare problem-solving approaches.", icon: Swords },
  { title: "Skill evaluation", text: "Verdicts, runtime and memory from the judge reveal strengths and topics to improve.", icon: Gauge },
  { title: "Performance tracking", text: "Submissions, solved problems and progress stay together in one personal workspace.", icon: TrendingUp },
];

const EASE = [0.22, 1, 0.36, 1];

export default function LandingPage() {
  const location = useLocation();
  const reduce = useReducedMotion();
  const { openRegister } = useAuthModal();
  const { user } = useAuth();
  const [levels, setLevels] = useState(LEVELS_PREVIEW);
  const [catalogSource, setCatalogSource] = useState("preview");
  const [languages, setLanguages] = useState(LANGUAGES_PREVIEW);
  const [modules, setModules] = useState(MODULES_PREVIEW);
  const [modulesSource, setModulesSource] = useState("preview");
  const [modulesLoading, setModulesLoading] = useState(true);

  // Fetch the real public level catalog and executable language list. On
  // failure keep clearly labeled preview content; never fake user progress.
  useEffect(() => {
    let active = true;
    Promise.allSettled([
      typeof questionService.publicLevels === "function"
        ? questionService.publicLevels()
        : Promise.reject(new Error("Public levels unavailable")),
      typeof codeService.executionLanguages === "function"
        ? codeService.executionLanguages()
        : Promise.reject(new Error("Execution languages unavailable")),
    ]).then(([levelsResult, languagesResult]) => {
      if (!active) return;
      if (levelsResult.status === "fulfilled") {
        const list = unwrap(levelsResult.value);
        if (Array.isArray(list) && list.length) {
          setLevels(list.map((l) => ({
            levelNumber: l.levelNumber,
            title: l.title,
            description: l.description,
            difficulty: String(l.difficulty || "EASY").toUpperCase(),
            xpReward: l.xpReward ?? 100,
            moduleName: l.moduleName || "",
          })));
          setCatalogSource("backend");
        }
      }
      if (languagesResult.status === "fulfilled") {
        const list = unwrap(languagesResult.value);
        if (Array.isArray(list) && list.length) {
          setLanguages(list.map((l) => ({
            canonicalKey: String(l.canonicalKey || l.language || "").toUpperCase(),
            name: l.name || l.canonicalKey || l.language,
            compiler: l.compiler || "",
            available: l.available !== false,
          })).filter((l) => l.canonicalKey));
        }
      }
    }).catch(() => { /* keep preview fallbacks */ });
    return () => { active = false; };
  }, []);

  // Landing Levels section: signed-in users see their own module progress from
  // /api/modules/overview; guests see the public module catalog from
  // /api/public/modules. If either fails, keep the clearly labelled preview.
  const userId = user?.id;
  const userEmail = user?.email;
  const isGuest = !userId && !userEmail;
  useEffect(() => {
    let active = true;
    setModulesLoading(true);
    const request = isGuest
      ? (typeof moduleService.publicOverview === "function"
        ? moduleService.publicOverview()
        : Promise.reject(new Error("Public modules unavailable")))
      : moduleService.overview();
    Promise.resolve(request)
      .then((res) => {
        if (!active) return;
        const list = unwrap(res);
        if (Array.isArray(list) && list.length) {
          setModules(list);
          setModulesSource("backend");
        } else {
          setModules(MODULES_PREVIEW);
          setModulesSource("preview");
        }
      })
      .catch(() => {
        if (!active) return;
        setModules(MODULES_PREVIEW);
        setModulesSource("preview");
      })
      .finally(() => {
        if (active) setModulesLoading(false);
      });
    return () => { active = false; };
  }, [isGuest, userId, userEmail]);

  // Logo / nav return and section-link scroll behavior.
  useEffect(() => {
    if (location.state?.resetScroll) {
      jumpToTop();
      const timer = setTimeout(jumpToTop, 30);
      return () => clearTimeout(timer);
    }
    if (location.state?.scrollTo) {
      const id = location.state.scrollTo;
      const timer = setTimeout(() => scrollToId(id, false), 30);
      return () => clearTimeout(timer);
    }
    if (location.hash) {
      const id = location.hash.replace("#", "");
      const timer = setTimeout(() => scrollToId(id, false), 40);
      return () => clearTimeout(timer);
    }
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.key]);

  // Instant jump keeps the CTA reliable in every browser context; section reveals still animate in view.
  const explore = () => scrollToId("how-it-works", false);

  return (
    <div className="dc-site dc-landing">
      <LandingNavbar />

      <main>
        {/* ---------- HERO ---------- */}
        <section id="home" className="dc-hero" aria-labelledby="dc-hero-title">
          <div className="dc-hero-backdrop" aria-hidden="true">
            <div className="dc-hero-grid-lines" />
            <div className="dc-hero-orb dc-hero-orb--one" />
            <div className="dc-hero-orb dc-hero-orb--two" />
          </div>

          <div className="dc-container dc-hero-grid">
            <div className="dc-hero-copy">
              <motion.div
                className="dc-hero-eyebrow"
                initial={reduce ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease: EASE }}
              >
                <span className="dc-live-pill"><i aria-hidden="true" /> Gamified coding arena</span>
                <span className="dc-hero-eyebrow-sep" aria-hidden="true" />
                <span>Level 1 open to try</span>
              </motion.div>

              <motion.h1
                id="dc-hero-title"
                initial={reduce ? false : { opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.08, ease: EASE }}
              >
                <span className="dc-hero-line">LEVEL UP</span>{" "}
                <span className="dc-hero-line">YOUR <em>CODING.</em></span>
              </motion.h1>

              <motion.p
                className="dc-hero-sub"
                initial={reduce ? false : { opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.18, ease: EASE }}
              >
                Learn programming through challenges, unlock new levels, improve your problem-solving
                skills, and compete with other developers.
              </motion.p>

              <motion.div
                className="dc-hero-actions"
                initial={reduce ? false : { opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.28, ease: EASE }}
              >
                <Link to="/level-1" className="dc-btn dc-btn--primary dc-btn--xl dc-btn--hero">
                  Start Your First Level <ArrowRight size={19} aria-hidden="true" />
                </Link>
                <button type="button" className="dc-btn dc-btn--secondary dc-btn--xl" onClick={explore}>
                  Explore DuelCode <ChevronDown size={18} aria-hidden="true" />
                </button>
              </motion.div>

              <motion.ul
                className="dc-hero-points"
                initial={reduce ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.6, delay: 0.42 }}
              >
                <li><Check size={15} aria-hidden="true" /> No account needed for Level 1</li>
                <li><Check size={15} aria-hidden="true" /> Real backend code execution</li>
                <li><Check size={15} aria-hidden="true" /> Official XP after sign-in</li>
              </motion.ul>
            </div>

            <HeroVisual />
          </div>

          <div className="dc-container">
            <Reveal className="dc-trust-strip" delay={0.1}>
              {TRUST_POINTS.map(({ icon: TrustIcon, label }) => (
                <div key={label} className="dc-trust-item">
                  <TrustIcon size={17} aria-hidden="true" />
                  <span>{label}</span>
                </div>
              ))}
            </Reveal>
          </div>
        </section>

        {/* ---------- LEARNING MODULES (Levels) ---------- */}
        <LandingModules
          modules={modules}
          loading={modulesLoading}
          source={modulesSource}
          isGuest={isGuest}
          onGuestStart={openRegister}
        />

        {/* ---------- HOW IT WORKS ---------- */}
        <section id="how-it-works" className="dc-section dc-how-section" aria-labelledby="dc-how-title">
          <div className="dc-container">
            <Reveal>
              <SectionHeading
                eyebrow="How DuelCode works"
                title="FROM BEGINNER TO PROBLEM-SOLVING PRO"
                text="Five clear steps connect your first line of code to real progress and friendly competition."
                id="dc-how-title"
              />
            </Reveal>

            <div className="dc-how-grid">
              {HOW_IT_WORKS_STEPS.map((step, index) => {
                const StepIcon = STEP_ICONS[step.icon] || Code2;
                return (
                  <Reveal key={step.title} delay={index * 0.07} className="dc-how-card-wrap">
                    <article className="dc-how-card">
                      <div className="dc-how-top">
                        <span className="dc-how-number">{step.number}</span>
                        <span className="dc-how-icon"><StepIcon size={21} aria-hidden="true" /></span>
                      </div>
                      <h3>{step.title}</h3>
                      <p>{step.text}</p>
                      <div className="dc-how-connector" aria-hidden="true">
                        {index < HOW_IT_WORKS_STEPS.length - 1 ? <ArrowRight size={15} /> : <Check size={15} />}
                      </div>
                    </article>
                  </Reveal>
                );
              })}
            </div>

            <Reveal className="dc-how-cta" delay={0.15}>
              <Link to="/level-1" className="dc-btn dc-btn--primary">
                <Rocket size={16} aria-hidden="true" /> Try Step 1 Now — Level 1
              </Link>
              <span>Read the problem, write code and run it in the real workspace. Sign in only when you want to submit.</span>
            </Reveal>
          </div>
        </section>

        {/* ---------- ADAPTIVE LEARNING ---------- */}
        <section id="adaptive" className="dc-section dc-adaptive-section" aria-labelledby="dc-adaptive-title">
          <div className="dc-container dc-adaptive-grid">
            <div>
              <Reveal>
                <SectionHeading
                  eyebrow="Adaptive learning"
                  title="NOT EVERY CODER LEARNS THE SAME WAY"
                  text="DuelCode builds a learning profile from your real performance. It measures accuracy, problem difficulty, topic mastery, execution results, error patterns and improvement over time."
                  align="left"
                  id="dc-adaptive-title"
                />
              </Reveal>

              <div className="dc-metrics-grid">
                {ADAPTIVE_METRICS.map((metric, index) => {
                  const MetricIcon = METRIC_ICONS[metric.icon] || Target;
                  return (
                    <Reveal key={metric.title} delay={index * 0.05} className="dc-metric-wrap">
                      <article className="dc-metric-card">
                        <span className="dc-metric-icon"><MetricIcon size={18} aria-hidden="true" /></span>
                        <div>
                          <h3>{metric.title}</h3>
                          <p>{metric.text}</p>
                        </div>
                      </article>
                    </Reveal>
                  );
                })}
              </div>

              <Reveal className="dc-adaptive-note" delay={0.1}>
                <BrainCircuit size={18} aria-hidden="true" />
                <p>
                  The adaptive engine recommends your next level based on actual submission history. Strong
                  accuracy steps difficulty up; repeated errors or slow runs schedule more practice first.
                </p>
              </Reveal>
            </div>

            <Reveal className="dc-adaptive-visual" delay={0.12}>
              <div className="dc-demo-tag"><span aria-hidden="true" /> Demonstration data · not your account</div>
              <div className="dc-adaptive-panel">
                <div className="dc-adaptive-head">
                  <div>
                    <span className="dc-panel-kicker">Sample skill profile</span>
                    <h3>Topic mastery preview</h3>
                  </div>
                  <span className="dc-sample-badge">DEMO</span>
                </div>

                <div className="dc-skill-bars">
                  {SKILL_DEMO.map((skill, index) => (
                    <div className="dc-skill-row" key={skill.topic}>
                      <div className="dc-skill-label">
                        <span>{skill.topic}</span>
                        <strong>{skill.value}%</strong>
                      </div>
                      <div className="dc-skill-track">
                        <motion.div
                          className="dc-skill-fill"
                          initial={reduce ? false : { width: 0 }}
                          whileInView={{ width: `${skill.value}%` }}
                          viewport={{ once: true, amount: 0.6 }}
                          transition={{ duration: 0.9, delay: 0.1 + index * 0.08, ease: EASE }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="dc-insight-preview">
                  <div className="dc-insight-row">
                    <span className="dc-insight-icon"><TrendingUp size={16} aria-hidden="true" /></span>
                    <div>
                      <strong>Improvement trend</strong>
                      <p>Recent attempts compared with older results</p>
                    </div>
                    <span className="dc-insight-value">+12%</span>
                  </div>
                  <div className="dc-insight-row">
                    <span className="dc-insight-icon dc-insight-icon--amber"><Target size={16} aria-hidden="true" /></span>
                    <div>
                      <strong>Next recommendation (example)</strong>
                      <p>Practice one more Searching challenge before moving up</p>
                    </div>
                  </div>
                </div>

                <p className="dc-demo-footnote">
                  Figures above are illustrative demo values. Your real skill profile uses your account's
                  official submission history and backend-defined scoring rules.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ---------- CODE EXECUTION ---------- */}
        <section id="code-execution" className="dc-section dc-code-section" aria-labelledby="dc-code-title">
          <div className="dc-container">
            <Reveal>
              <SectionHeading
                eyebrow="Real code execution"
                title="WRITE. RUN. IMPROVE. REPEAT."
                text="A focused workspace with a real Monaco editor, backend sandbox execution and clear output for every run."
                id="dc-code-title"
              />
            </Reveal>

            <div className="dc-code-grid">
              <Reveal className="dc-code-copy" delay={0.08}>
                <div className="dc-code-copy-inner">
                  <span className="dc-code-tag"><Terminal size={14} aria-hidden="true" /> Workspace highlights</span>
                  <h3>The same editor used on every DuelCode problem.</h3>
                  <p>
                    Language options come from the live backend list:{" "}
                    <strong>{languages.map((l) => l.name).join(" · ")}</strong>. Pick a language, edit the
                    starter code and run it against custom input. The result panel shows standard output,
                    compiler messages, runtime errors, execution time and memory.
                  </p>
                  <ul className="dc-check-list">
                    <li><Check size={15} aria-hidden="true" /> Run Code executes with your custom input only; hidden tests are never exposed.</li>
                    <li><Check size={15} aria-hidden="true" /> Submit Solution judges official test cases on the server and updates progress.</li>
                    <li><Check size={15} aria-hidden="true" /> Compilation errors, runtime errors and verdicts are displayed directly from the judge.</li>
                  </ul>
                  <div className="dc-code-callout">
                    <LockKeyhole size={15} aria-hidden="true" />
                    <span>In the demo below, Run works without an account. Submit opens Level 1 for the official flow.</span>
                  </div>
                </div>
              </Reveal>

              <Reveal className="dc-code-preview-wrap" delay={0.15}>
                <CodeShowcaseLazy languages={languages} />
              </Reveal>
            </div>
          </div>
        </section>

        {/* ---------- XP AND GAMIFICATION ---------- */}
        <section id="xp" className="dc-section dc-xp-section" aria-labelledby="dc-xp-title">
          <div className="dc-container">
            <Reveal>
              <SectionHeading
                eyebrow="XP & gamification"
                title="EVERY SOLUTION MOVES YOU FORWARD"
                text="Official XP, unlocks and mastery follow real backend rules. Opening a problem or running code repeatedly does not award progress."
                id="dc-xp-title"
              />
            </Reveal>

            <div className="dc-xp-grid">
              <Reveal className="dc-xp-visual" delay={0.08}>
                <div className="dc-demo-tag"><span aria-hidden="true" /> Illustration preview · sample progression</div>
                <div className="dc-xp-panel">
                  <div className="dc-xp-panel-head">
                    <div>
                      <span className="dc-panel-kicker">Journey progress</span>
                      <h3>Level unlocks &amp; rewards</h3>
                    </div>
                    <span className="dc-sample-badge">PREVIEW</span>
                  </div>

                  <div className="dc-xp-progress">
                    <div className="dc-xp-progress-label">
                      <span>Sample path progress</span>
                      <strong>1 / 10 levels</strong>
                    </div>
                    <div className="dc-xp-track" aria-hidden="true">
                      <motion.div
                        className="dc-xp-fill"
                        initial={reduce ? false : { width: 0 }}
                        whileInView={{ width: "10%" }}
                        viewport={{ once: true, amount: 0.6 }}
                        transition={{ duration: 1.1, ease: EASE }}
                      />
                    </div>
                  </div>

                  <div className="dc-xp-levels">
                    {levels.slice(0, 5).map((level, index) => {
                      const unlocked = index === 0;
                      return (
                        <motion.div
                          key={level.levelNumber}
                          className={`dc-xp-level${unlocked ? " is-open" : ""}`}
                          initial={reduce ? false : { opacity: 0, x: -12 }}
                          whileInView={{ opacity: 1, x: 0 }}
                          viewport={{ once: true, amount: 0.5 }}
                          transition={{ duration: 0.45, delay: index * 0.07, ease: EASE }}
                        >
                          <span className="dc-xp-level-num">{level.levelNumber}</span>
                          <div className="dc-xp-level-info">
                            <strong>{level.title}</strong>
                            <small>{unlocked ? "Available · start here" : "Locked · complete previous level"}</small>
                          </div>
                          <span className="dc-xp-level-reward">
                            {unlocked ? <Sparkles size={14} aria-hidden="true" /> : <LockKeyhole size={14} aria-hidden="true" />}
                            +{level.xpReward} XP
                          </span>
                        </motion.div>
                      );
                    })}
                  </div>

                  <div className="dc-achievement-row">
                    <span><Trophy size={14} aria-hidden="true" /> First accepted solution</span>
                    <span><Award size={14} aria-hidden="true" /> Skill mastery</span>
                    <span><Zap size={14} aria-hidden="true" /> XP milestone</span>
                  </div>
                  <p className="dc-demo-footnote">
                    Sample values only. Your account shows real completed levels, stars, XP earned and
                    achievement states from backend data.
                  </p>
                </div>
              </Reveal>

              <div className="dc-xp-features">
                {XP_FEATURES.map((feature, index) => {
                  const FeatureIcon = XP_ICONS[feature.icon] || Sparkles;
                  return (
                    <Reveal key={feature.title} delay={index * 0.06}>
                      <article className="dc-xp-feature">
                        <span className="dc-xp-feature-icon"><FeatureIcon size={19} aria-hidden="true" /></span>
                        <div>
                          <h3>{feature.title}</h3>
                          <p>{feature.text}</p>
                        </div>
                      </article>
                    </Reveal>
                  );
                })}

                <Reveal className="dc-xp-rule" delay={0.2}>
                  <ShieldCheck size={19} aria-hidden="true" />
                  <div>
                    <strong>Official progress rules</strong>
                    <p>
                      The backend awards XP and unlocks the next level only when an official submission is
                      accepted. Reading a problem, running sample code as a guest or repeating Run never
                      adds XP. Unauthenticated guests never receive official progress.
                    </p>
                  </div>
                </Reveal>
              </div>
            </div>
          </div>
        </section>

        {/* ---------- ABOUT ---------- */}
        <section id="about" className="dc-section dc-about-section" aria-labelledby="dc-about-title">
          <div className="dc-container">
            <div className="dc-about-grid">
              <Reveal>
                <SectionHeading
                  eyebrow="About DuelCode"
                  title="BUILT FOR REAL PROBLEM-SOLVING GROWTH"
                  text="DuelCode brings programming practice, adaptive learning, gamified progression, competitive problem solving, skill evaluation and performance tracking into one focused platform."
                  align="left"
                  id="dc-about-title"
                />
                <div className="dc-about-copy">
                  <p>
                    Start with a single challenge. Run real code, read honest judge output and improve your
                    solution. Then create an account to save official submissions, unlock the next level and
                    watch your skill profile grow.
                  </p>
                  <p>
                    Every level, recommendation and XP value comes from backend-defined rules, so the
                    progress you see reflects work you actually completed.
                  </p>
                  <div className="dc-about-actions">
                    <Link to="/level-1" className="dc-btn dc-btn--primary">
                      <Play size={16} aria-hidden="true" /> Start Level 1 Free <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                    <button type="button" className="dc-btn dc-btn--secondary" onClick={openRegister}>
                      Create Free Account
                    </button>
                  </div>
                </div>
              </Reveal>

              <div className="dc-about-pillars">
                {ABOUT_PILLARS.map((pillar, index) => {
                  const PillarIcon = pillar.icon || BookOpen;
                  return (
                    <Reveal key={pillar.title} delay={index * 0.05}>
                      <article className="dc-about-pillar">
                        <span><PillarIcon size={19} aria-hidden="true" /></span>
                        <h3>{pillar.title}</h3>
                        <p>{pillar.text}</p>
                      </article>
                    </Reveal>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* ---------- FINAL CTA ---------- */}
        <section className="dc-final-cta">
          <div className="dc-container">
            <Reveal className="dc-final-card">
              <div className="dc-final-glow" aria-hidden="true" />
              <span className="dc-eyebrow"><Sparkles size={14} aria-hidden="true" /> Your first level is open</span>
              <h2>Stop reading about coding. Start solving.</h2>
              <p>Open Level 1, write your first solution and run it on the real DuelCode judge. No account needed to try.</p>
              <div className="dc-final-actions">
                <Link to="/level-1" className="dc-btn dc-btn--primary dc-btn--xl">
                  Start Your First Level <ArrowRight size={19} aria-hidden="true" />
                </Link>
                <Link to="/challenge" className="dc-btn dc-btn--secondary dc-btn--xl">
                  <Swords size={18} aria-hidden="true" /> Explore Challenge Arena
                </Link>
              </div>
            </Reveal>
          </div>
        </section>
      </main>

      <LandingFooter />
    </div>
  );
}

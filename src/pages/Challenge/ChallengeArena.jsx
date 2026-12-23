import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowRight, CheckCircle2, ChevronRight, Clock, Code2, Cpu, Flag, LockKeyhole, Play,
  RefreshCw, Send, ShieldCheck, Sparkles, Swords, Terminal, Timer, Trophy, XCircle, Zap,
} from "lucide-react";
import { LandingNavbar } from "../../components/landing/LandingNavbar";
import { LandingFooter } from "../../components/landing/LandingFooter";
import { CodeEditor } from "../../components/editor/CodeEditor";
import { questionService } from "../../services/questionService";
import { codeService } from "../../services/codeService";
import { unwrap } from "../../services/api";
import { LANGUAGES_PREVIEW } from "../../data/landingPreview";
import { useAuth } from "../../context/AuthContext";
import { useAuthModal } from "../../context/useAuthModal";
import { formatClock } from "../../utils/codeMeta";
import "../../styles/landing.css";

const DEMO_SECONDS = 10 * 60;

const FALLBACK_PROBLEM = {
  id: null,
  title: "Two Sum Indices",
  slug: "two-sum-indices",
  difficulty: "EASY",
  description:
    "Given an array of integers and a target value, find the indices of two numbers that add up to the target. Read the input from standard input and print the two indices.",
  inputFormat: "First line: n. Second line: n integers. Third line: target.",
  outputFormat: "Print the two indices separated by a space.",
  timeLimit: 2,
  memoryLimit: 256,
  starterCode: {},
  supportedLanguages: ["PYTHON", "JAVA", "C", "CPP"],
  exampleList: [{ title: "Example 1", input: "4\n2 7 11 15\n9", output: "0 1" }],
};

const FALLBACK_STARTERS = {
  PYTHON: "# Read input and print your answer\nimport sys\n\ndef main():\n    data = sys.stdin.read().split()\n    # TODO: solve the challenge\n    print(\"\")\n\nif __name__ == \"__main__\":\n    main()\n",
  JAVA: "import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        // TODO: solve the challenge\n    }\n}\n",
  C: "#include <stdio.h>\n\nint main(void) {\n    // TODO: solve the challenge\n    return 0;\n}\n",
  CPP: "#include <iostream>\nusing namespace std;\n\nint main() {\n    // TODO: solve the challenge\n    return 0;\n}\n",
};

const DEMO_PLAYERS = [
  { id: "p1", name: "Demo Coder A", role: "Player 1 · Sample profile", skill: "Intermediate", tone: "indigo" },
  { id: "p2", name: "Demo Coder B", role: "Player 2 · Sample profile", skill: "Advanced", tone: "cyan" },
];

function DemoAvatar({ tone }) {
  return (
    <span className={`dc-arena-avatar dc-arena-avatar--${tone}`} aria-hidden="true">
      <svg viewBox="0 0 64 64" role="presentation">
        <rect x="10" y="12" width="44" height="40" rx="13" fill="currentColor" opacity="0.16" />
        <rect x="17" y="21" width="30" height="15" rx="7.5" fill="currentColor" opacity="0.9" />
        <circle cx="25" cy="28.5" r="3" fill="#060913" />
        <circle cx="39" cy="28.5" r="3" fill="#060913" />
        <path d="M25 43c4.5 3.5 9.5 3.5 14 0" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
      </svg>
    </span>
  );
}

function CompetitorBoard({
  player, board, languages, sampleInput, onLanguageChange, onCodeChange, onRun, onSubmit, onReset, reduce,
}) {
  const busy = board.running;
  const result = board.result;
  const data = result?.data || {};
  const ok = data.success === true;
  const canRun = !busy && !!board.language && !!String(board.code || "").trim();
  const monacoLang = board.language === "CPP" ? "cpp" : String(board.language || "python").toLowerCase();

  return (
    <article className={`dc-board dc-board--${player.tone}`} aria-label={`${player.name} coding board (demo)`}>
      <header className="dc-board-head">
        <div className="dc-competitor">
          <DemoAvatar tone={player.tone} />
          <div className="dc-competitor-meta">
            <div className="dc-competitor-name">
              <h3>{player.name}</h3>
              <span className="dc-demo-mini">DEMO</span>
            </div>
            <p>{player.role} · {player.skill}</p>
          </div>
        </div>
        <div className="dc-board-status">
          <span className={`dc-coding-status${busy ? " is-busy" : ok ? " is-ok" : ""}`}>
            <i aria-hidden="true" /> {board.status}
          </span>
        </div>
      </header>

      <div className="dc-board-progress" aria-label={`${player.name} demo progress`}>
        <div className="dc-board-progress-label">
          <span>Demo progress</span>
          <strong>{board.progress}%</strong>
        </div>
        <div className="dc-progress-track">
          <motion.div
            className={`dc-progress-fill${ok ? " is-ok" : ""}`}
            animate={{ width: `${board.progress}%` }}
            transition={{ duration: reduce ? 0 : 0.5, ease: [0.22, 1, 0.36, 1] }}
          />
        </div>
      </div>

      <div className="dc-board-toolbar">
        <label className="dc-board-lang">
          <span className="sr-only">Language for {player.name}</span>
          <select
            value={board.language}
            onChange={(e) => onLanguageChange(e.target.value)}
            disabled={busy}
            aria-label={`${player.name} language`}
          >
            {languages.map((l) => (
              <option key={l.canonicalKey} value={l.canonicalKey}>{l.name}</option>
            ))}
          </select>
        </label>
        <div className="dc-board-actions">
          <button type="button" className="dc-btn dc-btn--secondary dc-btn--sm" onClick={onRun} disabled={!canRun}>
            <Play size={14} aria-hidden="true" /> {busy ? "Running..." : "Run"}
          </button>
          <button type="button" className="dc-btn dc-btn--primary dc-btn--sm" onClick={onSubmit} disabled={busy}>
            <Send size={14} aria-hidden="true" /> Submit
          </button>
        </div>
      </div>

      <div className="dc-board-editor">
        <CodeEditor
          value={board.code}
          language={monacoLang}
          onChange={onCodeChange}
          height="270px"
          fontSize={12.5}
          ariaLabel={`${player.name} demo code editor`}
        />
      </div>

      <div className="dc-board-run" aria-live="polite">
        <div className="dc-board-run-head">
          <span><Terminal size={13} aria-hidden="true" /> Execution status</span>
          {result?.error ? (
            <span className="dc-run-status is-bad"><XCircle size={13} aria-hidden="true" /> Run failed</span>
          ) : data.status ? (
            <span className={`dc-run-status${ok ? " is-ok" : " is-bad"}`}>
              {ok ? <CheckCircle2 size={13} aria-hidden="true" /> : <XCircle size={13} aria-hidden="true" />} {data.status}
            </span>
          ) : (
            <span className="dc-run-status is-idle">Not run yet</span>
          )}
        </div>
        {result?.error && <pre className="dc-board-error">{result.error}</pre>}
        {!result && <p className="dc-board-empty">Run sample input on the real backend. Results update here. This demo does not save submissions.</p>}
        {result && !result.error && (
          <div className="dc-board-output">
            {data.stdout ? <pre><span>stdout</span>{data.stdout}</pre> : null}
            {data.stderr ? <pre className="is-bad"><span>stderr</span>{data.stderr}</pre> : null}
            {data.compilationOutput ? <pre className="is-bad"><span>compiler</span>{data.compilationOutput}</pre> : null}
            {!data.stdout && !data.stderr && !data.compilationOutput && <p className="dc-board-empty">{data.message || "No output."}</p>}
            <div className="dc-board-metrics">
              {data.executionTime != null && <span><Clock size={12} aria-hidden="true" /> {data.executionTime}s</span>}
              {data.memory != null && <span><Cpu size={12} aria-hidden="true" /> {data.memory} KB</span>}
              {data.exitCode != null && <span>exit {data.exitCode}</span>}
            </div>
          </div>
        )}
        <div className="dc-board-foot">
          <button type="button" className="dc-arena-text-btn" onClick={onReset} disabled={busy}>
            <RefreshCw size={12} aria-hidden="true" /> Reset starter code
          </button>
          <span className="dc-board-sample"><LockKeyhole size={11} aria-hidden="true" /> Hidden tests stay private</span>
        </div>
      </div>
    </article>
  );
}

/**
 * Public Challenge Arena. The backend supports contests and 1v1 invitations
 * but has no real-time multiplayer room; this page is therefore an explicitly
 * labeled interactive demonstration. No live players or fake live results are
 * shown. Run uses the real guest execution backend.
 */
export default function ChallengeArena() {
  const reduce = useReducedMotion();
  const { user } = useAuth();
  const { openLogin, openRegister } = useAuthModal();

  const [problem, setProblem] = useState(FALLBACK_PROBLEM);
  const [problemSource, setProblemSource] = useState("sample");
  const [sampleTestCases, setSampleTestCases] = useState(
    FALLBACK_PROBLEM.exampleList.map((e, i) => ({ id: i, input: e.input, expectedOutput: e.output, isSample: true }))
  );
  const [loadingProblem, setLoadingProblem] = useState(true);
  const [languages, setLanguages] = useState(LANGUAGES_PREVIEW);
  const [timerLeft, setTimerLeft] = useState(DEMO_SECONDS);
  const [notice, setNotice] = useState("");
  const [boards, setBoards] = useState(() => ({
    p1: {
      language: "PYTHON", codes: {}, running: false, result: null,
      status: "Reading problem", progress: 18,
    },
    p2: {
      language: "PYTHON", codes: {}, running: false, result: null,
      status: "Reading problem", progress: 14,
    },
  }));

  const loadPublicData = useCallback(async () => {
    setLoadingProblem(true);
    try {
      const res = await questionService.levelOne();
      const data = unwrap(res) || {};
      const p = data.problem;
      if (p) {
        setProblem(p);
        setProblemSource("backend");
        const samples = Array.isArray(data.sampleTestCases) && data.sampleTestCases.length
          ? data.sampleTestCases.filter((tc) => tc.isSample !== false)
          : [];
        setSampleTestCases(samples);
      }
    } catch {
      setProblem(FALLBACK_PROBLEM);
      setProblemSource("sample");
    } finally {
      setLoadingProblem(false);
    }
    try {
      const langRes = await codeService.executionLanguages();
      const list = unwrap(langRes);
      if (Array.isArray(list) && list.length) {
        setLanguages(list.map((l) => ({
          canonicalKey: String(l.canonicalKey || l.language || "").toUpperCase(),
          name: l.name || l.canonicalKey || l.language,
        })).filter((l) => l.canonicalKey));
      }
    } catch { /* keep preview language list */ }
  }, []);

  useEffect(() => { loadPublicData(); }, [loadPublicData]);

  // Demo challenge timer. It is local to this preview and never counts as a real contest.
  useEffect(() => {
    const id = setInterval(() => setTimerLeft((v) => (v > 0 ? v - 1 : 0)), 1000);
    return () => clearInterval(id);
  }, []);

  const starterFor = useCallback((lang) => {
    const key = String(lang || "").toUpperCase();
    return problem?.starterCode?.[key] || FALLBACK_STARTERS[key] || FALLBACK_STARTERS.PYTHON;
  }, [problem]);

  const sampleInput = useMemo(() => {
    if (sampleTestCases.length > 0) return sampleTestCases[0].input ?? "";
    if (problem?.exampleList?.length) return problem.exampleList[0].input ?? "";
    return "";
  }, [sampleTestCases, problem]);

  // Build the displayed board values from per-language drafts + starter fallback.
  const viewBoards = useMemo(() => {
    const out = {};
    for (const id of ["p1", "p2"]) {
      const base = boards[id];
      const code = base.codes[base.language] !== undefined
        ? base.codes[base.language]
        : starterFor(base.language);
      out[id] = { ...base, code };
    }
    return out;
  }, [boards, starterFor]);

  const updateBoard = (id, updater) => {
    setBoards((prev) => ({ ...prev, [id]: updater(prev[id]) }));
  };

  const handleLanguageChange = (id, language) => {
    setNotice("");
    updateBoard(id, (b) => ({
      ...b,
      language,
      status: b.result ? b.result.data?.success ? "Sample run passed" : "Editing solution" : "Editing solution",
      progress: b.result ? b.progress : 34,
    }));
  };

  const handleCodeChange = (id, value) => {
    updateBoard(id, (b) => ({
      ...b,
      codes: { ...b.codes, [b.language]: value },
      status: b.running ? b.status : (b.result ? "Editing solution" : "Writing solution"),
      progress: b.running ? b.progress : Math.max(b.progress, 42),
    }));
  };

  const handleReset = (id) => {
    updateBoard(id, (b) => {
      const codes = { ...b.codes };
      delete codes[b.language];
      return { ...b, codes, result: null, status: "Reading problem", progress: 20 };
    });
  };

  const handleRun = async (id) => {
    const board = viewBoards[id];
    if (!board || !String(board.code || "").trim() || board.running) return;
    setNotice("");
    updateBoard(id, (b) => ({ ...b, running: true, result: null, status: "Running sample...", progress: Math.max(b.progress, 55) }));
    try {
      const res = await codeService.guestRun({
        sourceCode: board.code,
        language: board.language,
        input: sampleInput,
      });
      const data = unwrap(res) || {};
      updateBoard(id, (b) => ({
        ...b,
        running: false,
        result: { data },
        status: data.success ? "Sample run passed" : (data.status || "Run finished"),
        progress: data.success ? 100 : 62,
      }));
    } catch (err) {
      updateBoard(id, (b) => ({
        ...b,
        running: false,
        result: { error: err.message || "Run failed." },
        status: "Run error",
        progress: 48,
      }));
    }
  };

  const handleSubmit = (id) => {
    const player = DEMO_PLAYERS.find((p) => p.id === id);
    updateBoard(id, (b) => ({ ...b, status: "Demo · not submitted" }));
    setNotice(
      `${player?.name || "This player"} cannot submit in this demonstration. Real submissions happen inside authenticated Level 1 and contest rooms. No live opponent is connected here.`
    );
  };

  const p1 = viewBoards.p1;
  const p2 = viewBoards.p2;
  const p1Data = p1.result?.data;
  const p2Data = p2.result?.data;
  const lastTime = [p1Data?.executionTime, p2Data?.executionTime].filter((v) => v != null);
  const compareCompletion = p1Data?.success && p2Data?.success
    ? "Both sample runs passed"
    : (p1Data || p2Data)
      ? "Sample run finished"
      : "Waiting for sample runs";

  return (
    <div className="dc-site dc-arena-page">
      <LandingNavbar />

      <main>
        <section className="dc-arena-hero" aria-labelledby="dc-arena-title">
          <div className="dc-hero-backdrop" aria-hidden="true">
            <div className="dc-hero-grid-lines" />
            <div className="dc-hero-orb dc-hero-orb--one" />
            <div className="dc-hero-orb dc-hero-orb--two" />
          </div>
          <div className="dc-container">
            <motion.div
              className="dc-demo-banner"
              initial={reduce ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <span className="dc-demo-banner-icon"><ShieldCheck size={16} aria-hidden="true" /></span>
              <div>
                <strong>Interactive demonstration preview — not live multiplayer</strong>
                <p>
                  DuelCode supports real contests and 1v1 invitations in the signed-in Challenges area.
                  This arena page is a demonstration with sample competitors. Both boards run on the real
                  backend sandbox; no live player is connected and nothing here is submitted or scored.
                </p>
              </div>
            </motion.div>

            <motion.div
              className="dc-arena-heading"
              initial={reduce ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            >
              <span className="dc-eyebrow"><Swords size={14} aria-hidden="true" /> Challenge arena · demo</span>
              <h1 id="dc-arena-title">READY TO CHALLENGE ANOTHER CODER?</h1>
              <p>Face another programmer, solve the same problem, and compare your problem-solving approach.</p>
            </motion.div>

            {/* Shared question panel */}
            <motion.section
              className="dc-shared-problem"
              aria-labelledby="dc-shared-title"
              initial={reduce ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="dc-shared-head">
                <div>
                  <div className="dc-shared-kicker">
                    <span><Flag size={13} aria-hidden="true" /> Shared question for both boards</span>
                    {problemSource === "sample" && <span className="dc-sample-badge">SAMPLE PROBLEM</span>}
                    {loadingProblem && <span className="dc-demo-mini">LOADING…</span>}
                  </div>
                  <h2 id="dc-shared-title">{problem.title || "Challenge problem"}</h2>
                  <div className="dc-shared-meta">
                    <span className={`dc-difficulty dc-difficulty--${String(problem.difficulty || "EASY").toLowerCase()}`}>
                      {String(problem.difficulty || "EASY").toUpperCase()}
                    </span>
                    {problem.moduleName && <span className="dc-shared-meta-item">{problem.moduleName}</span>}
                    <span className="dc-shared-meta-item"><Clock size={13} aria-hidden="true" /> Execution limit {problem.timeLimit ?? 2} s</span>
                    <span className="dc-shared-meta-item"><Cpu size={13} aria-hidden="true" /> Memory limit {problem.memoryLimit ?? 256} MB</span>
                  </div>
                </div>
                <div className="dc-shared-timer" aria-label="Demonstration challenge timer">
                  <Timer size={18} aria-hidden="true" />
                  <div>
                    <span>Demo timer</span>
                    <strong data-testid="arena-timer">{formatClock(timerLeft * 1000)}</strong>
                  </div>
                </div>
              </div>

              <div className="dc-shared-body">
                <div className="dc-shared-description">
                  <p>{problem.description || "The shared problem description will appear here."}</p>
                  {problem.inputFormat && <p><strong>Input:</strong> {problem.inputFormat}</p>}
                  {problem.outputFormat && <p><strong>Output:</strong> {problem.outputFormat}</p>}
                </div>
                <div className="dc-shared-samples">
                  {sampleTestCases[0] && (
                    <>
                      <span className="dc-shared-samples-label">Sample input (used by Run)</span>
                      <pre>{sampleTestCases[0].input || "(empty)"}</pre>
                      {sampleTestCases[0].expectedOutput && (
                        <>
                          <span className="dc-shared-samples-label">Expected output</span>
                          <pre>{sampleTestCases[0].expectedOutput}</pre>
                        </>
                      )}
                    </>
                  )}
                  <span className="dc-shared-samples-note"><LockKeyhole size={11} aria-hidden="true" /> Hidden tests are never shown.</span>
                </div>
              </div>

              <div className="dc-shared-progress">
                <div className="dc-shared-progress-label">
                  <span><Sparkles size={14} aria-hidden="true" /> Challenge progress · demo preview</span>
                  <strong>Round 1 of 3 · sample match</strong>
                </div>
                <div className="dc-progress-track">
                  <motion.div
                    className="dc-progress-fill"
                    initial={reduce ? false : { width: 0 }}
                    animate={{ width: "33%" }}
                    transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                  />
                </div>
              </div>
            </motion.section>

            {notice && (
              <div className="dc-arena-notice" role="status">
                <div>
                  <strong><Swords size={15} aria-hidden="true" /> Demonstration only</strong>
                  <p>{notice}</p>
                </div>
                <div className="dc-arena-notice-actions">
                  {user ? (
                    <Link to="/challenges" className="dc-btn dc-btn--primary dc-btn--sm">Open Challenges</Link>
                  ) : (
                    <>
                      <button type="button" className="dc-btn dc-btn--primary dc-btn--sm" onClick={openLogin}>Sign In</button>
                      <button type="button" className="dc-btn dc-btn--secondary dc-btn--sm" onClick={openRegister}>Register</button>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Two coding boards */}
            <div className="dc-boards-grid">
              <CompetitorBoard
                player={DEMO_PLAYERS[0]}
                board={p1}
                languages={languages}
                sampleInput={sampleInput}
                reduce={reduce}
                onLanguageChange={(lang) => handleLanguageChange("p1", lang)}
                onCodeChange={(value) => handleCodeChange("p1", value)}
                onRun={() => handleRun("p1")}
                onSubmit={() => handleSubmit("p1")}
                onReset={() => handleReset("p1")}
              />
              <div className="dc-versus-badge" aria-hidden="true"><span>VS</span></div>
              <CompetitorBoard
                player={DEMO_PLAYERS[1]}
                board={p2}
                languages={languages}
                sampleInput={sampleInput}
                reduce={reduce}
                onLanguageChange={(lang) => handleLanguageChange("p2", lang)}
                onCodeChange={(value) => handleCodeChange("p2", value)}
                onRun={() => handleRun("p2")}
                onSubmit={() => handleSubmit("p2")}
                onReset={() => handleReset("p2")}
              />
            </div>

            {/* Central comparison area */}
            <section className="dc-compare" aria-labelledby="dc-compare-title">
              <div className="dc-compare-head">
                <div>
                  <span className="dc-eyebrow"><Trophy size={14} aria-hidden="true" /> Comparison preview</span>
                  <h2 id="dc-compare-title">Match comparison</h2>
                </div>
                <span className="dc-sample-badge">DEMO DATA ONLY</span>
              </div>
              <div className="dc-compare-grid">
                <div className="dc-compare-card">
                  <span className="dc-compare-label">Completion status</span>
                  <strong>{compareCompletion}</strong>
                  <small>{p1.status} · {p2.status}</small>
                </div>
                <div className="dc-compare-card">
                  <span className="dc-compare-label">Accuracy</span>
                  <strong>Not judged in demo</strong>
                  <small>Official accuracy requires a signed-in submission.</small>
                </div>
                <div className="dc-compare-card">
                  <span className="dc-compare-label">Execution time</span>
                  <strong>{lastTime.length ? `${Math.min(...lastTime)} s fastest sample run` : "—"}</strong>
                  <small>Reported by the real execution backend.</small>
                </div>
                <div className="dc-compare-card">
                  <span className="dc-compare-label">Submission result</span>
                  <strong>Demo · no submission</strong>
                  <small>No XP, ranking or match result is recorded on this page.</small>
                </div>
              </div>
              <div className="dc-compare-foot">
                <p>
                  <ShieldCheck size={14} aria-hidden="true" />
                  Real contests and 1v1 invitations are available in the Challenges area after sign-in.
                  Real-time side-by-side multiplayer is not implemented in the current backend.
                </p>
                <div className="dc-compare-actions">
                  <Link to="/level-1" className="dc-btn dc-btn--secondary dc-btn--sm">
                    Try Level 1 Solo <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                  {user ? (
                    <Link to="/challenges" className="dc-btn dc-btn--primary dc-btn--sm">
                      <Swords size={14} aria-hidden="true" /> Go to Challenges
                    </Link>
                  ) : (
                    <button type="button" className="dc-btn dc-btn--primary dc-btn--sm" onClick={openRegister}>
                      Create Account <ChevronRight size={14} aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            </section>
          </div>
        </section>
      </main>

      <LandingFooter />
    </div>
  );
}

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, Link, useLocation } from "react-router-dom";
import { ArrowRight, CheckCircle2, Loader2, LockKeyhole, LogIn, Sparkles, UserPlus } from "lucide-react";
import * as apiModule from "../../services/api";
import { questionService } from "../../services/questionService";
import { codeService } from "../../services/codeService";
import { moduleService } from "../../services/moduleService";
import { userService } from "../../services/userService";
import * as AuthContextModule from "../../context/AuthContext";
import * as AuthModalModule from "../../context/useAuthModal";
import { clearGuestDraft, readGuestDraft, saveGuestDraft } from "../../services/guestDraft";
import { Loading } from "../../components/common/Spinner";
import { Button } from "../../components/common/Button";
import { EmptyState } from "../../components/common/EmptyState";
import { DEFAULT_STARTER, canonFromPref } from "../../utils/codeMeta";
import { PracticeHeader } from "./components/PracticeHeader";
import { ProblemPanel } from "./components/ProblemPanel";
import { CodeWorkspace } from "./components/CodeWorkspace";
import { ExecutionPanel } from "./components/ExecutionPanel";
import { DebugSuggestionCard } from "./components/DebugSuggestionCard";
import { SequentialAiPanel } from "./components/SequentialAiPanel";
import { useCodingTimer } from "./useCodingTimer";
import "../Levels/Modules.css";

const PREF_KEY = "duelcode_preferred_language";
const SPLIT_KEY = "duelcode_practice_split_pct";
const BOOKMARKS_KEY = "duelcode_bookmarked_problems";
const SESSION_SECONDS_KEY = "duelcode_coding_session_v1_";

function unwrapRes(res) {
  try {
    if (apiModule.unwrap) return apiModule.unwrap(res);
  } catch { /* fall through */ }
  return res && typeof res === "object" && "data" in res ? res.data ?? null : res;
}

function readOptionalAuth() {
  try {
    if (typeof AuthContextModule.useOptionalAuth === "function") return AuthContextModule.useOptionalAuth();
    if (typeof AuthContextModule.useAuth === "function") return AuthContextModule.useAuth();
  } catch { /* page can render outside the provider in unit tests */ }
  return null;
}

function readOptionalAuthModal() {
  try {
    if (typeof AuthModalModule.useOptionalAuthModal === "function") return AuthModalModule.useOptionalAuthModal();
    if (typeof AuthModalModule.useAuthModal === "function") return AuthModalModule.useAuthModal();
  } catch { /* no modal provider in isolated renders */ }
  return null;
}

function safeUser() {
  try {
    return apiModule.getUser ? apiModule.getUser() : null;
  } catch {
    return null;
  }
}

function readBookmarks() {
  try {
    const raw = localStorage.getItem(BOOKMARKS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function readSplit() {
  try {
    const v = Number(localStorage.getItem(SPLIT_KEY));
    return v >= 28 && v <= 62 ? v : 42;
  } catch {
    return 42;
  }
}

/**
 * DuelCode Practice workspace: resizable problem/editor split, Monaco editor,
 * language selector, auto-starting coding timer, Run/Submit, result tabs and
 * per-problem submission history. All execution happens on the backend.
 *
 * With `levelOne`, the same workspace becomes the public Level 1 preview:
 * guests can read the problem and run code with sample input. Submit opens the
 * auth flow, stores the draft in sessionStorage, and restores code/language
 * after login, registration or OTP verification.
 */
export default function PracticePage({ levelOne = false, moduleMode = false }) {
  const { id, moduleId } = useParams();
  const location = useLocation();
  const sequential = moduleMode && !levelOne;
  const fromModule = !levelOne ? (location.state?.fromModule || null) : null;
  const auth = readOptionalAuth();
  const authModal = readOptionalAuthModal();
  const authUser = auth?.user ?? safeUser();
  const authLoading = auth?.loading ?? false;
  const isAuthenticated = auth?.isAuthenticated;
  const openLogin = authModal?.openLogin ?? (() => {});
  const openRegister = authModal?.openRegister ?? (() => {});

  const [loading, setLoading] = useState(true);
  const [problem, setProblem] = useState(null);
  const [error, setError] = useState(null);
  const [languages, setLanguages] = useState([]);
  const [languageKey, setLanguageKey] = useState("");
  const [drafts, setDrafts] = useState({});
  const [customInput, setCustomInput] = useState("");
  const [result, setResult] = useState(null);
  const [runLoading, setRunLoading] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [sampleTestCases, setSampleTestCases] = useState([]);
  const [editorThemePref, setEditorThemePref] = useState(null);
  const [fontSizePref, setFontSizePref] = useState(14);
  const [historyKey, setHistoryKey] = useState(0);
  const [leftPct, setLeftPct] = useState(readSplit);
  const [bookmarked, setBookmarked] = useState(false);
  const [restoredNotice, setRestoredNotice] = useState(false);
  const [showAuthPrompt, setShowAuthPrompt] = useState(false);
  const [debugSuggestion, setDebugSuggestion] = useState(null);
  const [debugLoading, setDebugLoading] = useState(false);
  const [debugError, setDebugError] = useState(null);
  const [lastRunOutput, setLastRunOutput] = useState("");
  const [seqSession, setSeqSession] = useState(null);
  const [seqError, setSeqError] = useState(null);
  const [nextLoading, setNextLoading] = useState(false);
  const nextInFlightRef = useRef(false);
  const [desktop, setDesktop] = useState(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return true;
    return window.matchMedia("(min-width: 1024px)").matches;
  });

  const authed = !!(isAuthenticated ?? authUser);
  const user = authUser || null;
  const guestWorkspace = levelOne && !authLoading && !authed;
  const problemKey = id || (problem?.id != null ? String(problem.id) : "level-1");
  const userId = user?.id ?? user?.email ?? "anon";
  const containerRef = useRef(null);
  const restoredRef = useRef(false);
  const timer = useCodingTimer({ userId, problemId: problemKey, syncEnabled: levelOne ? authed : true });

  const starterFor = useCallback(
    (key) => problem?.starterCode?.[key] ?? DEFAULT_STARTER[key] ?? "",
    [problem]
  );

  const supportedLangs = useMemo(() => {
    const supported = problem?.supportedLanguages?.map((s) => String(s).toUpperCase()) || null;
    const list = supported && supported.length
      ? languages.filter((l) => supported.includes(String(l.canonicalKey || "").toUpperCase()))
      : languages;
    return list.length ? list : languages;
  }, [problem, languages]);

  const langKey = (languageKey || supportedLangs[0]?.canonicalKey || languages[0]?.canonicalKey || "PYTHON").toUpperCase();
  const currentCode = drafts[langKey] !== undefined ? drafts[langKey] : starterFor(langKey);
  const busy = runLoading || submitLoading;
  const seqNextUnlocked = !!(
    sequential && seqSession && !seqSession.moduleCompleted &&
    (seqSession.canAdvance || seqSession.currentAccepted || seqSession.runVerified)
  );

  // ---------- data loading ----------
  const resetWorkspaceForNewQuestion = useCallback(() => {
    restoredRef.current = false;
    setRestoredNotice(false);
    setShowAuthPrompt(false);
    setDebugSuggestion(null);
    setDebugError(null);
    setDebugLoading(false);
    setLastRunOutput("");
    setResult(null);
    setDrafts({});
    setHistoryKey((k) => k + 1);
    // Always start a new problem with an intentional empty custom input.
    // Sample inputs are only loaded when the user explicitly clicks a sample.
    setCustomInput("");
  }, []);

  const loadQuestionForId = useCallback(async (problemId) => {
    setError(null);
    resetWorkspaceForNewQuestion();
    try {
      const pRes = await questionService.get(problemId);
      const data = unwrapRes(pRes);
      setProblem(data);
      try {
        const tcRes = await questionService.sampleTestCases(problemId);
        const list = unwrapRes(tcRes) || [];
        setSampleTestCases(Array.isArray(list) ? list.filter((t) => t.isSample) : []);
      } catch {
        setSampleTestCases([]);
      }
    } catch (e) {
      setProblem(null);
      setError(e?.message || "Could not load this problem.");
    }
  }, [resetWorkspaceForNewQuestion]);

  // Adaptive Skill Learning Integration
  // Starts or resumes the backend-owned sequential session; the backend chooses
  // the current question and returns no question list.
  const loadSequentialSession = useCallback(async () => {
    if (!sequential) return;
    setLoading(true);
    setError(null);
    setSeqError(null);
    resetWorkspaceForNewQuestion();
    try {
      const res = await moduleService.startSession(moduleId);
      const session = unwrapRes(res) || null;
      setSeqSession(session);
      if (session?.currentProblemId) {
        await loadQuestionForId(session.currentProblemId);
      } else {
        setProblem(null);
      }
    } catch (e) {
      setSeqSession(null);
      setProblem(null);
      setError(e?.message || "Could not start this learning session.");
    } finally {
      setLoading(false);
    }
  }, [sequential, moduleId, loadQuestionForId, resetWorkspaceForNewQuestion]);

  const loadProblem = useCallback(async () => {
    if (sequential) return;
    setLoading(true);
    setError(null);
    resetWorkspaceForNewQuestion();
    try {
      if (levelOne) {
        const res = await questionService.levelOne();
        const data = unwrapRes(res) || {};
        const nextProblem = data.problem || null;
        if (!nextProblem) throw new Error("Level 1 problem is not available yet.");
        setProblem(nextProblem);
        const samples = Array.isArray(data.sampleTestCases)
          ? data.sampleTestCases.filter((tc) => tc.isSample !== false)
          : [];
        setSampleTestCases(samples);
        return;
      }
      await loadQuestionForId(id);
    } catch (e) {
      setProblem(null);
      setError(e?.message || "Could not load this problem.");
    } finally {
      setLoading(false);
    }
  }, [id, levelOne, sequential, loadQuestionForId, resetWorkspaceForNewQuestion]);

  useEffect(() => {
    if (!sequential) loadProblem();
  }, [loadProblem, sequential]);

  useEffect(() => {
    if (sequential) loadSequentialSession();
  }, [loadSequentialSession, sequential]);

  useEffect(() => {
    setBookmarked(readBookmarks().map(String).includes(String(problemKey)));
  }, [problemKey]);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return undefined;
    const mq = window.matchMedia("(min-width: 1024px)");
    const onChange = (e) => setDesktop(e.matches);
    if (mq.addEventListener) mq.addEventListener("change", onChange);
    else if (mq.addListener) mq.addListener(onChange);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener("change", onChange);
      else if (mq.removeListener) mq.removeListener(onChange);
    };
  }, []);

  const loadLanguages = useCallback(async () => {
    try {
      const res = typeof codeService.executionLanguages === "function"
        ? await codeService.executionLanguages()
        : await codeService.languages();
      const arr = unwrapRes(res);
      const list = Array.isArray(arr) ? arr : [];
      setLanguages(list);

      let preferred = null;
      try { preferred = canonFromPref(localStorage.getItem(PREF_KEY)); } catch { /* ignore */ }
      if (authed || !levelOne) {
        try {
          const prefs = await userService.preferences();
          if (!preferred) preferred = canonFromPref(prefs?.defaultLanguage);
          if (prefs?.editorTheme) setEditorThemePref(prefs.editorTheme === "system" ? null : prefs.editorTheme);
          if (prefs?.editorFontSize) setFontSizePref(Number(prefs.editorFontSize) || 14);
        } catch { /* optional preferences */ }
      }

      if (list.length > 0) {
        setLanguageKey((prev) => {
          if (prev && list.some((l) => String(l.canonicalKey || "").toUpperCase() === prev)) return prev;
          const match = preferred && list.find((l) => String(l.canonicalKey || "").toUpperCase() === preferred);
          return String((match || list[0]).canonicalKey || "PYTHON").toUpperCase();
        });
      }
    } catch {
      setLanguages([]);
      setError((prev) => prev || "Could not load supported languages.");
    }
  }, [authed, levelOne]);

  useEffect(() => { loadLanguages(); }, [loadLanguages]);

  // Keep the selected language inside the problem's supported list.
  useEffect(() => {
    if (!supportedLangs.length) return;
    const has = supportedLangs.some((l) => String(l.canonicalKey || "").toUpperCase() === langKey);
    if (!has) setLanguageKey(String(supportedLangs[0].canonicalKey || "PYTHON").toUpperCase());
  }, [supportedLangs, langKey]);

  // ---------- drafts ----------
  const draftKey = useCallback(
    (key) => `duelcode_draft_${userId}_${problemKey}_${key}`,
    [userId, problemKey]
  );

  useEffect(() => {
    if (!problem) return;
    setDrafts((d) => {
      if (d[langKey] !== undefined) return d;
      let stored = null;
      try { stored = localStorage.getItem(draftKey(langKey)); } catch { /* ignore */ }
      return { ...d, [langKey]: stored !== null && stored !== undefined ? stored : starterFor(langKey) };
    });
  }, [problem, langKey, draftKey, starterFor]);

  // Save the guest draft automatically while editing or changing language/input.
  // Only problem, code, language, input, route and a timer snapshot are stored.
  useEffect(() => {
    if (!guestWorkspace || !problem) return;
    const code = drafts[langKey];
    if (code === undefined) return;
    saveGuestDraft({
      problemId: problem.id,
      problemSlug: problem.slug || null,
      language: langKey,
      code,
      customInput,
      timer: {
        startedAt: timer.state.startedAt,
        firstEditAt: timer.state.firstEditAt,
        accumulatedMs: Math.max(timer.state.accumulatedMs || 0, timer.elapsedMs || 0),
        runCount: timer.runCount,
        submitCount: timer.submitCount,
        status: timer.status,
      },
    });
    // Timer display ticks are intentionally not a dependency; state changes are.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    guestWorkspace, problem, langKey, drafts, customInput,
    timer.started, timer.running, timer.runCount, timer.submitCount, timer.status,
  ]);

  // After login / registration / OTP: restore the preserved guest draft into
  // the same Level 1 workspace. Official submit is now enabled.
  useEffect(() => {
    if (!levelOne || !authed || authLoading || !problem || restoredRef.current) return;
    const draft = readGuestDraft();
    if (!draft) return;
    if (Number(draft.problemId) !== Number(problem.id)) return;
    restoredRef.current = true;
    const draftLang = String(draft.language || "").toUpperCase();
    const supported = (problem.supportedLanguages || []).map((s) => String(s).toUpperCase());
    const inProblem = !supported.length || supported.includes(draftLang);
    const inList = !languages.length || languages.some((l) => String(l.canonicalKey || "").toUpperCase() === draftLang);
    if (draftLang && inProblem && inList) setLanguageKey(draftLang);
    const targetLang = draftLang || langKey;
    setDrafts((prev) => ({ ...prev, [targetLang]: draft.code ?? "" }));
    if (draft.customInput) setCustomInput(draft.customInput);
    if (draft.timer) timer.restoreSnapshot(draft.timer);
    setRestoredNotice(true);
    setShowAuthPrompt(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [levelOne, authed, authLoading, problem, languages]);

  const onCodeChange = (value) => {
    setDrafts((d) => ({ ...d, [langKey]: value }));
    try { localStorage.setItem(draftKey(langKey), value); } catch { /* ignore */ }
    // Starts the timer on the first real edit only; later edits do not restart it.
    timer.onEdit();
  };

  const handleReset = () => {
    const starter = starterFor(langKey);
    setDrafts((d) => ({ ...d, [langKey]: starter }));
    try { localStorage.removeItem(draftKey(langKey)); } catch { /* ignore */ }
  };

  const handleLanguageChange = (value) => {
    const key = String(value || "").toUpperCase();
    if (!key) return;
    setLanguageKey(key);
    try { localStorage.setItem(PREF_KEY, key); } catch { /* ignore */ }
    if (authed || !levelOne) {
      try { userService.updatePreferences({ defaultLanguage: key })?.catch?.(() => {}); } catch { /* optional */ }
    }
  };

  const handlePrefsChange = (partial) => {
    if (partial.editorFontSize != null) setFontSizePref(partial.editorFontSize);
    if (partial.editorTheme != null) setEditorThemePref(partial.editorTheme === "system" ? null : partial.editorTheme);
    if (authed || !levelOne) {
      try { userService.updatePreferences(partial)?.catch?.(() => {}); } catch { /* optional */ }
    }
  };

  const toggleBookmark = () => {
    const current = readBookmarks().map(String);
    const next = current.includes(String(problemKey))
      ? current.filter((x) => x !== String(problemKey))
      : [...current, String(problemKey)];
    try { localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(next)); } catch { /* ignore */ }
    setBookmarked(next.includes(String(problemKey)));
  };

  // ---------- run / submit ----------
  const persistGuestDraft = () => {
    if (!problem) return null;
    return saveGuestDraft({
      problemId: problem.id,
      problemSlug: problem.slug || null,
      language: langKey,
      code: currentCode,
      customInput,
      timer: {
        startedAt: timer.state.startedAt,
        firstEditAt: timer.state.firstEditAt,
        accumulatedMs: Math.max(timer.state.accumulatedMs || 0, timer.elapsedMs || 0),
        runCount: timer.runCount,
        submitCount: timer.submitCount,
        status: timer.status,
      },
    });
  };

  const runVerdictFor = (data) => {
    const status = String(data?.status || "").toLowerCase();
    if (status.includes("compilation")) return "COMPILATION_ERROR";
    if (status.includes("runtime")) return "RUNTIME_ERROR";
    if (status.includes("time") && status.includes("limit")) return "TIME_LIMIT_EXCEEDED";
    if (status.includes("memory") && status.includes("limit")) return "MEMORY_LIMIT_EXCEEDED";
    return null;
  };

  const requestDebugSuggestion = async ({ verdict, compilationOutput, stderr, customInput: runInput, customOutput, sourceCode, language }) => {
    if (!sourceCode || !String(sourceCode).trim() || !language) return;
    setDebugLoading(true);
    setDebugError(null);
    setDebugSuggestion(null);
    try {
      const payload = {
        sourceCode,
        language,
        ...(problem?.id != null ? { problemId: problem.id } : {}),
        ...(verdict ? { verdict } : {}),
        ...(compilationOutput ? { compilationOutput } : {}),
        ...(stderr ? { stderr } : {}),
        ...(runInput != null ? { customInput: String(runInput) } : {}),
        ...(customOutput != null ? { customOutput: String(customOutput) } : {}),
      };
      const res = guestWorkspace
        ? await codeService.guestDebug(payload)
        : await codeService.debug(payload);
      setDebugSuggestion(unwrapRes(res) || null);
    } catch (err) {
      setDebugError(err.message || "Debugging suggestions are unavailable right now. Use the compiler and error details above.");
    } finally {
      setDebugLoading(false);
    }
  };

  const applyDebugCode = (nextCode) => {
    if (typeof nextCode !== "string") return;
    setDrafts((d) => ({ ...d, [langKey]: nextCode }));
    try { localStorage.setItem(draftKey(langKey), nextCode); } catch { /* ignore */ }
    timer.onEdit();
  };

  const refreshSequentialSession = async (patch) => {
    if (!sequential) return;
    setSeqSession((prev) => (prev ? { ...prev, ...patch } : prev));
    try {
      const latestRes = await moduleService.startSession(moduleId);
      const latest = unwrapRes(latestRes) || null;
      if (latest) setSeqSession(latest);
    } catch {
      // Keep the local unlock visible; the backend still verifies it on Next.
    }
  };

  // Custom Input Execution Workflow
  // Run sends the user's code and custom input to the backend compiler.
  // It is separate from official Submit evaluation (database test cases).
  const handleRun = async () => {
    if (!problem || !langKey || busy || !String(currentCode || "").trim()) return;
    if (guestWorkspace) persistGuestDraft();
    setRunLoading(true);
    setResult(null);
    setDebugSuggestion(null);
    setDebugError(null);
    timer.markRun();
    const submittedInput = customInput ?? "";
    try {
      const payload = {
        sourceCode: currentCode,
        language: langKey,
        input: submittedInput,
        ...(sequential && problem?.id != null ? { problemId: problem.id } : {}),
      };
      const res = guestWorkspace
        ? await codeService.guestRun(payload)
        : await codeService.run(payload);
      const data = unwrapRes(res) || {};
      setResult({ type: "run", data });
      if (data.stdout != null) setLastRunOutput(String(data.stdout));
      if (sequential && data.matchesExpectedOutput === true && seqSession?.currentProblemId === problem.id) {
        await refreshSequentialSession({
          runVerified: true,
          canAdvance: !seqSession.moduleCompleted,
        });
      }
      if (data.success === false) {
        const verdict = runVerdictFor(data);
        if (verdict) {
          requestDebugSuggestion({
            verdict,
            compilationOutput: data.compilationOutput,
            stderr: data.stderr,
            customInput: submittedInput,
            customOutput: data.stdout,
            sourceCode: currentCode,
            language: langKey,
          });
        }
      }
    } catch (err) {
      setResult({ type: "run", error: err.message || "Run failed. Please try again." });
    } finally {
      setRunLoading(false);
    }
  };

  // Official Submission Evaluation Workflow
  // Submit judges against the problem's database test cases and feeds the
  // real verdict to adaptive learning and sequential session state.
  const handleSubmit = async () => {
    if (!problem || !langKey || busy || !String(currentCode || "").trim()) return;
    if (levelOne && !authed) {
      persistGuestDraft();
      setResult(null);
      setShowAuthPrompt(true);
      try { window.scrollTo({ top: 0, behavior: "smooth" }); } catch { /* ignore */ }
      openLogin();
      return;
    }
    setSubmitLoading(true);
    setResult(null);
    setDebugSuggestion(null);
    setDebugError(null);
    try {
      const res = await codeService.submit({
        problemId: problem.id,
        sourceCode: currentCode,
        language: langKey,
      });
      const data = unwrapRes(res) || {};
      const submitAccepted = data.verdict === "ACCEPTED";
      timer.markSubmit(submitAccepted);
      setResult({ type: "submit", data });
      setHistoryKey((k) => k + 1);
      // Sequential module session: an ACCEPTED submission unlocks Next. A failed
      // submission clears a Run-only unlock so Next stays locked until a correct attempt.
      if (sequential && seqSession?.currentProblemId === problem.id) {
        if (submitAccepted) {
          await refreshSequentialSession({
            currentAccepted: true,
            runVerified: false,
            canAdvance: !seqSession.moduleCompleted,
          });
        } else {
          await refreshSequentialSession({
            runVerified: false,
            canAdvance: !!(seqSession.currentAccepted && !seqSession.moduleCompleted),
          });
        }
      }
      if (levelOne && data.verdict === "ACCEPTED") {
        clearGuestDraft();
        setRestoredNotice(false);
      }
      if (data.verdict && data.verdict !== "ACCEPTED") {
        requestDebugSuggestion({
          verdict: data.verdict,
          compilationOutput: data.compilationOutput,
          stderr: data.stderr,
          customInput,
          customOutput: lastRunOutput,
          sourceCode: currentCode,
          language: langKey,
        });
      }
    } catch (err) {
      timer.markSubmit(false);
      setResult({ type: "submit", error: err.message || "Submit failed. Please try again." });
      if (sequential && seqSession?.currentProblemId === problem.id) {
        setSeqSession((prev) => (prev ? {
          ...prev,
          runVerified: false,
          canAdvance: !!(prev.currentAccepted && !prev.moduleCompleted),
        } : prev));
      }
    } finally {
      setSubmitLoading(false);
    }
  };

  // Next Question Recommendation Workflow
  // Asks the backend/Python engine for the next real question after the
  // current question is unlocked by an accepted submission or a correct run.
  const handleNextQuestion = async () => {
    if (!sequential || !seqSession?.currentProblemId || !seqNextUnlocked) return;
    if (nextInFlightRef.current) return;
    nextInFlightRef.current = true;
    setNextLoading(true);
    setSeqError(null);
    try {
      const res = await moduleService.nextQuestion(moduleId, seqSession.currentProblemId);
      const next = unwrapRes(res) || null;
      if (!next) throw new Error("Could not load the next challenge. Please try again.");
      setSeqSession(next);
      if (next.currentProblemId) {
        await loadQuestionForId(next.currentProblemId);
      } else {
        resetWorkspaceForNewQuestion();
        setProblem(null);
      }
      window.scrollTo?.({ top: 0, behavior: "smooth" });
    } catch (e) {
      setSeqError(e?.message || "Could not load the next challenge. Please try again.");
    } finally {
      nextInFlightRef.current = false;
      setNextLoading(false);
    }
  };

  // ---------- resizable split ----------
  const startDrag = (clientX) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const move = (cx) => {
      const pct = Math.max(28, Math.min(62, ((cx - rect.left) / rect.width) * 100));
      setLeftPct(pct);
      try { localStorage.setItem(SPLIT_KEY, String(Math.round(pct))); } catch { /* ignore */ }
    };
    const onMouseMove = (e) => move(e.clientX);
    const onTouchMove = (e) => { if (e.touches?.[0]) move(e.touches[0].clientX); };
    const stop = () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", stop);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", stop);
    };
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", stop);
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchend", stop);
  };

  // ---------- render ----------
  if (loading) {
    return <Loading message={sequential ? "Starting your learning session..." : levelOne ? "Loading Level 1..." : "Loading problem..."} />;
  }
  if (error && !problem) {
    return (
      <div className="space-y-4">
        <Link to={sequential ? "/levels" : levelOne ? "/" : "/questions"} className="text-sm text-sub hover:text-accent">
          ← {sequential ? "Back to modules" : levelOne ? "Back to home" : "Back to problems"}
        </Link>
        <EmptyState
          title={sequential ? "Could not start this learning session" : "Could not load this problem"}
          description={error}
          action={<Button variant="outline" onClick={sequential ? loadSequentialSession : loadProblem}>Retry</Button>}
        />
      </div>
    );
  }
  if (sequential && !problem) {
    const s = seqSession;
    return (
      <div className="dc-modules-page space-y-4">
        <Link to="/levels" className="dc-back-link">← Back to Modules</Link>
        <section className="dc-next-section" role="status">
          <h1 className="dc-modules-title">{s?.moduleDisplayName || s?.moduleName || "Learning Module"}</h1>
          <p className="dc-next-hint">
            {s?.message || s?.reason || "No question is assigned right now. Please try again shortly."}
          </p>
          <Link to="/levels" className="dc-module-btn">Explore Another Module <ArrowRight size={14} aria-hidden="true" /></Link>
        </section>
        {s && <SequentialAiPanel session={s} />}
      </div>
    );
  }
  if (!problem) return <EmptyState title="Problem not found" />;

  const isModified = currentCode !== starterFor(langKey);

  return (
    <div className="space-y-4">
      <PracticeHeader
        problem={problem}
        timer={timer}
        bookmarked={bookmarked}
        onToggleBookmark={toggleBookmark}
        user={user}
        guestMode={guestWorkspace}
        backTo={levelOne ? "/" : sequential ? "/levels" : fromModule ? `/levels/module/${fromModule.id}` : "/questions"}
        backLabel={levelOne ? "Home" : sequential ? "Modules" : fromModule ? (fromModule.name || "Module") : "Problems"}
      />

      {sequential && seqSession && (
        <section className="dc-sequence-bar" aria-label="Current learning session">
          <div className="dc-sequence-bar__main">
            <span className="dc-sequence-eyebrow">
              <Sparkles size={13} aria-hidden="true" /> {seqSession.moduleDisplayName || seqSession.moduleName}
            </span>
            <h2 className="dc-sequence-title">
              Question {seqSession.questionNumber}: {problem.title}
            </h2>
          </div>
          <div className="dc-sequence-bar__meta">
            {problem.difficulty && (
              <span className={`dc-diff-chip ${problem.difficulty === "EASY" ? "dc-diff-chip--easy" : problem.difficulty === "MEDIUM" ? "dc-diff-chip--medium" : "dc-diff-chip--hard"}`}>
                {problem.difficulty}
              </span>
            )}
            {seqSession.currentAccepted ? (
              <span className="dc-sequence-accepted"><CheckCircle2 size={14} aria-hidden="true" /> Accepted — next challenge ready</span>
            ) : seqSession.runVerified ? (
              <span className="dc-sequence-accepted"><CheckCircle2 size={14} aria-hidden="true" /> Correct output — next challenge ready</span>
            ) : (
              <span className="dc-sequence-pending"><LockKeyhole size={13} aria-hidden="true" /> Accepted submission or correct run required</span>
            )}
          </div>
        </section>
      )}

      {fromModule && result?.type === "submit" && !submitLoading && (result.data || result.error) && (
        <div className="dc-practice-module-note" role="status" aria-live="polite">
          <span>
            <strong>{fromModule.name}</strong> progress, accuracy and your next recommendation have been updated.
          </span>
          <Link to={`/levels/module/${fromModule.id}`} className="dc-module-btn dc-module-btn--outline">
            Back to {fromModule.name} <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
      )}

      {levelOne && authed && restoredNotice && (
        <div
          role="status"
          className="rounded-xl border px-4 py-3 text-sm text-success"
          style={{ borderColor: "color-mix(in srgb, var(--success) 32%, transparent)", background: "var(--success-soft)" }}
        >
          Your code, language and timer were restored. You can continue editing or submit your solution now.
        </div>
      )}

      {guestWorkspace && showAuthPrompt && (
        <div
          role="status"
          className="flex flex-col gap-3 rounded-xl border border-indigo-400/35 bg-indigo-500/10 p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-accent-bg text-accent">
              <LockKeyhole size={17} aria-hidden="true" />
            </span>
            <div>
              <strong className="block text-sm font-semibold text-text-h">
                Sign in or create an account to submit your solution
              </strong>
              <p className="mt-1 text-xs leading-relaxed text-sub">
                Your code, selected language and timer are saved for this browser. After sign-in or email
                verification, you return to this same Level 1 problem with everything restored.
              </p>
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <Button variant="primary" onClick={openLogin} type="button">
              <LogIn size={15} /> Sign In to Submit
            </Button>
            <Button variant="outline" onClick={openRegister} type="button">
              <UserPlus size={15} /> Create Account
            </Button>
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-danger/30 bg-danger-soft p-2.5 text-xs text-danger">{error}</div>
      )}

      <div
        ref={containerRef}
        style={desktop
          ? { display: "grid", gridTemplateColumns: `${leftPct}% 8px minmax(0, 1fr)`, alignItems: "start" }
          : { display: "flex", flexDirection: "column", gap: 16 }}
      >
        <div
          className="min-w-0"
          style={desktop ? { maxHeight: "calc(100vh - 140px)", overflowY: "auto" } : undefined}
        >
          <ProblemPanel
            problem={problem}
            testCases={sampleTestCases}
            problemId={problem.id}
            historyKey={historyKey}
            guestMode={guestWorkspace}
          />
        </div>

        {desktop && (
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize problem and editor panels"
            tabIndex={0}
            onMouseDown={(e) => { e.preventDefault(); startDrag(e.clientX); }}
            onTouchStart={(e) => { if (e.touches?.[0]) startDrag(e.touches[0].clientX); }}
            onDoubleClick={() => { setLeftPct(42); try { localStorage.setItem(SPLIT_KEY, "42"); } catch { /* ignore */ } }}
            className="cursor-col-resize self-stretch rounded-full bg-border transition-colors hover:bg-accent"
            title="Drag to resize panels"
            style={{ minHeight: 420 }}
          />
        )}

        <div className="min-w-0 space-y-4">
          <CodeWorkspace
            problem={problem}
            languages={supportedLangs}
            languageKey={langKey}
            onLanguageChange={handleLanguageChange}
            code={currentCode}
            onCodeChange={onCodeChange}
            customInput={customInput}
            onCustomInputChange={setCustomInput}
            runLoading={runLoading}
            submitLoading={submitLoading}
            onRun={handleRun}
            onSubmit={handleSubmit}
            onReset={handleReset}
            sampleTestCases={sampleTestCases}
            editorThemePref={editorThemePref}
            fontSizePref={fontSizePref}
            onPrefsChange={handlePrefsChange}
            isModified={isModified}
            guestMode={guestWorkspace}
          />

          {(busy || result) && (
            <ExecutionPanel
              result={result}
              busy={busy}
              problem={problem}
              loadingLabel={submitLoading ? "Evaluating your solution…" : "Executing code…"}
              onClear={() => {
                setResult(null);
                setDebugSuggestion(null);
                setDebugError(null);
              }}
            />
          )}

          {sequential && seqSession && (
            <section className="dc-next-section" aria-label="Next question">
              {seqSession.moduleCompleted ? (
                <div className="dc-next-complete" role="status">
                  <strong>Module completed</strong>
                  <p>{seqSession.message || seqSession.reason || "You have solved every available question in this module."}</p>
                  <Link to="/levels" className="dc-module-btn">Explore Another Module <ArrowRight size={14} aria-hidden="true" /></Link>
                </div>
              ) : (
                <>
                  <Button
                    variant="primary"
                    type="button"
                    onClick={handleNextQuestion}
                    disabled={!seqNextUnlocked || nextLoading}
                    aria-busy={nextLoading}
                  >
                    {nextLoading ? (
                      <><Loader2 size={16} className="dc-spin" aria-hidden="true" /> Loading next question...</>
                    ) : (
                      <>Next Question <ArrowRight size={16} aria-hidden="true" /></>
                    )}
                  </Button>
                  <p className="dc-next-hint" role="status">
                    {seqNextUnlocked
                      ? "Your next challenge is ready."
                      : "Submit an accepted solution or run your code with the correct output to unlock your next challenge."}
                  </p>
                  {seqError && <div className="dc-ai-error" role="alert">{seqError}</div>}
                </>
              )}
            </section>
          )}

          {sequential && seqSession && (
            <SequentialAiPanel session={seqSession} />
          )}

          {(debugLoading || debugError || debugSuggestion) && (
            <DebugSuggestionCard
              suggestion={debugSuggestion}
              loading={debugLoading}
              error={debugError}
              currentCode={currentCode}
              onApply={applyDebugCode}
            />
          )}
        </div>
      </div>
    </div>
  );
}

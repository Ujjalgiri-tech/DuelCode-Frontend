import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, Link } from "react-router-dom";
import * as apiModule from "../../services/api";
import { questionService } from "../../services/questionService";
import { codeService } from "../../services/codeService";
import { userService } from "../../services/userService";
import { Loading } from "../../components/common/Spinner";
import { Button } from "../../components/common/Button";
import { EmptyState } from "../../components/common/EmptyState";
import { DEFAULT_STARTER, canonFromPref } from "../../utils/codeMeta";
import { PracticeHeader } from "./components/PracticeHeader";
import { ProblemPanel } from "./components/ProblemPanel";
import { CodeWorkspace } from "./components/CodeWorkspace";
import { ExecutionPanel } from "./components/ExecutionPanel";
import { useCodingTimer } from "./useCodingTimer";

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
 */
export default function PracticePage() {
  const { id } = useParams();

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
  const [desktop, setDesktop] = useState(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return true;
    return window.matchMedia("(min-width: 1024px)").matches;
  });

  const user = useMemo(() => safeUser(), []);
  const userId = user?.id ?? user?.email ?? "anon";
  const containerRef = useRef(null);
  const timer = useCodingTimer({ userId, problemId: id });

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

  // ---------- data loading ----------
  const loadProblem = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const pRes = await questionService.get(id);
      const data = unwrapRes(pRes);
      setProblem(data);
      setResult(null);
      setDrafts({});
      setHistoryKey((k) => k + 1);
      try {
        const tcRes = await questionService.sampleTestCases(id);
        const list = unwrapRes(tcRes) || [];
        setSampleTestCases(Array.isArray(list) ? list.filter((t) => t.isSample) : []);
      } catch {
        setSampleTestCases([]);
      }
    } catch (e) {
      setProblem(null);
      setError(e.message || "Could not load this problem.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { loadProblem(); }, [loadProblem]);

  useEffect(() => {
    setBookmarked(readBookmarks().map(String).includes(String(id)));
  }, [id]);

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
      let prefs = null;
      try { prefs = await userService.preferences(); } catch { /* optional */ }
      if (!preferred) preferred = canonFromPref(prefs?.defaultLanguage);
      if (prefs?.editorTheme) setEditorThemePref(prefs.editorTheme === "system" ? null : prefs.editorTheme);
      if (prefs?.editorFontSize) setFontSizePref(Number(prefs.editorFontSize) || 14);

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
  }, []);

  useEffect(() => { loadLanguages(); }, [loadLanguages]);

  // Keep the selected language inside the problem's supported list.
  useEffect(() => {
    if (!supportedLangs.length) return;
    const has = supportedLangs.some((l) => String(l.canonicalKey || "").toUpperCase() === langKey);
    if (!has) setLanguageKey(String(supportedLangs[0].canonicalKey || "PYTHON").toUpperCase());
  }, [supportedLangs, langKey]);

  // ---------- drafts ----------
  const draftKey = useCallback(
    (key) => `duelcode_draft_${userId}_${id}_${key}`,
    [userId, id]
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
    try { userService.updatePreferences({ defaultLanguage: key })?.catch?.(() => {}); } catch { /* optional */ }
  };

  const handlePrefsChange = (partial) => {
    if (partial.editorFontSize != null) setFontSizePref(partial.editorFontSize);
    if (partial.editorTheme != null) setEditorThemePref(partial.editorTheme === "system" ? null : partial.editorTheme);
    try { userService.updatePreferences(partial)?.catch?.(() => {}); } catch { /* optional */ }
  };

  const toggleBookmark = () => {
    const current = readBookmarks().map(String);
    const next = current.includes(String(id))
      ? current.filter((x) => x !== String(id))
      : [...current, String(id)];
    try { localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(next)); } catch { /* ignore */ }
    setBookmarked(next.includes(String(id)));
  };

  // ---------- run / submit ----------
  const handleRun = async () => {
    if (!problem || !langKey || busy || !String(currentCode || "").trim()) return;
    setRunLoading(true);
    setResult(null);
    timer.markRun();
    try {
      const res = await codeService.run({
        sourceCode: currentCode,
        language: langKey,
        input: customInput,
      });
      setResult({ type: "run", data: unwrapRes(res) || {} });
    } catch (err) {
      setResult({ type: "run", error: err.message || "Run failed" });
    } finally {
      setRunLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!problem || !langKey || busy || !String(currentCode || "").trim()) return;
    setSubmitLoading(true);
    setResult(null);
    try {
      const res = await codeService.submit({
        problemId: problem.id,
        sourceCode: currentCode,
        language: langKey,
      });
      const data = unwrapRes(res) || {};
      timer.markSubmit(data.verdict === "ACCEPTED");
      setResult({ type: "submit", data });
      setHistoryKey((k) => k + 1);
    } catch (err) {
      timer.markSubmit(false);
      setResult({ type: "submit", error: err.message || "Submit failed" });
    } finally {
      setSubmitLoading(false);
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
  if (loading) return <Loading message="Loading problem..." />;
  if (error && !problem) {
    return (
      <div className="space-y-4">
        <Link to="/questions" className="text-sm text-sub hover:text-accent">← Back to problems</Link>
        <EmptyState
          title="Could not load this problem"
          description={error}
          action={<Button variant="outline" onClick={loadProblem}>Retry</Button>}
        />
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
      />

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
          />

          {(busy || result) && (
            <ExecutionPanel
              result={result}
              busy={busy}
              problem={problem}
              loadingLabel={submitLoading ? "Judging against test cases…" : "Executing code…"}
            />
          )}
        </div>
      </div>
    </div>
  );
}

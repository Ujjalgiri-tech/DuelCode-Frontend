import { useEffect, useState } from "react";
import { Play, Send, RefreshCw, Maximize2, Minimize2, Minus, Plus, WrapText } from "lucide-react";
import { Button } from "../../../components/common/Button";
import { CodeEditor } from "../../../components/editor/CodeEditor";
import { LANGUAGE_LABEL, LANGUAGE_MAP } from "../../../utils/codeMeta";
import { LanguageSelector } from "./LanguageSelector";

/** Right-hand coding workspace: language selector, editor, toolbar, Run/Submit, custom input. */
export function CodeWorkspace({
  problem,
  languages,
  languageKey,
  onLanguageChange,
  code,
  onCodeChange,
  customInput,
  onCustomInputChange,
  runLoading,
  submitLoading,
  onRun,
  onSubmit,
  onReset,
  sampleTestCases = [],
  editorThemePref,
  fontSizePref = 14,
  onPrefsChange,
  isModified = false,
  guestMode = false,
}) {
  const [fontSize, setFontSize] = useState(Number(fontSizePref) || 14);
  const [theme, setTheme] = useState(editorThemePref || null);
  const [wordWrap, setWordWrap] = useState("on");
  const [fullscreen, setFullscreen] = useState(false);

  useEffect(() => { setFontSize(Number(fontSizePref) || 14); }, [fontSizePref]);
  useEffect(() => { setTheme(editorThemePref || null); }, [editorThemePref]);

  useEffect(() => {
    if (!fullscreen) return undefined;
    const onKey = (e) => { if (e.key === "Escape") setFullscreen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fullscreen]);

  const busy = runLoading || submitLoading;
  const monacoLang = LANGUAGE_MAP[String(languageKey || "").toUpperCase()] || "plaintext";
  const canRun = !busy && !!languageKey && !!String(code || "").trim();

  const changeFont = (delta) => {
    const next = Math.max(11, Math.min(24, fontSize + delta));
    setFontSize(next);
    onPrefsChange?.({ editorFontSize: next });
  };
  const changeTheme = (value) => {
    const next = value || null;
    setTheme(next);
    onPrefsChange?.({ editorTheme: next || "system" });
  };

  const editorCard = (
    <div
      className={`flex flex-col overflow-hidden rounded-xl border border-border bg-surface shadow-sm ${
        fullscreen ? "min-h-0 flex-1" : ""
      }`}
      onKeyDownCapture={(e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && canRun) {
          e.preventDefault();
          onRun?.();
        }
      }}
    >
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border bg-raised px-3 py-2">
        <LanguageSelector languages={languages} value={languageKey} onChange={onLanguageChange} />

        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => changeFont(-1)}
            aria-label="Decrease font size"
            title="Decrease font size"
            className="grid h-7 w-7 place-items-center rounded border border-border text-sub hover:bg-muted hover:text-text"
          >
            <Minus size={13} />
          </button>
          <span className="w-9 text-center font-mono text-[11px] text-sub" aria-label="Font size">{fontSize}px</span>
          <button
            type="button"
            onClick={() => changeFont(1)}
            aria-label="Increase font size"
            title="Increase font size"
            className="grid h-7 w-7 place-items-center rounded border border-border text-sub hover:bg-muted hover:text-text"
          >
            <Plus size={13} />
          </button>

          <button
            type="button"
            onClick={() => setWordWrap((w) => (w === "on" ? "off" : "on"))}
            aria-label="Toggle word wrap"
            aria-pressed={wordWrap === "on"}
            title={`Word wrap: ${wordWrap}`}
            className={`inline-flex h-7 items-center gap-1 rounded border px-2 text-[11px] ${
              wordWrap === "on"
                ? "border-accent/50 bg-indigo-500/10 text-accent"
                : "border-border text-sub hover:bg-muted hover:text-text"
            }`}
          >
            <WrapText size={13} /> Wrap
          </button>

          <label htmlFor="editor-theme" className="sr-only">Editor theme</label>
          <select
            id="editor-theme"
            aria-label="Editor theme"
            value={theme || ""}
            onChange={(e) => changeTheme(e.target.value)}
            className="h-7 rounded border border-border bg-bg px-1.5 text-[11px] text-sub focus:outline-none"
          >
            <option value="">System</option>
            <option value="vs-dark">Dark</option>
            <option value="vs">Light</option>
            <option value="hc-black">High contrast</option>
          </select>

          <button
            type="button"
            onClick={() => setFullscreen((f) => !f)}
            aria-label={fullscreen ? "Exit full screen" : "Full screen editor"}
            title={fullscreen ? "Exit full screen" : "Full screen"}
            className="grid h-7 w-7 place-items-center rounded border border-border text-sub hover:bg-muted hover:text-text"
          >
            {fullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
          </button>
        </div>
      </div>

      <div className={fullscreen ? "min-h-0 flex-1" : ""} style={fullscreen ? undefined : { height: 440 }}>
        <CodeEditor
          value={code}
          language={monacoLang}
          onChange={onCodeChange}
          height="100%"
          fontSize={fontSize}
          wordWrap={wordWrap}
          editorTheme={theme || undefined}
        />
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2 border-t border-border px-3 py-2.5">
        <Button variant="outline" onClick={onReset} disabled={busy} type="button">
          <RefreshCw size={15} /> Reset Code
        </Button>
        <span className="inline-flex items-center gap-1.5 text-[10px] text-quiet" title="Drafts are saved automatically in this browser">
          <span className={`h-1.5 w-1.5 rounded-full ${isModified ? "bg-amber-400" : "bg-emerald-400"}`} />
          {isModified ? "Modified · saved locally" : "Saved locally"}
        </span>
        <span className="hidden text-[10px] text-quiet md:inline">Ctrl/Cmd + Enter = Run</span>
        <div className="ml-auto flex items-center gap-2">
          <Button onClick={onRun} loading={runLoading} disabled={!canRun || runLoading} type="button">
            <Play size={16} /> Run Code
          </Button>
          <Button
            variant="primary"
            onClick={onSubmit}
            loading={submitLoading}
            disabled={!canRun || submitLoading}
            type="button"
            title={guestMode ? "Sign in or create an account to submit" : "Submit solution"}
          >
            <Send size={16} /> Submit Solution
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {fullscreen ? (
        <div className="fixed inset-0 z-[70] flex flex-col gap-3 bg-bg p-4" role="dialog" aria-label="Full screen code editor">
          {editorCard}
        </div>
      ) : (
        <div className="space-y-3">
          {editorCard}

          <div className="rounded-xl border border-border bg-surface p-3 shadow-sm">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-text-h">Custom input</h3>
              {sampleTestCases.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  <span className="text-[10px] uppercase tracking-wider text-quiet">Samples:</span>
                  {sampleTestCases.slice(0, 4).map((tc, i) => (
                    <button
                      key={tc.id ?? i}
                      type="button"
                      onClick={() => onCustomInputChange(tc.input || "")}
                      className="rounded border border-border px-1.5 py-0.5 text-[10px] text-sub hover:border-accent hover:text-accent"
                      title="Load sample input"
                    >
                      Sample {i + 1}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <textarea
              value={customInput}
              onChange={(e) => onCustomInputChange(e.target.value)}
              rows={3}
              className="w-full rounded-md border border-border bg-bg px-3 py-2 font-mono text-sm text-text-h focus:outline-none focus:ring-1 focus:ring-accent"
              placeholder="Enter custom input for Run Code..."
              aria-label="Custom input"
            />
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <p className="text-[10px] text-quiet">
                {guestMode
                  ? "Guest preview: Run executes your code with this input. Sign in or create an account to submit officially."
                  : "Run executes only with this custom input. Submit judges the problem test cases on the server."}
              </p>
              <Button variant="outline" size="sm" onClick={onRun} disabled={!canRun || runLoading} type="button">
                <Play size={14} /> Run with input
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default CodeWorkspace;

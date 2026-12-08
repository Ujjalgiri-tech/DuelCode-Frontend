import { useState, useEffect, useCallback, useMemo } from "react";
import { useParams, Link } from "react-router-dom";
import { questionService } from "../../services/questionService";
import { codeService } from "../../services/codeService";
import { userService } from "../../services/userService";
import { unwrap } from "../../services/api";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "../../components/common/Card";
import { Button } from "../../components/common/Button";
import { Badge } from "../../components/common/Badge";
import { Select } from "../../components/common/Input";
import { CodeEditor } from "../../components/editor/CodeEditor";
import { Spinner } from "../../components/common/Spinner";
import { Loading } from "../../components/common/Spinner";
import { EmptyState } from "../../components/common/EmptyState";
import { difficultyColor } from "../../utils/helpers";
import { LANGUAGE_MAP, LANGUAGE_LABEL, VERDICT_LABEL, VERDICT_TONE, canonFromPref } from "../../utils/codeMeta";
import { Play, Send, RefreshCw, Clock, MemoryStick, CheckCircle2, XCircle, Terminal, ChevronLeft, Copy, Check } from "lucide-react";

const PREF_KEY = "duelcode_preferred_language";

export default function QuestionDetailPage() {
  const { id } = useParams();

  const [loading, setLoading] = useState(true);
  const [problem, setProblem] = useState(null);
  const [languages, setLanguages] = useState([]); // GET /api/languages
  const [languageId, setLanguageId] = useState(null); // Judge0 numeric id
  const [drafts, setDrafts] = useState({}); // canonical key -> code
  const [customInput, setCustomInput] = useState("");
  const [result, setResult] = useState(null); // { type:'run'|'submit', data } | { type:..., error }
  const [runLoading, setRunLoading] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [testCases, setTestCases] = useState([]);
  const [error, setError] = useState(null);
  const [editorThemePref, setEditorThemePref] = useState(null); // backend preference: system|light|dark
  const [fontSizePref, setFontSizePref] = useState(14);

  const selectedLanguage = useMemo(
    () => languages.find((l) => String(l.id) === String(languageId)) || null,
    [languages, languageId]
  );
  const langKey = (selectedLanguage?.canonicalKey || "PYTHON").toUpperCase();
  const monacoLang = LANGUAGE_MAP[langKey] || "plaintext";

  const starterFor = useCallback(
    (key) => (problem?.starterCode && problem.starterCode[key]) || "",
    [problem]
  );

  const supportedLangs = useMemo(() => {
    const supported = problem?.supportedLanguages?.map((s) => String(s).toUpperCase()) || null;
    const list = supported && supported.length
      ? languages.filter((l) => supported.includes(String(l.canonicalKey || "").toUpperCase()))
      : languages;
    return list.length ? list : languages;
  }, [problem, languages]);

  const currentCode = drafts[langKey] ?? starterFor(langKey);

  // ---------- data loading ----------
  const loadProblem = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const pRes = await questionService.get(id);
      const data = unwrap(pRes);
      setProblem(data);
      setResult(null);
      setDrafts({});
      try {
        const tcRes = await questionService.sampleTestCases(id);
        const list = unwrap(tcRes) || [];
        setTestCases(Array.isArray(list) ? list.filter((t) => t.isSample) : []);
      } catch { setTestCases([]); }
    } catch (e) {
      console.error(e);
      setProblem(null);
      setError(e.message || "Could not load this problem.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { loadProblem(); }, [loadProblem]);

  const loadLanguages = useCallback(async () => {
    try {
      const res = await codeService.languages();
      const list = unwrap(res);
      const arr = Array.isArray(list) ? list : [];
      setLanguages(arr);
      // preferred language: backend preferences -> localStorage -> first supported
      let preferred = null;
      try { preferred = canonFromPref(localStorage.getItem(PREF_KEY)); } catch { /* ignore */ }
      let prefs = null;
      try { prefs = await userService.preferences(); } catch { /* preferences optional */ }
      if (!preferred) preferred = canonFromPref(prefs?.defaultLanguage);
      if (prefs?.editorTheme) setEditorThemePref(prefs.editorTheme);
      if (prefs?.editorFontSize) setFontSizePref(Number(prefs.editorFontSize) || 14);
      if (arr.length > 0) {
        setLanguageId((prev) => {
          if (prev != null) return prev;
          const match = preferred && arr.find((l) => String(l.canonicalKey || "").toUpperCase() === preferred);
          return (match || arr[0]).id;
        });
      }
    } catch {
      setLanguages([]);
      setError((prev) => prev || "Could not load languages from the backend.");
    }
  }, []);

  useEffect(() => { loadLanguages(); }, [loadLanguages]);

  // ensure current language is supported for this problem
  useEffect(() => {
    if (!supportedLangs.length) return;
    const has = supportedLangs.some((l) => String(l.id) === String(languageId));
    if (!has) setLanguageId(supportedLangs[0].id);
  }, [supportedLangs, languageId]);

  // ---------- editor ops ----------
  const onCodeChange = (v) => setDrafts((d) => ({ ...d, [langKey]: v }));
  const handleReset = () => setDrafts((d) => ({ ...d, [langKey]: starterFor(langKey) }));

  const handleLanguageChange = (value) => {
    const id = value === "" ? null : Number(value);
    setLanguageId(id);
    const match = languages.find((l) => String(l.id) === String(id));
    const key = (match?.canonicalKey || "").toUpperCase();
    if (key) {
      try { localStorage.setItem(PREF_KEY, key); } catch { /* ignore */ }
      userService.updatePreferences({ defaultLanguage: key }).catch(() => { /* preferences optional */ });
    }
  };

  // ---------- run / submit ----------
  const handleRun = async () => {
    if (!problem || languageId == null || runLoading || submitLoading || !currentCode.trim()) return;
    setRunLoading(true);
    setResult(null);
    setError(null);
    try {
      const res = await codeService.run({ sourceCode: currentCode, languageId, input: customInput });
      const d = unwrap(res) || {};
      setResult({ type: "run", data: d });
    } catch (err) {
      setResult({ type: "run", error: err.message || "Run failed" });
    } finally {
      setRunLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!problem || languageId == null || runLoading || submitLoading || !currentCode.trim()) return;
    setSubmitLoading(true);
    setResult(null);
    setError(null);
    try {
      const res = await codeService.submit({ questionId: problem.id, sourceCode: currentCode, languageId });
      const d = unwrap(res) || {};
      setResult({ type: "submit", data: d });
    } catch (err) {
      setResult({ type: "submit", error: err.message || "Submit failed" });
    } finally {
      setSubmitLoading(false);
    }
  };

  const busy = runLoading || submitLoading;

  // ---------- rendering ----------
  if (loading) return <Loading message="Loading problem..." />;
  if (error && !problem) {
    return (
      <div className="space-y-4">
        <Link to="/questions" className="text-sm text-sub hover:text-accent inline-flex items-center gap-1"><ChevronLeft size={14} /> Back to problems</Link>
        <EmptyState title="Could not load this problem" description={error} action={<Button variant="outline" onClick={loadProblem}>Retry</Button>} />
      </div>
    );
  }
  if (!problem) return <EmptyState title="Problem not found" />;

  const examples = (problem.exampleList && problem.exampleList.length)
    ? problem.exampleList
    : parseLegacyExamples(problem.examples);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <Link to="/questions" className="text-sm text-sub hover:text-accent inline-flex items-center gap-1"><ChevronLeft size={14} /> Back to problems</Link>
        {problem.slug && <span className="text-xs text-quiet">{problem.slug}</span>}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* ---------- Problem statement ---------- */}
        <div className="lg:col-span-5 space-y-4 min-w-0">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2 flex-wrap">
                <CardTitle className="text-lg">{problem.title}</CardTitle>
                <Badge variant={difficultyColor(problem.difficulty)}>{problem.difficulty}</Badge>
                {problem.moduleName && <Badge>{problem.moduleName}</Badge>}
              </div>
              <div className="flex items-center gap-3 text-xs text-sub mt-2 flex-wrap">
                {problem.timeLimit != null && <span className="flex items-center gap-1"><Clock size={12} /> {problem.timeLimit}s</span>}
                {problem.memoryLimit != null && <span className="flex items-center gap-1"><MemoryStick size={12} /> {problem.memoryLimit} MB</span>}
                {problem.tags?.length ? problem.tags.slice(0, 5).map((t) => <Badge key={t}>{t}</Badge>) : null}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <Section title="Problem description" body={problem.description} />
              <Section title="Input format" body={problem.inputFormat} />
              <Section title="Output format" body={problem.outputFormat} />
              <Section title="Constraints" body={problem.constraints} mono />

              {examples.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-xs font-semibold text-text-h uppercase tracking-wider">Examples</h3>
                  {examples.map((ex, i) => (
                    <div key={ex.id ?? i} className="rounded-lg border border-border bg-muted/40 p-3 space-y-2">
                      <div className="text-xs font-semibold text-text-h">{ex.title || `Example ${i + 1}`}</div>
                      <IoBlock label="Input" value={ex.input} />
                      <IoBlock label="Output" value={ex.output} />
                      {ex.explanation && <div className="text-xs text-sub whitespace-pre-wrap"><span className="text-quiet">Explanation: </span>{ex.explanation}</div>}
                    </div>
                  ))}
                </div>
              )}

              {/* Sample test cases (fallback when no structured examples) */}
              {examples.length === 0 && testCases.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold text-text-h uppercase tracking-wider">Sample test cases</h3>
                  {testCases.map((tc, i) => (
                    <div key={tc.id ?? i} className="rounded-lg border border-border p-3 space-y-2">
                      <IoBlock label="Input" value={tc.input} />
                      <IoBlock label="Expected output" value={tc.expectedOutput} />
                    </div>
                  ))}
                </div>
              )}

              {problem.editorial && (
                <details className="rounded-lg border border-border p-3">
                  <summary className="text-xs font-semibold text-text-h cursor-pointer">Editorial</summary>
                  <div className="text-sm text-sub whitespace-pre-wrap mt-2">{problem.editorial}</div>
                </details>
              )}
            </CardContent>
          </Card>
        </div>

        {/* ---------- Editor ---------- */}
        <div className="lg:col-span-7 space-y-4 min-w-0">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div><CardTitle className="text-lg">Code editor</CardTitle><p className="text-xs text-sub">{LANGUAGE_LABEL[langKey] || langKey}</p></div>
                <Select
                  value={languageId == null ? "" : String(languageId)}
                  onChange={(e) => handleLanguageChange(e.target.value)}
                  options={supportedLangs.map((l) => ({ value: String(l.id), label: l.name || l.canonicalKey || String(l.id) }))}
                  className="w-44"
                  aria-label="Programming language"
                />
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="h-[420px] lg:h-[460px]">
                <CodeEditor
                  value={currentCode}
                  language={monacoLang}
                  onChange={onCodeChange}
                  height="100%"
                  fontSize={fontSizePref}
                  editorTheme={editorThemePref === "dark" ? "vs-dark" : editorThemePref === "light" ? "vs" : undefined}
                />
              </div>
            </CardContent>
            <CardFooter className="pt-3 pb-3 px-4 flex flex-wrap gap-2" style={{ borderTop: "1px solid var(--border)" }}>
              <Button variant="outline" onClick={handleReset} disabled={busy}><RefreshCw size={16} /> Reset Code</Button>
              <CopyButton value={currentCode} />
              <Button onClick={handleRun} loading={runLoading} disabled={busy || languageId == null || !currentCode.trim()}><Play size={18} /> Run Code</Button>
              <Button variant="primary" onClick={handleSubmit} loading={submitLoading} disabled={busy || languageId == null || !currentCode.trim()}><Send size={18} /> Submit Solution</Button>
            </CardFooter>
          </Card>

          {/* ---------- Results ---------- */}
          {(busy || result) && (
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2 flex-wrap">
                  {result?.type === "submit" ? <CheckCircle2 size={18} className="text-accent" /> : <Terminal size={18} className="text-sub" />}
                  <CardTitle className="text-base">{result?.type === "submit" ? "Submission result" : "Run result"}</CardTitle>
                  {busy && <Spinner size="sm" />}
                </div>
              </CardHeader>
              <CardContent>
                {busy && !result ? (
                  <div className="flex items-center gap-2 text-sm text-sub"><Spinner size="sm" /> {submitLoading ? "Judging against all test cases…" : "Executing on Judge0…"}</div>
                ) : result?.error ? (
                  <div className="rounded-lg border border-danger/30 bg-danger-soft p-3 text-danger text-sm whitespace-pre-wrap" role="alert">{result.error}</div>
                ) : result?.type === "run" ? (
                  <RunResult data={result.data || {}} />
                ) : result?.type === "submit" ? (
                  <SubmitResult data={result.data || {}} />
                ) : null}
              </CardContent>
            </Card>
          )}

          {/* ---------- Custom input ---------- */}
          <Card>
            <CardHeader><CardTitle className="text-sm">Custom input</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              <textarea
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                rows={3}
                className="w-full rounded-md border border-border bg-bg px-3 py-2 text-sm font-mono text-text-h focus:outline-none"
                placeholder="Enter custom input for Run Code..."
                aria-label="Custom input"
              />
              <Button variant="outline" size="sm" onClick={handleRun} disabled={busy || languageId == null || !currentCode.trim()}><Play size={16} /> Run with input</Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Section({ title, body, mono }) {
  if (!body) return null;
  return (
    <div className="space-y-1">
      <h3 className="text-xs font-semibold text-text-h uppercase tracking-wider">{title}</h3>
      <div className={`text-sm text-text leading-relaxed whitespace-pre-wrap ${mono ? "font-mono text-xs bg-muted rounded p-2" : ""}`}>{body}</div>
    </div>
  );
}

function IoBlock({ label, value }) {
  if (value == null || value === "") return null;
  return (
    <div>
      <span className="text-[10px] uppercase tracking-wider text-quiet block mb-0.5">{label}</span>
      <pre className="rounded-md bg-code-bg border border-border p-2 text-xs overflow-x-auto whitespace-pre-wrap text-text">{value}</pre>
    </div>
  );
}

function ConsoleBlock({ title, body, tone }) {
  if (body == null || body === "") return null;
  const color = tone === "red" ? "var(--danger)" : tone === "amber" ? "var(--warning)" : "var(--text)";
  return (
    <div>
      <span className="text-[10px] uppercase tracking-wider text-quiet block mb-0.5">{title}</span>
      <pre className="rounded-md bg-code-bg border border-border p-2 text-[11px] overflow-x-auto whitespace-pre-wrap" style={{ color }}>{body}</pre>
    </div>
  );
}

function RunResult({ data }) {
  const hasOutput = data.stdout || data.stderr || data.compileOutput;
  return (
    <div className="space-y-3">
      {(data.status || data.statusId != null) && (
        <div className="flex justify-between items-center"><span className="text-xs text-sub">Status</span><span className="text-xs font-medium text-text-h">{data.status || `Status ${data.statusId}`}</span></div>
      )}
      {(data.time != null || data.memory != null) && (
        <div className="flex gap-4 text-xs text-sub">
          {data.time != null && <span className="flex items-center gap-1"><Clock size={12} /> {data.time}s</span>}
          {data.memory != null && <span>{formatKb(data.memory)}</span>}
        </div>
      )}
      <ConsoleBlock title="stdout" body={data.stdout} />
      <ConsoleBlock title="stderr" body={data.stderr} tone="red" />
      <ConsoleBlock title="compile output" body={data.compileOutput} tone="amber" />
      {data.message && !hasOutput && <ConsoleBlock title="message" body={data.message} />}
      {!hasOutput && !data.message && <div className="text-xs text-sub">No output.</div>}
    </div>
  );
}

function SubmitResult({ data }) {
  const verdict = data.verdict || "PENDING";
  const tone = VERDICT_TONE[verdict] || "default";
  return (
    <div className="space-y-3">
      <div className="flex justify-between items-center"><span className="text-xs text-sub">Verdict</span><Badge variant={tone}>{VERDICT_LABEL[verdict] || verdict}</Badge></div>
      {data.executionStatus && <div className="flex justify-between items-center"><span className="text-xs text-sub">Status</span><span className="text-xs text-text-h">{data.executionStatus}</span></div>}
      {data.totalTestCases != null && (
        <div className="flex justify-between"><span className="text-xs text-sub">Tests passed</span><span className="text-xs font-medium text-text-h">{data.passedTestCases ?? 0}/{data.totalTestCases}</span></div>
      )}
      {data.executionTime != null && <div className="flex justify-between items-center gap-1"><span className="text-xs text-sub flex items-center gap-1"><Clock size={12} /> Time</span><span className="text-xs text-text-h">{data.executionTime}s</span></div>}
      {data.memoryUsed != null && <div className="flex justify-between"><span className="text-xs text-sub">Memory</span><span className="text-xs text-text-h">{formatKb(data.memoryUsed)}</span></div>}
      {verdict === "COMPILATION_ERROR" && <p className="text-xs text-sub">Compiler output is recorded server-side; compilation details are not returned by this API.</p>}
      <div className="flex items-center gap-1 text-xs text-quiet"><XCircle size={12} /> Hidden test details are not revealed.</div>
    </div>
  );
}

function CopyButton({ value }) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      variant="outline"
      onClick={async () => { try { await navigator.clipboard.writeText(value); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* ignore */ } }}
      disabled={!value}
    >
      {copied ? <Check size={16} /> : <Copy size={16} />} {copied ? "Copied" : "Copy"}
    </Button>
  );
}

function parseLegacyExamples(raw) {
  if (!raw) return [];
  // legacy raw string; try JSON array, else render single block
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.map((e, i) => ({
        id: i,
        title: e.title || `Example ${i + 1}`,
        input: e.input ?? e.sampleInput ?? e.in ?? "",
        output: e.output ?? e.sampleOutput ?? e.out ?? "",
        explanation: e.explanation ?? e.explanationText ?? "",
      }));
    }
  } catch { /* plain text */ }
  return [{ id: "legacy", title: "Example", input: "", output: "", explanation: String(raw) }];
}

function formatKb(kb) {
  if (kb == null) return "-";
  if (kb >= 1024) return `${(kb / 1024).toFixed(1)} MB`;
  return `${kb} KB`;
}
// end

import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CheckCircle2, Clock, Cpu, Play, RotateCcw, Send, Terminal, XCircle,
} from "lucide-react";
import { CodeEditor } from "../editor/CodeEditor";
import { codeService } from "../../services/codeService";
import { unwrap } from "../../services/api";
import { LANGUAGES_PREVIEW } from "../../data/landingPreview";

const TEMPLATES = {
  PYTHON: {
    file: "main.py",
    code: "nums = [2, 4, 6, 8]\ntotal = sum(nums)\nprint(f\"sum = {total}\")\n",
  },
  JAVA: {
    file: "Main.java",
    code: "public class Main {\n    public static void main(String[] args) {\n        int[] nums = {2, 4, 6, 8};\n        int total = 0;\n        for (int n : nums) total += n;\n        System.out.println(\"sum = \" + total);\n    }\n}\n",
  },
  C: {
    file: "main.c",
    code: "#include <stdio.h>\n\nint main(void) {\n    int nums[] = {2, 4, 6, 8};\n    int total = 0;\n    for (int i = 0; i < 4; i++) total += nums[i];\n    printf(\"sum = %d\\n\", total);\n    return 0;\n}\n",
  },
  CPP: {
    file: "main.cpp",
    code: "#include <iostream>\n#include <vector>\nusing namespace std;\n\nint main() {\n    vector<int> nums = {2, 4, 6, 8};\n    int total = 0;\n    for (int n : nums) total += n;\n    cout << \"sum = \" << total << endl;\n    return 0;\n}\n",
  },
};

/**
 * Interactive code-execution showcase. Uses the shared Monaco CodeEditor and
 * the real backend guest run endpoint (custom input only, no submission/XP).
 * Submit opens the public Level 1 workspace.
 */
export default function CodeShowcase({ languages = LANGUAGES_PREVIEW }) {
  const navigate = useNavigate();
  const options = useMemo(() => {
    const list = Array.isArray(languages) && languages.length ? languages : LANGUAGES_PREVIEW;
    return list.map((l) => ({
      canonicalKey: String(l.canonicalKey || l.language || "").toUpperCase(),
      name: l.name || l.canonicalKey || l.language,
    })).filter((l) => l.canonicalKey);
  }, [languages]);

  const [selected, setSelected] = useState(() => {
    const preferred = options.find((l) => l.canonicalKey === "PYTHON") || options[0];
    return preferred?.canonicalKey || "PYTHON";
  });
  const [codeMap, setCodeMap] = useState(() => {
    const initial = {};
    Object.entries(TEMPLATES).forEach(([key, value]) => { initial[key] = value.code; });
    return initial;
  });
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (options.length && !options.some((l) => l.canonicalKey === selected)) {
      setSelected(options[0].canonicalKey);
    }
  }, [options, selected]);

  const languageKey = String(selected || "PYTHON").toUpperCase();
  const template = TEMPLATES[languageKey] || TEMPLATES.PYTHON;
  const code = codeMap[languageKey] ?? template.code;
  const monacoLang = languageKey === "CPP" ? "cpp" : languageKey.toLowerCase();
  const selectedName = options.find((l) => l.canonicalKey === languageKey)?.name || languageKey;
  const label = options.length ? selectedName : selectedName;
  const runnable = code.trim().length > 0 && !running;

  const handleRun = async () => {
    if (!runnable) return;
    setRunning(true);
    setResult(null);
    try {
      const res = await codeService.guestRun({ sourceCode: code, language: languageKey, input: "" });
      setResult({ data: unwrap(res) || {} });
    } catch (err) {
      setResult({ error: err.message || "Run failed. The code execution service may be unavailable." });
    } finally {
      setRunning(false);
    }
  };

  const data = result?.data || {};
  const ok = data.success === true;

  return (
    <div className="dc-showcase-card">
      <div className="dc-showcase-topbar">
        <div className="dc-showcase-dots" aria-hidden="true"><i /><i /><i /></div>
        <div className="dc-showcase-file"><Terminal size={14} aria-hidden="true" /> {template.file}</div>
        <label className="dc-showcase-lang">
          <span>Language</span>
          <select value={languageKey} onChange={(e) => { setSelected(e.target.value); setResult(null); }} aria-label="Showcase programming language">
            {options.map((l) => (
              <option key={l.canonicalKey} value={l.canonicalKey}>{l.name}</option>
            ))}
            {!options.some((l) => l.canonicalKey === languageKey) && (
              <option value={languageKey}>{languageKey}</option>
            )}
          </select>
        </label>
      </div>

      <div className="dc-showcase-editor">
        <CodeEditor
          value={code}
          language={monacoLang}
          onChange={(value) => setCodeMap((prev) => ({ ...prev, [languageKey]: value }))}
          height="320px"
          fontSize={13}
          ariaLabel="Code execution showcase editor"
        />
      </div>

      <div className="dc-showcase-toolbar">
        <button
          type="button"
          className="dc-btn dc-btn--ghost dc-btn--sm"
          onClick={() => { setCodeMap((prev) => ({ ...prev, [languageKey]: template.code })); setResult(null); }}
          disabled={running}
        >
          <RotateCcw size={14} aria-hidden="true" /> Reset
        </button>
        <span className="dc-showcase-file-note">Editing in {label}</span>
        <div className="dc-showcase-actions">
          <button type="button" className="dc-btn dc-btn--secondary dc-btn--sm" onClick={handleRun} disabled={!runnable}>
            <Play size={14} aria-hidden="true" /> {running ? "Running..." : "Run Code"}
          </button>
          <button type="button" className="dc-btn dc-btn--primary dc-btn--sm" onClick={() => navigate("/level-1")}>
            <Send size={14} aria-hidden="true" /> Submit Solution
          </button>
        </div>
      </div>

      <div className="dc-console" aria-live="polite">
        <div className="dc-console-head">
          <span><Terminal size={14} aria-hidden="true" /> Output</span>
          {data.status && (
            <span className={`dc-console-status${ok ? " is-ok" : " is-bad"}`}>
              {ok ? <CheckCircle2 size={12} aria-hidden="true" /> : <XCircle size={12} aria-hidden="true" />} {data.status}
            </span>
          )}
        </div>

        {!result && !running && (
          <p className="dc-console-placeholder">
            Run your code to see real output from the DuelCode execution backend. This preview uses custom
            input only. Open Level 1 to submit and earn official progress.
          </p>
        )}
        {running && <p className="dc-console-placeholder">Sending code to the sandbox…</p>}
        {result?.error && <pre className="dc-console-error" role="alert">{result.error}</pre>}
        {result && !result.error && (
          <div className="dc-console-body">
            {"stdout" in data && data.stdout ? (
              <div><span className="dc-console-label">stdout</span><pre>{data.stdout}</pre></div>
            ) : null}
            {data.compilationOutput ? (
              <div><span className="dc-console-label dc-console-label--warn">compiler output</span><pre>{data.compilationOutput}</pre></div>
            ) : null}
            {data.stderr ? (
              <div><span className="dc-console-label dc-console-label--bad">stderr</span><pre>{data.stderr}</pre></div>
            ) : null}
            {!data.stdout && !data.stderr && !data.compilationOutput && (
              <p className="dc-console-placeholder">{data.message || "The program produced no output."}</p>
            )}
            <div className="dc-console-metrics">
              {data.executionTime != null && <span><Clock size={13} aria-hidden="true" /> {data.executionTime}s runtime</span>}
              {data.memory != null && <span><Cpu size={13} aria-hidden="true" /> {data.memory} KB memory</span>}
              {data.exitCode != null && <span>Exit code {data.exitCode}</span>}
            </div>
            {data.message && data.stdout && <p className="dc-console-note">{data.message}</p>}
          </div>
        )}
      </div>
    </div>
  );
}

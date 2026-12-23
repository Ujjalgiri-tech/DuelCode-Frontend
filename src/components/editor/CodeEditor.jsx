import { useCallback, useEffect, useRef, useState } from "react";
import MonacoEditor, { loader } from "@monaco-editor/react";
import { useTheme } from "../../context/ThemeContext";
import { Icon } from "../common/Icon";

// Serve Monaco locally (offline-capable); no CDN dependency.
try {
  loader?.config?.({ paths: { vs: "/monaco/vs" } });
} catch {
  /* fall back to default loader */
}

const MONACO_THEME = { light: "vs", dark: "vs-dark" };

const FONT_FAMILY = '"JetBrains Mono", "Cascadia Code", Consolas, "Courier New", monospace';

export function CodeEditor({
  value = "",
  language = "python",
  onChange,
  readOnly = false,
  height = "520px",
  fontSize = 14,
  editorTheme,
  wordWrap = "on",
  ariaLabel = "Code editor",
}) {
  const { theme } = useTheme();
  const editorRef = useRef(null);
  const monacoRef = useRef(null);
  const [copied, setCopied] = useState(false);

  const onMount = useCallback((editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;
    editor.updateOptions({
      fontFamily: FONT_FAMILY,
      fontSize,
      minimap: { enabled: false },
      scrollBeyondLastLine: false,
      smoothScrolling: true,
      renderLineHighlight: "line",
      cursorBlinking: "smooth",
      padding: { top: 12, bottom: 12 },
    });
  }, [fontSize]);

  useEffect(() => {
    editorRef.current?.updateOptions({ fontSize, readOnly, wordWrap });
  }, [fontSize, readOnly, wordWrap]);

  const formatCode = useCallback(() => {
    try {
      editorRef.current?.getAction("editor.action.formatDocument")?.run();
    } catch {
      /* formatter not available for this language */
    }
  }, []);

  const copyCode = useCallback(async () => {
    const text = editorRef.current ? editorRef.current.getValue() : value || "";
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(text);
      else fallbackCopy(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      fallbackCopy(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }
  }, [value]);

  return (
    <div className="flex flex-col h-full border border-border rounded-xl bg-code-bg shadow-sm overflow-hidden">
      <div className="flex items-center justify-between border-b border-border px-3 py-1.5 bg-raised">
        <span className="text-[11px] font-medium text-sub uppercase tracking-wider">{(language || "").toUpperCase()}</span>
        <div className="flex gap-1">
          <button
            type="button"
            onClick={copyCode}
            className="inline-flex items-center gap-1 px-2 py-1.5 text-xs text-sub hover:text-text hover:bg-muted rounded transition-colors"
            title="Copy code"
            aria-label="Copy code"
          >
            {copied ? <Icon name="check" size={14} /> : null} {copied ? "Copied" : "Copy"}
          </button>
          <button
            type="button"
            onClick={formatCode}
            className="inline-flex items-center gap-1 px-2 py-1.5 text-xs text-sub hover:text-text hover:bg-muted rounded transition-colors"
            title="Format code"
            aria-label="Format code"
          >
            Format
          </button>
        </div>
      </div>
      <div className="flex-1 min-h-0">
        <MonacoEditor
          width="100%"
          height={height}
          language={language}
          theme={editorTheme || MONACO_THEME[theme] || "vs-dark"}
          value={value}
          onChange={(v) => onChange?.(v ?? "")}
          onMount={onMount}
          loading={<div className="p-4 text-xs text-sub">Loading editor…</div>}
          options={{
            lineNumbers: "on",
            minimap: { enabled: false },
            fontSize,
            fontFamily: FONT_FAMILY,
            wordWrap,
            wrappingIndent: "indent",
            automaticLayout: true,
            readOnly,
            scrollBeyondLastLine: false,
            tabSize: 4,
            insertSpaces: true,
            autoIndent: "full",
            formatOnPaste: true,
            bracketPairColorization: { enabled: true },
            matchBrackets: "always",
            suggestOnTriggerCharacters: true,
            quickSuggestions: !readOnly,
            folding: true,
            renderWhitespace: "selection",
            smoothScrolling: true,
            cursorBlinking: "smooth",
            padding: { top: 12, bottom: 12 },
            ariaLabel,
          }}
        />
      </div>
    </div>
  );
}

function fallbackCopy(text) {
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    document.body.removeChild(ta);
  } catch {
    /* clipboard unavailable */
  }
}

export default CodeEditor;

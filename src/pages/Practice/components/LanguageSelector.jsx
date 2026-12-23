import { LANGUAGE_ICON, LANGUAGE_LABEL } from "../../../utils/codeMeta";

/** Language dropdown showing name, version and whether execution is configured. */
export function LanguageSelector({ languages, value, onChange }) {
  const list = Array.isArray(languages) ? languages : [];
  const selected = list.find((l) => String(l.canonicalKey || "").toUpperCase() === String(value || "").toUpperCase());

  const optionLabel = (l) => {
    const base = l.name || LANGUAGE_LABEL[l.canonicalKey] || l.canonicalKey || "Language";
    if (l.version && !String(base).includes(String(l.version))) return `${base} (${l.version})`;
    return base;
  };

  return (
    <div className="flex min-w-0 items-center gap-2">
      <span
        className="grid h-8 w-9 shrink-0 place-items-center rounded-md border border-border bg-muted font-mono text-[10px] font-bold text-accent"
        aria-hidden="true"
      >
        {LANGUAGE_ICON[String(value || "").toUpperCase()] || "{}"}
      </span>
      <div className="min-w-0">
        <label htmlFor="practice-language" className="sr-only">
          Programming language
        </label>
        <select
          id="practice-language"
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
          aria-label="Programming language"
          className="h-8 max-w-[210px] rounded-md border border-border bg-bg px-2 text-xs font-medium text-text-h focus:outline-none focus:ring-1 focus:ring-accent"
        >
          {list.map((l) => {
            const key = String(l.canonicalKey || "").toUpperCase();
            return (
              <option key={key || l.id} value={key}>
                {optionLabel(l)}
              </option>
            );
          })}
        </select>
        {selected && (
          <p className="mt-0.5 text-[10px] text-quiet">
            {selected.compiler ? selected.compiler : "Compiler not configured"}
            {selected.available === false ? " · unavailable" : selected.available ? " · ready" : ""}
          </p>
        )}
      </div>
    </div>
  );
}

export default LanguageSelector;

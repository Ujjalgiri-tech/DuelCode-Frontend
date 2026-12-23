import { Clock, Pause, Play, RotateCcw } from "lucide-react";
import { formatClock } from "../../../utils/codeMeta";

/** Compact coding-session timer with start / pause / resume / reset controls. */
export function CodingTimer({ timer }) {
  const { elapsedMs, started, running, paused, status } = timer;
  const statusLabel = !started
    ? "Not started"
    : status === "COMPLETED"
      ? "Completed"
      : running
        ? "Running"
        : paused
          ? "Paused"
          : "Active";

  const onReset = () => {
    if (typeof window !== "undefined" && window.confirm("Reset the coding timer for this problem?")) {
      timer.reset();
    }
  };

  return (
    <div
      className="flex items-center gap-1.5 rounded-lg border border-border bg-muted/60 px-2 py-1.5"
      aria-label="Coding timer"
    >
      <Clock size={14} className={running ? "text-cyan" : "text-sub"} />
      <span
        className="font-mono text-sm font-semibold tabular-nums text-text-h"
        aria-live="off"
        data-testid="coding-timer"
      >
        {formatClock(elapsedMs)}
      </span>
      <span className="hidden sm:inline text-[10px] uppercase tracking-wider text-quiet">{statusLabel}</span>

      {!started && (
        <button
          type="button"
          onClick={timer.start}
          aria-label="Start timer"
          title="Start timer"
          className="ml-1 inline-flex h-6 items-center gap-1 rounded border border-border px-1.5 text-[11px] text-sub hover:text-text hover:bg-surface"
        >
          <Play size={11} /> Start
        </button>
      )}
      {running && (
        <button
          type="button"
          onClick={timer.pause}
          aria-label="Pause timer"
          title="Pause timer"
          className="ml-1 inline-flex h-6 items-center gap-1 rounded border border-border px-1.5 text-[11px] text-sub hover:text-text hover:bg-surface"
        >
          <Pause size={11} /> Pause
        </button>
      )}
      {started && !running && status !== "COMPLETED" && (
        <button
          type="button"
          onClick={timer.resume}
          aria-label="Resume timer"
          title="Resume timer"
          className="ml-1 inline-flex h-6 items-center gap-1 rounded border border-border px-1.5 text-[11px] text-sub hover:text-text hover:bg-surface"
        >
          <Play size={11} /> Resume
        </button>
      )}
      <button
        type="button"
        onClick={onReset}
        disabled={!started}
        aria-label="Reset timer"
        title="Reset timer"
        className="inline-flex h-6 items-center gap-1 rounded border border-border px-1.5 text-[11px] text-sub hover:text-danger hover:bg-surface disabled:opacity-40"
      >
        <RotateCcw size={11} /> Reset
      </button>
    </div>
  );
}

export default CodingTimer;

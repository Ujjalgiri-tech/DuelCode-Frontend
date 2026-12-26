import { Link } from "react-router-dom";
import { Bookmark, BookmarkCheck, ChevronLeft } from "lucide-react";
import { Code2 } from "lucide-react";
import { Badge } from "../../../components/common/Badge";
import { difficultyColor } from "../../../utils/helpers";
import { CodingTimer } from "./CodingTimer";

/** Workspace top bar: back link, problem identity, bookmark, timer, account. */
export function PracticeHeader({ problem, timer, bookmarked, onToggleBookmark, user, guestMode = false, backTo = "/questions", backLabel = "Problems" }) {
  const displayName = user?.fullName || user?.username || "Account";
  const initials = (displayName || "?").split(" ").map((p) => p[0]).join("").toUpperCase().slice(0, 2);

  return (
    <div
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3 shadow-sm"
      style={{ borderColor: "var(--border)" }}
    >
      <div className="flex min-w-0 items-center gap-3">
        <Link
          to={backTo}
          className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-xs text-sub hover:bg-muted hover:text-text"
          aria-label={backTo === "/" ? "Back to home" : backLabel && backLabel !== "Problems" ? `Back to ${backLabel}` : "Back to problems"}
        >
          <ChevronLeft size={15} /> {backLabel}
        </Link>
        {guestMode && (
          <span className="hidden sm:inline-flex items-center gap-1.5 rounded-md border border-accent-border bg-accent-bg px-2 py-1 text-[11px] font-semibold text-accent">
            Level 1 · Guest preview
          </span>
        )}
        <span className="hidden md:inline-flex items-center gap-1.5 rounded-md bg-indigo-500/10 px-2 py-1 text-[11px] font-semibold text-accent">
          <Code2 size={13} /> DuelCode
        </span>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            {problem?.id != null && <span className="font-mono text-xs text-quiet">#{problem.id}</span>}
            <h1 className="truncate text-sm font-semibold text-text-h sm:text-base" title={problem?.title}>
              {problem?.title || "Problem"}
            </h1>
            {problem?.difficulty && (
              <Badge variant={difficultyColor(problem.difficulty)}>{problem.difficulty}</Badge>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onToggleBookmark}
          className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs transition-colors ${
            bookmarked
              ? "border-amber-400/40 bg-amber-400/10 text-[color:var(--warning)]"
              : "border-border text-sub hover:bg-muted hover:text-text"
          }`}
          aria-label={bookmarked ? "Remove bookmark" : "Bookmark problem"}
          aria-pressed={bookmarked}
          title={bookmarked ? "Bookmarked" : "Bookmark"}
        >
          {bookmarked ? <BookmarkCheck size={14} /> : <Bookmark size={14} />}
          <span className="hidden sm:inline">{bookmarked ? "Saved" : "Save"}</span>
        </button>

        <CodingTimer timer={timer} />

        {user && (
          <Link
            to="/profile"
            className="inline-flex items-center gap-2 rounded-lg border border-border px-2 py-1.5 text-xs text-sub hover:bg-muted hover:text-text"
            title="Account"
          >
            <span className="grid h-6 w-6 place-items-center rounded-full bg-indigo-500 text-[10px] font-bold text-white">
              {initials}
            </span>
            <span className="hidden max-w-[110px] truncate lg:inline">{displayName}</span>
          </Link>
        )}
      </div>
    </div>
  );
}

export default PracticeHeader;

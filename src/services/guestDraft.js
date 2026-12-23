/**
 * Guest Level 1 draft storage.
 *
 * Stores only the problem identity, code, selected language, custom input,
 * return route and a small timer snapshot in sessionStorage. It never stores
 * passwords, tokens or auth data. Drafts expire after 60 minutes.
 */
export const GUEST_DRAFT_KEY = "duelcode_guest_level1_draft_v1";
export const GUEST_LEVEL1_ROUTE = "/level-1";
export const GUEST_DRAFT_TTL_MS = 60 * 60 * 1000;
const DRAFT_VERSION = 1;

function safeSession() {
  try {
    if (typeof window === "undefined" || !window.sessionStorage) return null;
    return window.sessionStorage;
  } catch {
    return null;
  }
}

export function isSafeReturnRoute(route) {
  return typeof route === "string"
    && route.startsWith("/")
    && !route.startsWith("//")
    && !route.includes("\\")
    && !/\s/.test(route);
}

function sanitizeTimer(timer) {
  if (!timer || typeof timer !== "object") return null;
  const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
  return {
    startedAt: timer.startedAt ? num(timer.startedAt) : null,
    firstEditAt: timer.firstEditAt ? num(timer.firstEditAt) : null,
    accumulatedMs: Math.max(0, num(timer.accumulatedMs)),
    runCount: Math.max(0, Math.floor(num(timer.runCount))),
    submitCount: Math.max(0, Math.floor(num(timer.submitCount))),
    status: timer.status === "COMPLETED" ? "COMPLETED" : "PAUSED",
  };
}

/** Read a valid, unexpired guest draft. Expired or corrupt drafts are removed. */
export function readGuestDraft() {
  const storage = safeSession();
  if (!storage) return null;
  try {
    const raw = storage.getItem(GUEST_DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const now = Date.now();
    if (!parsed || parsed.version !== DRAFT_VERSION) {
      storage.removeItem(GUEST_DRAFT_KEY);
      return null;
    }
    if (!parsed.expiresAt || Number(parsed.expiresAt) <= now) {
      storage.removeItem(GUEST_DRAFT_KEY);
      return null;
    }
    if (parsed.problemId == null || parsed.returnTo !== GUEST_LEVEL1_ROUTE) {
      storage.removeItem(GUEST_DRAFT_KEY);
      return null;
    }
    return {
      version: DRAFT_VERSION,
      problemId: parsed.problemId,
      problemSlug: typeof parsed.problemSlug === "string" ? parsed.problemSlug : null,
      language: typeof parsed.language === "string" ? parsed.language : "",
      code: typeof parsed.code === "string" ? parsed.code : "",
      customInput: typeof parsed.customInput === "string" ? parsed.customInput : "",
      returnTo: GUEST_LEVEL1_ROUTE,
      timer: sanitizeTimer(parsed.timer),
      savedAt: Number(parsed.savedAt) || now,
      expiresAt: Number(parsed.expiresAt),
    };
  } catch {
    try { storage.removeItem(GUEST_DRAFT_KEY); } catch { /* ignore */ }
    return null;
  }
}

/**
 * Save or update the guest draft. Only whitelisted draft fields are stored.
 * Returns the saved draft, or null when there is no problem id yet.
 */
export function saveGuestDraft(patch = {}) {
  const storage = safeSession();
  if (!storage) return null;
  const prev = readGuestDraft() || {};
  const problemId = patch.problemId ?? prev.problemId;
  if (problemId == null) return null;
  const now = Date.now();
  const next = {
    version: DRAFT_VERSION,
    problemId,
    problemSlug: patch.problemSlug ?? prev.problemSlug ?? null,
    language: String(patch.language ?? prev.language ?? "").toUpperCase(),
    code: typeof (patch.code ?? prev.code) === "string" ? (patch.code ?? prev.code) : "",
    customInput: typeof (patch.customInput ?? prev.customInput) === "string"
      ? (patch.customInput ?? prev.customInput) : "",
    returnTo: GUEST_LEVEL1_ROUTE,
    timer: patch.timer !== undefined ? sanitizeTimer(patch.timer) : (prev.timer || null),
    savedAt: now,
    expiresAt: now + GUEST_DRAFT_TTL_MS,
  };
  try {
    storage.setItem(GUEST_DRAFT_KEY, JSON.stringify(next));
    return next;
  } catch {
    return null;
  }
}

export function clearGuestDraft() {
  const storage = safeSession();
  if (!storage) return;
  try { storage.removeItem(GUEST_DRAFT_KEY); } catch { /* ignore */ }
}

/** Safe post-auth destination: the preserved Level 1 route when a draft exists. */
export function getGuestReturnRoute() {
  const draft = readGuestDraft();
  if (!draft) return null;
  return isSafeReturnRoute(draft.returnTo) ? draft.returnTo : null;
}

export default {
  GUEST_DRAFT_KEY,
  GUEST_LEVEL1_ROUTE,
  GUEST_DRAFT_TTL_MS,
  readGuestDraft,
  saveGuestDraft,
  clearGuestDraft,
  getGuestReturnRoute,
};

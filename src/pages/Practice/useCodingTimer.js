import { useCallback, useEffect, useRef, useState } from "react";
import { codeService } from "../../services/codeService";

/**
 * Accurate auto-starting coding timer with local persistence and backend sync.
 *
 * - Starts only when the user first edits code (onEdit).
 * - Elapsed time = accumulatedMs + (now - lastResumedAt while running).
 * - Pauses / page hide / unmount never count closed or paused time.
 * - Persists per user+problem in localStorage and syncs to
 *   POST /api/code/sessions/sync (best-effort; failures never break coding).
 */

const EMPTY = {
  startedAt: null,
  firstEditAt: null,
  accumulatedMs: 0,
  running: false,
  paused: false,
  lastResumedAt: null,
  lastActivityAt: null,
  pausedAt: null,
  pauseSeconds: 0,
  runCount: 0,
  submitCount: 0,
  status: "NOT_STARTED",
};

const storageKeyFor = (userId, problemId) =>
  `duelcode_coding_session_v1_${userId || "anon"}_${problemId || "none"}`;

function readLocal(key) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return { ...EMPTY };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return { ...EMPTY };
    // A reload must not count closed time: restore in a paused state.
    return {
      ...EMPTY,
      ...parsed,
      running: false,
      lastResumedAt: null,
      accumulatedMs: Number(parsed.accumulatedMs) || 0,
    };
  } catch {
    return { ...EMPTY };
  }
}

function toLocalIso(ms) {
  if (!ms) return null;
  try {
    return new Date(ms).toISOString().slice(0, 19);
  } catch {
    return null;
  }
}

function elapsedOf(state, now) {
  const base = Number(state.accumulatedMs) || 0;
  if (state.running && state.lastResumedAt) {
    return base + Math.max(0, now - state.lastResumedAt);
  }
  return base;
}

function unwrapLoose(res) {
  if (res && typeof res === "object" && "data" in res) return res.data;
  return res;
}

export function useCodingTimer({ userId, problemId, syncEnabled = true }) {
  const storageKey = storageKeyFor(userId, problemId);
  const [state, setState] = useState(() => readLocal(storageKey));
  const [nowTick, setNowTick] = useState(() => Date.now());
  const stateRef = useRef(state);
  stateRef.current = state;
  const storageKeyRef = useRef(storageKey);
  storageKeyRef.current = storageKey;

  const pushSync = useCallback((next, now) => {
    if (!syncEnabled) return;
    if (typeof codeService.syncSession !== "function") return;
    if (!problemId) return;
    const activeSeconds = Math.floor(elapsedOf(next, now) / 1000);
    const payload = {
      problemId: Number(problemId),
      startedAt: toLocalIso(next.startedAt),
      firstEditAt: toLocalIso(next.firstEditAt),
      lastActivityAt: toLocalIso(next.lastActivityAt || now),
      activeSeconds,
      pauseSeconds: next.pauseSeconds || 0,
      paused: !!next.paused,
      status: next.status || "ACTIVE",
      runCount: next.runCount || 0,
      submitCount: next.submitCount || 0,
    };
    try {
      const p = codeService.syncSession(payload);
      if (p && typeof p.catch === "function") p.catch(() => {});
    } catch {
      /* sync is best-effort */
    }
  }, [problemId, syncEnabled]);

  const apply = useCallback((updater, sync = false) => {
    const now = Date.now();
    const prev = stateRef.current;
    const next = updater(prev, now);
    stateRef.current = next;
    try {
      localStorage.setItem(storageKeyRef.current, JSON.stringify(next));
    } catch {
      /* storage unavailable */
    }
    setState(next);
    setNowTick(now);
    if (sync) pushSync(next, now);
  }, [pushSync]);

  // Reload local state when the problem/user changes.
  useEffect(() => {
    const local = readLocal(storageKey);
    stateRef.current = local;
    setState(local);
    setNowTick(Date.now());
  }, [storageKey]);

  // Recover from the backend when there is no local session (e.g. another device).
  useEffect(() => {
    if (!syncEnabled) return undefined;
    if (!problemId || typeof codeService.getSession !== "function") return undefined;
    let cancelled = false;
    const local = readLocal(storageKey);
    if (local.startedAt) return undefined;
    try {
      const request = codeService.getSession(problemId);
      if (!request || typeof request.then !== "function") return undefined;
      request
        .then((res) => {
          const s = unwrapLoose(res);
          if (cancelled || !s || stateRef.current.startedAt) return;
          const seconds = Number(s.activeSeconds) || 0;
          if (seconds <= 0 && !s.startedAt) return;
          const recovered = {
            ...EMPTY,
            startedAt: s.startedAt ? new Date(s.startedAt).getTime() : null,
            firstEditAt: s.firstEditAt ? new Date(s.firstEditAt).getTime() : null,
            accumulatedMs: seconds * 1000,
            running: false,
            paused: true,
            status: "PAUSED",
            runCount: Number(s.runCount) || 0,
            submitCount: Number(s.submitCount) || 0,
            pauseSeconds: Number(s.pauseSeconds) || 0,
            lastActivityAt: s.lastActivityAt ? new Date(s.lastActivityAt).getTime() : null,
          };
          stateRef.current = recovered;
          setState(recovered);
          try { localStorage.setItem(storageKey, JSON.stringify(recovered)); } catch { /* ignore */ }
        })
        .catch(() => {});
    } catch {
      /* ignore */
    }
    return () => { cancelled = true; };
  }, [problemId, storageKey, syncEnabled]);

  // Display tick only while running (does not cause extra work when idle).
  useEffect(() => {
    if (!state.running) return undefined;
    const id = setInterval(() => setNowTick(Date.now()), 500);
    return () => clearInterval(id);
  }, [state.running]);

  // Periodic backend sync while running.
  useEffect(() => {
    if (!state.running) return undefined;
    const id = setInterval(() => {
      pushSync(stateRef.current, Date.now());
    }, 30000);
    return () => clearInterval(id);
  }, [state.running, pushSync]);

  // Freeze on tab hide / page unload / unmount so closed time is never counted.
  const freeze = useCallback((persistToState) => {
    const prev = stateRef.current;
    if (!prev.running) return;
    const now = Date.now();
    const next = {
      ...prev,
      accumulatedMs: elapsedOf(prev, now),
      running: false,
      paused: true,
      lastResumedAt: null,
      pausedAt: now,
      lastActivityAt: now,
      status: "PAUSED",
    };
    stateRef.current = next;
    try { localStorage.setItem(storageKeyRef.current, JSON.stringify(next)); } catch { /* ignore */ }
    if (persistToState) setState(next);
    pushSync(next, now);
  }, [pushSync]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "hidden") freeze(true);
    };
    const onUnload = () => freeze(false);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("beforeunload", onUnload);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("beforeunload", onUnload);
      freeze(false);
    };
  }, [freeze]);

  // ---- actions ----

  const start = useCallback(() => {
    apply((prev, now) => {
      if (prev.startedAt) {
        if (prev.running) return prev;
        return {
          ...prev,
          running: true,
          paused: false,
          lastResumedAt: now,
          pausedAt: null,
          lastActivityAt: now,
          status: "ACTIVE",
        };
      }
      return {
        ...EMPTY,
        startedAt: now,
        firstEditAt: now,
        lastResumedAt: now,
        lastActivityAt: now,
        running: true,
        paused: false,
        status: "ACTIVE",
      };
    }, true);
  }, [apply]);

  /** Called on real user code edits: starts the timer on the first edit only. */
  const onEdit = useCallback(() => {
    apply((prev, now) => {
      if (!prev.startedAt) {
        return {
          ...EMPTY,
          startedAt: now,
          firstEditAt: now,
          lastResumedAt: now,
          lastActivityAt: now,
          running: true,
          paused: false,
          status: "ACTIVE",
        };
      }
      return { ...prev, lastActivityAt: now };
    }, false);
  }, [apply]);

  const pause = useCallback(() => {
    apply((prev, now) => {
      if (!prev.running) return prev;
      return {
        ...prev,
        accumulatedMs: elapsedOf(prev, now),
        running: false,
        paused: true,
        lastResumedAt: null,
        pausedAt: now,
        lastActivityAt: now,
        status: "PAUSED",
      };
    }, true);
  }, [apply]);

  const resume = useCallback(() => {
    apply((prev, now) => {
      if (!prev.startedAt || prev.running) return prev;
      const pauseDelta = prev.pausedAt ? Math.max(0, now - prev.pausedAt) : 0;
      return {
        ...prev,
        running: true,
        paused: false,
        lastResumedAt: now,
        pausedAt: null,
        pauseSeconds: (prev.pauseSeconds || 0) + Math.floor(pauseDelta / 1000),
        lastActivityAt: now,
        status: "ACTIVE",
      };
    }, true);
  }, [apply]);

  const reset = useCallback(() => {
    const fresh = { ...EMPTY };
    stateRef.current = fresh;
    try { localStorage.removeItem(storageKeyRef.current); } catch { /* ignore */ }
    setState(fresh);
    setNowTick(Date.now());
  }, []);

  /** Restore a guest timer snapshot after authentication (does not sync). */
  const restoreSnapshot = useCallback((snapshot) => {
    if (!snapshot || typeof snapshot !== "object") return;
    const now = Date.now();
    const startedAt = Number(snapshot.startedAt) || null;
    const restored = {
      ...EMPTY,
      startedAt,
      firstEditAt: Number(snapshot.firstEditAt) || startedAt,
      accumulatedMs: Math.max(0, Number(snapshot.accumulatedMs) || 0),
      running: false,
      paused: !!startedAt,
      lastResumedAt: null,
      pausedAt: startedAt ? now : null,
      lastActivityAt: now,
      runCount: Math.max(0, Number(snapshot.runCount) || 0),
      submitCount: Math.max(0, Number(snapshot.submitCount) || 0),
      status: snapshot.status === "COMPLETED" ? "COMPLETED" : (startedAt ? "PAUSED" : "NOT_STARTED"),
    };
    stateRef.current = restored;
    try { localStorage.setItem(storageKeyRef.current, JSON.stringify(restored)); } catch { /* ignore */ }
    setState(restored);
    setNowTick(now);
  }, []);

  const markRun = useCallback(() => {
    apply((prev, now) => {
      const active = elapsedOf(prev, now);
      const next = { ...prev, runCount: (prev.runCount || 0) + 1, lastActivityAt: now, accumulatedMs: active };
      if (prev.running) next.lastResumedAt = now;
      return next;
    }, true);
  }, [apply]);

  const markSubmit = useCallback((accepted) => {
    apply((prev, now) => {
      const active = elapsedOf(prev, now);
      const base = { ...prev, submitCount: (prev.submitCount || 0) + 1, lastActivityAt: now, accumulatedMs: active };
      if (accepted) {
        return { ...base, running: false, paused: false, lastResumedAt: null, pausedAt: null, status: "COMPLETED" };
      }
      if (prev.running) base.lastResumedAt = now;
      return base;
    }, true);
  }, [apply]);

  const elapsedMs = elapsedOf(state, nowTick);

  return {
    state,
    elapsedMs,
    started: !!state.startedAt,
    running: !!state.running,
    paused: !!state.paused,
    status: state.status || "NOT_STARTED",
    runCount: state.runCount || 0,
    submitCount: state.submitCount || 0,
    start,
    onEdit,
    pause,
    resume,
    reset,
    markRun,
    markSubmit,
    restoreSnapshot,
  };
}

export default useCodingTimer;

/**
 * Sliding idle-session timer.
 *
 * While the user is signed in, the session expires after IDLE_MINUTES of
 * *inactivity*: any click, key press, scroll, pointer/touch movement or
 * focus change restarts the countdown (sliding window). An active user
 * never gets logged out mid-work; leave the tab untouched for 15 minutes
 * and the session is dropped locally (the stored token is cleared and the
 * user must sign in again).
 */
export const IDLE_MINUTES = 15;
const IDLE_MS = IDLE_MINUTES * 60 * 1000;

const ACTIVITY_EVENTS = [
  "pointerdown",
  "pointermove",
  "wheel",
  "keydown",
  "touchstart",
  "touchmove",
  "scroll",
  "focusin",
];

let expiryTimer = null;
let activityHandler = null;
let listeningOn = null;

function scheduleExpiry(onExpire) {
  clearTimeout(expiryTimer);
  expiryTimer = setTimeout(onExpire, IDLE_MS);
}

/** Start (or restart) the idle countdown. Safe to call repeatedly. */
export function startIdleSession(onExpire) {
  stopIdleSession();
  if (typeof window === "undefined") return;

  const markActivity = () => scheduleExpiry(onExpire); // slide forward

  activityHandler = markActivity;
  listeningOn = window;
  ACTIVITY_EVENTS.forEach((evt) =>
    listeningOn.addEventListener(evt, markActivity, { passive: true })
  );
  scheduleExpiry(onExpire); // first expiry: IDLE_MS from now
}

/** Stop the countdown and detach all listeners. */
export function stopIdleSession() {
  clearTimeout(expiryTimer);
  expiryTimer = null;
  if (listeningOn && activityHandler) {
    ACTIVITY_EVENTS.forEach((evt) =>
      listeningOn.removeEventListener(evt, activityHandler)
    );
  }
  listeningOn = null;
  activityHandler = null;
}

/** Run a scroll action instantly, even when CSS sets html { scroll-behavior: smooth }. */
function withInstantScroll(fn) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const previous = root.style.scrollBehavior;
  root.style.scrollBehavior = "auto";
  try {
    fn(root);
  } finally {
    root.style.scrollBehavior = previous;
  }
}

/** Instantly reset the page to the top of the landing hero. */
export function jumpToTop() {
  if (typeof window === "undefined") return;
  withInstantScroll((root) => {
    try { window.scrollTo(0, 0); } catch { /* ignore */ }
    root.scrollTop = 0;
    if (document.body) document.body.scrollTop = 0;
  });
}

/** Scroll to a landing section; uses smooth motion unless disabled or reduced motion is on. */
export function scrollToId(id, smooth = true) {
  if (typeof document === "undefined" || !id) return false;
  const el = document.getElementById(id);
  if (!el) return false;
  const reduce = typeof window !== "undefined"
    && typeof window.matchMedia === "function"
    && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (smooth && !reduce) {
    el.scrollIntoView({ behavior: "smooth", block: "start" });
  } else {
    withInstantScroll(() => el.scrollIntoView({ behavior: "auto", block: "start" }));
  }
  return true;
}

export default scrollToId;

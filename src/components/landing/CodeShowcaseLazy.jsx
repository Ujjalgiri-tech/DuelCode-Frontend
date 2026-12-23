import { Suspense, lazy, useEffect, useRef, useState } from "react";

const CodeShowcase = lazy(() => import("./CodeShowcase"));

function ShowcaseSkeleton() {
  return (
    <div className="dc-showcase-card dc-showcase-skeleton" aria-label="Code workspace preview loading">
      <div className="dc-showcase-topbar">
        <div className="dc-showcase-dots" aria-hidden="true"><i /><i /><i /></div>
        <span className="dc-showcase-file">Interactive code workspace</span>
      </div>
      <div className="dc-skeleton-editor" aria-hidden="true">
        <span /><span /><span /><span /><span />
      </div>
      <div className="dc-skeleton-console" aria-hidden="true">Loading the DuelCode editor…</div>
    </div>
  );
}

/** Mounts the Monaco-powered showcase only near the viewport. */
export default function CodeShowcaseLazy({ languages }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return undefined;
    }
    const node = ref.current;
    if (!node) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "320px 0px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className="dc-showcase-mount">
      {visible ? (
        <Suspense fallback={<ShowcaseSkeleton />}>
          <CodeShowcase languages={languages} />
        </Suspense>
      ) : (
        <ShowcaseSkeleton />
      )}
    </div>
  );
}

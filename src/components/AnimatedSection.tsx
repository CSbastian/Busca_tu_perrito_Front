"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";

/** Keep the content at its natural size while the space around it changes. */
export default function AnimatedSection({ children }: { children: ReactNode }) {
  const content = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const inner = content.current;
    const frame = inner?.parentElement;
    if (!inner || !frame) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let previous = inner.getBoundingClientRect();
    let motion: Animation | undefined;
    const observer = new ResizeObserver(() => {
      const next = inner.getBoundingClientRect();
      const last = previous;
      previous = next;
      if (last.height === next.height && last.width === next.width) return;

      // A second action can reverse a transition before it finishes.
      const from =
        motion?.playState === "running"
          ? frame.getBoundingClientRect().height
          : last.height;
      motion?.cancel();
      if (
        reduced.matches ||
        last.width !== next.width ||
        Math.abs(from - next.height) < 2
      )
        return;

      motion = frame.animate(
        [
          { height: `${from}px`, overflow: "clip" },
          { height: `${next.height}px`, overflow: "clip" },
        ],
        {
          duration: next.height > from ? 260 : 200,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        },
      );
    });
    observer.observe(inner);
    return () => {
      observer.disconnect();
      motion?.cancel();
    };
  }, []);

  return (
    <div>
      <div ref={content} className="flow-root">
        {children}
      </div>
    </div>
  );
}

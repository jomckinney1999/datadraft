"use client";

// Renders its children only once the slot comes within a screen or so of
// view. The server and the first client render both draw the empty slot,
// so hydration agrees; the drawing arrives after mount. One shared
// observer serves every slot on the page.
//
// Why: /questions drew every question's scene inline, ~1.2 MB of SVG and
// ~18,000 DOM nodes, most of them far below the fold. A slot hidden by
// CSS (the minimal look's data-deco) never intersects, so it never draws.

import { useEffect, useRef, useState, type ReactNode } from "react";

type Wake = () => void;
const waiting = new Map<Element, Wake>();
let observer: IntersectionObserver | null = null;

function watch(el: Element, wake: Wake): () => void {
  if (typeof IntersectionObserver === "undefined") {
    wake();
    return () => {};
  }
  if (!observer) {
    observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const fn = waiting.get(e.target);
          waiting.delete(e.target);
          observer?.unobserve(e.target);
          fn?.();
        }
      },
      { rootMargin: "800px 0px" },
    );
  }
  waiting.set(el, wake);
  observer.observe(el);
  return () => {
    waiting.delete(el);
    observer?.unobserve(el);
  };
}

export default function LazySlot({
  eager = false,
  className,
  children,
}: {
  /** Draw straight away (the rows a visitor sees first). */
  eager?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(eager);
  useEffect(() => {
    if (shown || !ref.current) return;
    return watch(ref.current, () => setShown(true));
  }, [shown]);
  return (
    <span ref={ref} data-deco className={className}>
      {shown ? children : null}
    </span>
  );
}

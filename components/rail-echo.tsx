"use client";

import { useEffect, useRef } from "react";

/**
 * The course rail's second copy, made in the browser (roadmap stage 25).
 * The rail slides -50% so a second copy of its cards can arrive where the
 * first began; rendering that copy on the server doubled the catalogue in the
 * home page's HTML (about 50 KB of drawn art) for something that's only
 * decoration. This clones the copy before it once the page has loaded.
 * Hidden from assistive tech and inert, as the server-rendered copy was.
 */
export function RailEcho() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    const source = el?.previousElementSibling;
    if (!el || !source) return;
    el.replaceChildren(...Array.from(source.children, (n) => n.cloneNode(true)));
  }, []);
  return <div ref={ref} aria-hidden inert className="flex" />;
}

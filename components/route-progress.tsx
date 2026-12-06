"use client";

/**
 * A thin turf → ice → gold line across the top of the window while a page
 * is on its way, the way a well-made app tells you a click landed.
 *
 * It starts on a plain left click of an internal link to another path,
 * waits 120ms (so a page that's already cached never flashes it), creeps
 * towards 90% on a CSS keyframe, and finishes when the pathname changes.
 * It stays out of the way of the route curtain (`html[data-curtain]`),
 * which is its own, bigger answer to the same wait, and gives up after 10s
 * whatever the network does. Mounted once in the root layout.
 */

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

type Phase = "idle" | "loading" | "done";

export default function RouteProgress() {
  const pathname = usePathname();
  const [phase, setPhase] = useState<Phase>("idle");
  const timers = useRef<number[]>([]);
  const pending = useRef(false);

  const clear = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || !a.href || a.hasAttribute("download")) return;
      if (a.target && a.target !== "_self") return;
      let url: URL;
      try {
        url = new URL(a.href, window.location.href);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin || url.pathname === window.location.pathname) return;
      clear();
      pending.current = true;
      timers.current.push(
        window.setTimeout(() => {
          if (!pending.current || document.documentElement.hasAttribute("data-curtain")) return;
          setPhase("loading");
        }, 120),
        window.setTimeout(() => {
          pending.current = false;
          setPhase("idle");
        }, 10_000),
      );
    }
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("click", onClick);
      clear();
    };
  }, []);

  useEffect(() => {
    if (!pending.current) return;
    pending.current = false;
    clear();
    setPhase((p) => (p === "loading" ? "done" : "idle"));
    timers.current.push(window.setTimeout(() => setPhase("idle"), 450));
  }, [pathname]);

  if (phase === "idle") return null;
  return <div className="route-progress" data-phase={phase} aria-hidden />;
}

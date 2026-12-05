"use client";

/**
 * The switch between the arcade look and the minimal one (lib/look.ts).
 * `compact` is the round icon button for the headers, beside sound; the
 * default is a labelled two-way control for the question bank's header,
 * where people deciding how they like to practise will look for it.
 */

import { useEffect, useState } from "react";
import { readLook, saveLook, type Look } from "@/lib/look";

function useLook(): [Look, (l: Look) => void] {
  const [look, setLook] = useState<Look>("arcade");
  useEffect(() => {
    setLook(readLook());
    const on = (e: Event) => setLook((e as CustomEvent<Look>).detail);
    window.addEventListener("datadraft:look", on);
    return () => window.removeEventListener("datadraft:look", on);
  }, []);
  return [look, (l) => { saveLook(l); setLook(l); }];
}

export default function LookToggle({ compact = false, className = "" }: { compact?: boolean; className?: string }) {
  const [look, set] = useLook();
  const minimal = look === "minimal";

  if (compact) {
    const label = minimal ? "Switch to the arcade look" : "Switch to the minimal look";
    return (
      <button
        type="button"
        onClick={() => set(minimal ? "arcade" : "minimal")}
        aria-pressed={minimal}
        aria-label={label}
        title={label}
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-panel-border bg-panel/80 text-ink-muted transition-colors hover:border-turf/40 hover:text-ink ${className}`}
      >
        {/* Lines when you'd get the list; a spark when you'd get the arcade. */}
        {minimal ? (
          <svg aria-hidden viewBox="0 0 20 20" className="h-4 w-4">
            <path d="M10 2.5l1.9 4.6 4.6 1.9-4.6 1.9L10 15.5l-1.9-4.6L3.5 9l4.6-1.9z" fill="currentColor" />
          </svg>
        ) : (
          <svg aria-hidden viewBox="0 0 20 20" className="h-4 w-4">
            <path d="M4 5.5h12M4 10h12M4 14.5h8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        )}
      </button>
    );
  }

  return (
    <div role="group" aria-label="Look" className={`inline-flex rounded-lg border border-panel-border p-0.5 ${className}`}>
      {(["arcade", "minimal"] as Look[]).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => set(l)}
          aria-pressed={look === l}
          className={`rounded-md px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider transition-colors ${
            look === l ? "bg-turf/15 text-turf" : "text-ink-muted hover:text-ink"
          }`}
        >
          {l === "arcade" ? "Arcade" : "Minimal"}
        </button>
      ))}
    </div>
  );
}

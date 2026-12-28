/**
 * "Coming soon", for a sport that isn't open yet (LIVE_SPORTS in
 * lib/sport.ts; 2026-12-24). The sport stays on show, greyed out: LockPane is
 * the dark striped pane over it and SoonTag the gold sticker on top. Both are
 * styled in globals.css ("A sport that isn't open yet"), which is also what
 * drains the colour from anything marked `data-locked` or `.lock-dim`.
 *
 * No hooks, so server and client components can both use it.
 */

export function SoonTag({ size = "sm" }: { size?: "sm" | "lg" }) {
  return (
    <span className="soon-tag" data-size={size}>
      <svg aria-hidden viewBox="0 0 12 14" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M3.25 6V4.25a2.75 2.75 0 0 1 5.5 0V6" />
        <rect x="1.5" y="6" width="9" height="7" rx="1.5" fill="currentColor" stroke="none" />
      </svg>
      Coming soon
    </span>
  );
}

/** Goes last inside a `relative` box; it takes the box's own corners. */
export function LockPane() {
  return <span aria-hidden className="lock-pane" />;
}

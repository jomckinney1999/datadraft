/**
 * The beta funnel, readable on Vercel's free Analytics plan.
 *
 * Custom events are paid, so each step is reported once per browser as a
 * page view of its own made-up path: /~funnel/signup, /~funnel/first-solve,
 * /~funnel/day-7. Search the Pages panel for "~funnel" and read the three
 * counts against the visitors to / to get the funnel. Nothing about the
 * person is sent: the path is the whole message.
 *
 * Per browser (sqlsports.funnel.v1), so someone on two devices counts twice
 * and a cleared browser counts again. It's a beta gauge, not a ledger.
 */

import { pageview } from "@vercel/analytics";

const KEY = "sqlsports.funnel.v1";
const DAY_MS = 24 * 60 * 60 * 1000;

export type FunnelStep = "signup" | "first-solve" | "day-7";

type Seen = Partial<Record<FunnelStep | "firstSeen", number>>;

function read(): Seen | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "{}") as Seen;
  } catch {
    return null;
  }
}

function write(seen: Seen) {
  try {
    localStorage.setItem(KEY, JSON.stringify(seen));
  } catch {
    /* private mode: the step just isn't counted */
  }
}

/** Report a step the first time this browser reaches it. */
export function markFunnel(step: FunnelStep) {
  const seen = read();
  if (!seen || seen[step]) return;
  write({ ...seen, [step]: Date.now() });
  const path = `/~funnel/${step}`;
  pageview({ route: path, path });
}

/**
 * Called on every page load: remembers the first visit, and reports day-7
 * the first time this browser comes back a week or more after it.
 */
export function noteVisit(now = Date.now()) {
  const seen = read();
  if (!seen) return;
  if (!seen.firstSeen) {
    write({ ...seen, firstSeen: now });
    return;
  }
  if (now - seen.firstSeen >= 7 * DAY_MS) markFunnel("day-7");
}

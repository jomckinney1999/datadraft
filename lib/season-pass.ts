/**
 * The Season Pass: what it costs, which features it covers, and whether the
 * gate is on.
 *
 * The paid tier is about the career, not the hobby (docs/PLAN.md, approved
 * 2026-10-03; the copy and the free/Pass line are in docs/OFFER.md): depth,
 * interview prep, "why is my query wrong", proof for employers, and the
 * weekly in-season drop. Everything is built and labelled now, and stays
 * OPEN to everyone until billing exists. The HR sign-off, the business
 * setup, the legal review, Vercel Pro, accounts and Stripe all come first
 * (docs/OFFER.md §9). Until then every Season Pass feature says "free in
 * early access", which is true, /pricing is a 404 in production, checkout
 * refuses, and the gate is one constant below.
 *
 * Never gate the things that bring people in: the daily question, the Stat
 * Duel, the current Draft Room season, Chart it and your own league.
 *
 * Light on purpose (no question bank in here), because the tag on every
 * Pass feature imports it. The question-level rules are in lib/pass-gates.ts.
 */

import type { Progress } from "@/lib/progress";

/** Flip only when people can actually buy a Season Pass (docs/OFFER.md §9). */
export const PAYWALL_LIVE = false;

export type PassFeature =
  | "query-doctor"
  | "film-room"
  | "ai-coach"
  | "mock-interviews"
  | "analyst-screen"
  | "data-challenge"
  | "interview-paths"
  | "question-bank"
  | "unlimited-lessons"
  | "cases"
  | "draft-seasons";

export const PASS_FEATURES: Record<PassFeature, { name: string; blurb: string }> = {
  "query-doctor": {
    name: "Query Doctor",
    blurb: "Why your query is wrong — the clause, the column, the kind of mistake — without giving away the answer.",
  },
  "film-room": {
    name: "Film Room",
    blurb: "Replay any query clause by clause, in the order the database runs it, with the rows left at every step.",
  },
  "ai-coach": {
    name: "Ask Coach",
    blurb: "A conversational explanation of your mistake, built on Query Doctor's diagnosis.",
  },
  "mock-interviews": {
    name: "Mock SQL screens",
    blurb: "Timed phone and technical screens graded like the real thing, with a report after.",
  },
  "analyst-screen": {
    name: "Analyst Screen",
    blurb: "A timed online assessment: SQL plus multiple choice on stats, wrangling, types and A/B, with a report after.",
  },
  "data-challenge": {
    name: "Data Challenge",
    blurb: "A take-home on messy data: clean it, join it, recommend, and check your work against a rubric.",
  },
  "interview-paths": {
    name: "Interview patterns",
    blurb: "The SQL patterns analyst screens actually test, with progress on each.",
  },
  "question-bank": {
    name: "The whole question bank",
    blurb: "Every question in every language, with solutions, on real sports data.",
  },
  "unlimited-lessons": {
    name: "Every lesson, no limit",
    blurb: "Every unit of every course, with no daily cap on graded lessons.",
  },
  cases: {
    name: "Every case",
    blurb: "Half-hour data cases on schemas you've never seen, graded.",
  },
  "draft-seasons": {
    name: "Every Draft Room season",
    blurb: "Draft and replay every season on file, not just the current one.",
  },
};

export type PassPlan = "monthly" | "annual" | "founding";

/** The approved prices (docs/OFFER.md §2). Change them there first. */
export const PASS_PLANS: Record<PassPlan, { cents: number; price: string; per: "month" | "year"; note: string }> = {
  monthly: { cents: 1999, price: "$19.99", per: "month", note: "Cancel anytime" },
  annual: { cents: 11900, price: "$119", per: "year", note: "$9.92 a month, half the monthly price" },
  founding: { cents: 7900, price: "$79", per: "year", note: "Kept for as long as you stay a member" },
};

/**
 * The founding offer: the first 500 members or through January 31 (Eastern),
 * whichever comes first. Both limits are real. The count includes founding
 * memberships that later lapsed, because a seat once taken is gone.
 */
export const FOUNDING = { cap: 500, lastDay: "2027-01-31" } as const;

export function foundingOpen(day: string, taken: number): boolean {
  return day <= FOUNDING.lastDay && taken < FOUNDING.cap;
}

/** The free tier's daily allowances on Pass features. */
export const FREE_ALLOWANCE = {
  /** Query Doctor diagnoses a day. */
  doctorPerDay: 1,
  /** Mock screens, ever: enough to try one. */
  mockScreens: 1,
  /** Analyst Screens, ever: one quick screen, to try it. */
  screenSprints: 1,
  /** Cases: the first one in the list. */
  cases: 1,
  /** Ask Coach, per day, once the paywall is on and there is no Pass. */
  coachPerDay: 8,
} as const;

/** Ask Coach per day with a Season Pass, and while the paywall is still off. */
export const PASS_COACH_PER_DAY = 40;

export function hasPass(feature: PassFeature, progress?: Pick<Progress, "seasonPass"> | null): boolean {
  void feature;
  return !PAYWALL_LIVE || Boolean(progress?.seasonPass);
}

/**
 * Whether a subscription row still grants the Pass.
 * `active` lasts through `periodEnd` (a missing end means Stripe hasn't
 * reported one yet, and the status itself is enough).
 * `past_due` is the grace period: the renewal charge failed, and access
 * continues only until the period already paid for. After that date, or
 * with no date on file, it does not.
 */
function periodStillOpen(periodEnd: string | null | undefined, now: number): boolean {
  if (typeof periodEnd !== "string" || periodEnd.length === 0) return false;
  const end = Date.parse(periodEnd);
  return Number.isFinite(end) && end > now;
}

export function passIsActive(status: string | null | undefined, periodEnd: string | null | undefined, now = Date.now()): boolean {
  if (status === "active") return !periodEnd || periodStillOpen(periodEnd, now);
  if (status === "past_due") return periodStillOpen(periodEnd, now);
  return false;
}

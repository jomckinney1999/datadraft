"use client";

/**
 * Bridges localStorage progress (lib/progress.ts) and the learner_progress
 * table, so signing in makes progress portable without changing how the
 * anonymous experience works.
 *
 * Merge rule: union the completed lessons and take the max of the counters.
 * Last-write-wins would silently delete work — finish two lessons on your
 * phone, open your laptop where the older row lives, and the laptop's row
 * would overwrite them. Union never loses a completed lesson, which is the
 * thing a learner would actually be upset to lose.
 */

import { createClient, supabaseConfigured } from "@/lib/supabase/client";
import { loadProgress, saveProgress, type Progress } from "@/lib/progress";
import { readStoredModule, MODULE_STORAGE_KEY } from "@/lib/use-module";
import { PAYWALL_LIVE, passIsActive, type PassPlan } from "@/lib/season-pass";
import { PASS_EVENT } from "@/lib/use-pass";
import { isNflTeam } from "@/lib/nfl-team-avatars";
import { loadAvatar, newerAvatar, parseAvatar, saveAvatar } from "@/lib/avatar";
import { hasSessionCookie } from "@/lib/session-hint";
import { ROLL_CALL_SYNC_EVENT, bookJson, loadRollCall, mergeRollCall, parseBook, saveRollCall } from "@/lib/roll-call-store";
import {
  attemptsFromJson,
  loadAttempts,
  mergeAttemptBooks,
  saveAttemptBook,
} from "@/lib/attempt-log";

type Supabase = ReturnType<typeof createClient>;

/** The member's Season Pass, as the server knows it. */
export type PassStatus = {
  active: boolean;
  plan: PassPlan | null;
  /** When the current period ends: the renewal date, or the last day of access. */
  periodEnd: string | null;
  /** True once there's any subscription, so the account page can offer billing. */
  hasBilling: boolean;
  /** The renewal charge failed. Access continues only while `active` is still true. */
  pastDue: boolean;
};

/**
 * Read the signed-in member's subscription row (RLS lets them read their
 * own). Active means Stripe says active and the paid period hasn't run out,
 * or the renewal failed and the period already paid for is still open.
 * The period check covers a webhook that never arrived.
 */
export async function readPass(supabase: Supabase, userId: string): Promise<PassStatus> {
  const { data } = await supabase
    .from("subscriptions")
    .select("status, plan, current_period_end, stripe_customer_id")
    .eq("user_id", userId)
    .eq("tier", "practice")
    .maybeSingle();
  if (!data) return { active: false, plan: null, periodEnd: null, hasBilling: false, pastDue: false };
  const periodEnd = (data.current_period_end as string | null) ?? null;
  const status = data.status as string | null;
  return {
    active: passIsActive(status, periodEnd),
    plan: (data.plan as PassPlan | null) ?? null,
    periodEnd,
    hasBilling: Boolean(data.stripe_customer_id),
    pastDue: status === "past_due",
  };
}

function setPassFlag(on: boolean) {
  const p = loadProgress();
  if (p.seasonPass === on) return;
  saveProgress({ ...p, seasonPass: on });
  window.dispatchEvent(new Event(PASS_EVENT));
}

const PASS_CHECKED_KEY = "sqlsports.pass.checked";
const PASS_RECHECK_MS = 12 * 60 * 60 * 1000;

/**
 * Keep this browser's Season Pass flag in step with the server, at most
 * twice a day. Signed out means no Pass: a purchase belongs to an account,
 * so a flag in a signed-out browser (a test toggle, a lapsed member, a
 * hand-edited localStorage) is cleared. Does nothing while the paywall is
 * off, and never throws: a failed check leaves the flag as it was.
 */
export async function refreshPass(force = false): Promise<PassStatus | null> {
  if (!PAYWALL_LIVE) return null;
  try {
    const last = Number(localStorage.getItem(PASS_CHECKED_KEY) ?? 0);
    if (!force && Date.now() - last < PASS_RECHECK_MS) return null;
    if (!supabaseConfigured()) return null;
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const status = user ? await readPass(supabase, user.id) : null;
    setPassFlag(Boolean(status?.active));
    localStorage.setItem(PASS_CHECKED_KEY, String(Date.now()));
    return status;
  } catch {
    return null;
  }
}

export type Row = {
  user_id: string;
  xp: number;
  completed_lessons: string[];
  streak: number;
  last_active_day: string;
  playbook_style: string | null;
  username: string | null;
  drafted_track: string | null;
  sport: string | null;
  module_id: string | null;
  badges: string[] | null;
  best_combo: number | null;
  perfect_lessons: number | null;
  total_yards: number | null;
  favorite_team: string | null;
  solved_questions: string[] | null;
  qotd_streak: number | null;
  qotd_last_day: string | null;
  days_active: number | null;
};

function newerQotd(local: Progress, remote: Row): Pick<Progress, "qotdStreak" | "qotdLastDay"> {
  const remoteDay = remote.qotd_last_day ?? "";
  const remoteStreak = remote.qotd_streak ?? 0;
  if (remoteDay > local.qotdLastDay) return { qotdStreak: remoteStreak, qotdLastDay: remoteDay };
  if (remoteDay === local.qotdLastDay)
    return { qotdStreak: Math.max(local.qotdStreak, remoteStreak), qotdLastDay: remoteDay };
  return { qotdStreak: local.qotdStreak, qotdLastDay: local.qotdLastDay };
}

export function mergeProgress(local: Progress, remote: Row | null): Progress {
  if (!remote) return local;
  const lessons = new Set([
    ...local.completedLessons,
    ...(remote.completed_lessons ?? []),
  ]);
  const newer =
    local.lastActiveDay >= (remote.last_active_day ?? "") ? local : null;
  return {
    ...local,
    xp: Math.max(local.xp, remote.xp ?? 0),
    completedLessons: Array.from(lessons),
    // A streak belongs to its last day: take it from whichever side played
    // last (max only on a tie), or a long streak that ended weeks ago on one
    // device would come back alive beside today's date from the other.
    streak:
      local.lastActiveDay > (remote.last_active_day ?? "")
        ? local.streak
        : (remote.last_active_day ?? "") > local.lastActiveDay
          ? (remote.streak ?? 0)
          : Math.max(local.streak, remote.streak ?? 0),
    lastActiveDay:
      local.lastActiveDay > (remote.last_active_day ?? "")
        ? local.lastActiveDay
        : (remote.last_active_day ?? ""),
    // Prefer whichever side was active most recently for the single-value
    // fields, falling back to whichever one actually has a value.
    username: newer?.username ?? remote.username ?? local.username ?? null,
    draftedTrack:
      newer?.draftedTrack ?? remote.drafted_track ?? local.draftedTrack ?? null,
    // A choice on this device is intentional and wins; a fresh device has
    // null locally and receives the server's team.
    favoriteTeam:
      local.favoriteTeam ??
      (isNflTeam(remote.favorite_team) ? remote.favorite_team : null),
    // Same rule as the counters above: union the badges, max the totals. A
    // badge earned on a phone must not disappear because the laptop's row is
    // older, and that is exactly what last-write-wins would do.
    badges: Array.from(
      new Set([...local.badges, ...(remote.badges ?? [])]),
    ),
    bestCombo: Math.max(local.bestCombo, remote.best_combo ?? 0),
    perfectLessons: Math.max(
      local.perfectLessons,
      remote.perfect_lessons ?? 0,
    ),
    totalYards: Math.max(local.totalYards, remote.total_yards ?? 0),
    // The question bank: union the solved ids (a solve on any device counts),
    // max the day count, and take the daily streak from whichever side solved
    // the daily most recently, since a streak is tied to its last day.
    solvedQuestions: Array.from(
      new Set([...local.solvedQuestions, ...(remote.solved_questions ?? [])]),
    ),
    daysActive: Math.max(local.daysActive, remote.days_active ?? 0),
    ...newerQotd(local, remote),
    // Sideline economy + power-ups stay device-local until accounts sync them.
    timeouts: Math.max(local.timeouts, 0),
    tickets: Math.max(local.tickets, 0),
    byeWeeks: Math.max(local.byeWeeks, 0),
  };
}

/**
 * Pull the signed-in learner's row, merge it with whatever is on this device,
 * write the result back to both. Safe to call on every sign-in and page load.
 */
export async function syncProgress(): Promise<Progress | null> {
  if (!supabaseConfigured()) return null;
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const local = loadProgress();

  const { data: remote } = await supabase
    .from("learner_progress")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();

  const merged = mergeProgress(local, (remote as Row | null) ?? null);
  // The Season Pass comes from the server's subscription row, never from
  // what this browser happened to have stored.
  if (PAYWALL_LIVE) {
    merged.seasonPass = (await readPass(supabase, user.id)).active;
    try {
      localStorage.setItem(PASS_CHECKED_KEY, String(Date.now()));
    } catch {
      /* storage blocked — not fatal */
    }
  }

  // Local first, so the learner sees the merged state even if the write fails.
  saveProgress(merged, { push: false });
  if (PAYWALL_LIVE) window.dispatchEvent(new Event(PASS_EVENT));
  if (remote?.module_id) {
    try {
      window.localStorage.setItem(MODULE_STORAGE_KEY, remote.module_id);
    } catch {
      /* storage blocked — not fatal */
    }
  }

  await pushProgress(merged);
  await syncAttempts();
  await syncAvatar();
  await syncRollCall();
  return merged;
}

/**
 * Roll Call's board and scores (lib/roll-call-store.ts) have their own
 * column, `rollcall`, from migration 0015, read and written on their own
 * like `avatar`. The two copies are merged (the board finished first
 * stands), this browser takes the result and tells the page, and the
 * account gets it if it changed. Returns whether the account has it, so
 * sign-out knows it may clear this browser's copy.
 */
export async function syncRollCall(): Promise<boolean> {
  if (!supabaseConfigured()) return false;
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return false;
  const { data, error } = await supabase
    .from("learner_progress")
    .select("rollcall")
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) {
    if (!isMissingColumn(error.message, "rollcall")) console.error("roll call sync failed", error.message);
    return false;
  }
  const local = loadRollCall();
  const remote = parseBook(data?.rollcall);
  const merged = mergeRollCall(local, remote);
  if (bookJson(merged) !== bookJson(local)) {
    saveRollCall(merged, { sync: false });
    window.dispatchEvent(new Event(ROLL_CALL_SYNC_EVENT));
  }
  if (data && bookJson(merged) === bookJson(remote)) return true;
  if (!merged.board && !Object.keys(merged.history).length) return true;
  const rollcall = JSON.parse(bookJson(merged)) as unknown;
  const update = () => supabase.from("learner_progress").update({ rollcall }).eq("user_id", user.id).select("user_id");
  let { data: rows, error: writeError } = await update();
  // No progress row yet: create it, then write the board.
  if (!writeError && !rows?.length) {
    await pushProgress();
    ({ data: rows, error: writeError } = await update());
  }
  if (writeError) {
    if (!isMissingColumn(writeError.message, "rollcall")) console.error("roll call sync failed", writeError.message);
    return false;
  }
  return Boolean(rows?.length);
}

/**
 * The profile picture (lib/avatar.ts) has its own column, `avatar`, from
 * migration 0014, read and written on its own like `attempts`, so a missing
 * column (before the migration) or a slow picture never fails the progress
 * write. The newer choice wins, by its `updatedAt`.
 */
export async function syncAvatar(): Promise<void> {
  if (!supabaseConfigured()) return;
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;
  const { data, error } = await supabase
    .from("learner_progress")
    .select("avatar")
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) {
    if (!isMissingColumn(error.message, "avatar")) console.error("avatar sync failed", error.message);
    return;
  }
  const local = loadAvatar();
  const remote = parseAvatar(data?.avatar);
  const winner = newerAvatar(local, remote);
  if (winner && winner !== local) saveAvatar(winner, { sync: false });
  if (winner && winner === local && local.updatedAt !== remote?.updatedAt) await writeAvatar(supabase, user.id);
}

/** Send this device's picture up, if there's a session. Called after a change. */
export async function pushAvatarIfSignedIn(): Promise<boolean> {
  if (!supabaseConfigured() || !hasSessionCookie()) return false;
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return false;
  return writeAvatar(supabase, user.id);
}

async function writeAvatar(supabase: Supabase, userId: string): Promise<boolean> {
  const avatar = loadAvatar();
  const update = () =>
    supabase.from("learner_progress").update({ avatar }).eq("user_id", userId).select("user_id");
  let { data, error } = await update();
  // No progress row yet: create it, then write the picture.
  if (!error && !data?.length) {
    await pushProgress();
    ({ data, error } = await update());
  }
  if (error) {
    if (!isMissingColumn(error.message, "avatar")) console.error("avatar sync failed", error.message);
    return false;
  }
  return true;
}

function isMissingColumn(message: string, column: string): boolean {
  return message.toLowerCase().includes(column) && /column|schema cache/i.test(message);
}

/**
 * The attempts column is optional until migration 0010 is applied. A missing
 * column must not fail the lesson-progress write above, so this is its own
 * read and update. Two devices union by the try itself. The code is not in
 * the book.
 */
export async function syncAttempts(): Promise<void> {
  if (!supabaseConfigured()) return;
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  const { data, error } = await supabase
    .from("learner_progress")
    .select("attempts")
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) {
    if (!isMissingAttemptsColumn(error.message)) console.error("attempt sync failed", error.message);
    return;
  }

  const merged = mergeAttemptBooks(loadAttempts(), attemptsFromJson(data?.attempts));
  saveAttemptBook(merged);

  const { data: written, error: writeError } = await supabase
    .from("learner_progress")
    .update({ attempts: merged })
    .eq("user_id", user.id)
    .select("user_id");
  if (writeError) {
    if (!isMissingAttemptsColumn(writeError.message)) console.error("attempt sync failed", writeError.message);
    return;
  }
  // No progress row yet (a submit before the first sync). Create it, then
  // write the book. pushProgress does not touch this column.
  if (!written?.length) {
    await pushProgress();
    const { error: again } = await supabase
      .from("learner_progress")
      .update({ attempts: merged })
      .eq("user_id", user.id);
    if (again && !isMissingAttemptsColumn(again.message)) console.error("attempt sync failed", again.message);
  }
}

function isMissingAttemptsColumn(message: string): boolean {
  return /attempts/i.test(message) && /column|schema cache/i.test(message);
}

/** Write the current device's progress up. No-op when signed out. */
export async function pushProgress(progress?: Progress): Promise<boolean> {
  if (!supabaseConfigured()) return false;
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return false;

  const p = progress ?? loadProgress();
  const { error } = await supabase.from("learner_progress").upsert(
    {
      user_id: user.id,
      xp: p.xp,
      completed_lessons: p.completedLessons,
      streak: p.streak,
      last_active_day: p.lastActiveDay,
      username: p.username,
      drafted_track: p.draftedTrack,
      // The column predates the decision to ship football only. Writing a
      // constant keeps migration 0004 untouched and keeps the door open.
      sport: "football",
      module_id: readStoredModule(),
      badges: p.badges,
      best_combo: p.bestCombo,
      perfect_lessons: p.perfectLessons,
      total_yards: p.totalYards,
      favorite_team: p.favoriteTeam,
      solved_questions: p.solvedQuestions,
      qotd_streak: p.qotdStreak,
      qotd_last_day: p.qotdLastDay,
      days_active: p.daysActive,
    },
    { onConflict: "user_id" },
  );
  if (error) console.error("progress sync failed", error.message);
  return !error;
}

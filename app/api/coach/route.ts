import { generateText } from "ai";
import { NextResponse } from "next/server";
import { leagueDay } from "@/lib/league-day";
import { FREE_ALLOWANCE, PASS_COACH_PER_DAY, PAYWALL_LIVE, passIsActive } from "@/lib/season-pass";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { supabaseConfigured } from "@/lib/supabase/client";

/**
 * Coach Blitz — short, Duo-style tips. Uses Vercel AI Gateway; when the
 * gateway can't answer it returns 503 so the UI falls back to the written
 * hint, explain, or Query Doctor's diagnosis.
 *
 * Auth: on Vercel the gateway authenticates with the deployment's OIDC token
 * (no key to manage); locally, set AI_GATEWAY_API_KEY. Spend is capped by an
 * AI Gateway budget on the project, which is the hard limit. A signed-in
 * account is also capped per league day (forty while the paywall is off or
 * a Pass is active, eight once the paywall is on without one). Unsigned
 * visitors get a smaller in-memory day cap, per server instance.
 *
 * Never send full lesson dumps — only the active prompt + attempt.
 */

export const runtime = "nodejs";
export const maxDuration = 20;

/**
 * gpt-5-mini is a reasoning model: output tokens include its thinking, and it
 * doesn't take a temperature. Reasoning is set to minimal so the budget goes
 * on the answer — at 220 tokens with default reasoning it could think through
 * the whole allowance and say nothing.
 */
const MODEL = "openai/gpt-5-mini";
const MAX_OUTPUT_TOKENS = 500;

/** Asks per visitor per hour, per server instance. A burst brake. The account day-count and the gateway budget are the real caps. */
const PER_HOUR = 20;
/** Unsigned visitors, per server instance, per league day. */
const ANON_PER_DAY = 12;
const asks = new Map<string, number[]>();
const anonDays = new Map<string, { day: string; n: number }>();

function hourCount(ip: string): number {
  const now = Date.now();
  const recent = (asks.get(ip) ?? []).filter((t) => now - t < 3_600_000);
  asks.set(ip, recent);
  return recent.length;
}

function noteHour(ip: string) {
  const recent = asks.get(ip) ?? [];
  recent.push(Date.now());
  asks.set(ip, recent);
  if (asks.size > 5000) asks.clear();
}

/** Unsigned visitors only. Signed-in asks are counted on the account instead. */
function anonCount(ip: string): number {
  const today = anonDays.get(ip);
  return today?.day === leagueDay() ? today.n : 0;
}

function noteAnon(ip: string) {
  const day = leagueDay();
  anonDays.set(ip, { day, n: anonCount(ip) + 1 });
  if (anonDays.size > 5000) anonDays.clear();
}

type CoachBody = {
  mode: "hint" | "why_wrong" | "diagnose";
  prompt: string;
  exerciseType: string;
  learnerAnswer?: string;
  solution?: string;
  explain?: string;
  /** diagnose: Query Doctor's findings (lib/query-doctor.ts). Never the key. */
  findings?: string;
  /**
   * Graded tries already on this question. Counts and the last kind only —
   * never the code's expected result, and never the learner's earlier queries.
   */
  attempts?: { tries?: unknown; lastKind?: unknown; hints?: unknown };
  /** Optional lesson id for logging — not required. */
  lessonId?: string;
};

const SYSTEM = `You are Coach Blitz for DataDraft — a friendly fantasy-football SQL coach.
Rules:
- 2–4 short sentences max. Talk like Duo: warm, plain, contractions OK.
- Never dump a full multi-statement solution unless mode is why_wrong AND a solution was provided — then show it briefly and say why theirs missed.
- In "hint" mode: nudge toward the idea; do NOT give the final answer.
- In "diagnose" mode: you get the learner's SQL and a diagnosis of what is wrong, plus how many graded tries they have already used and what the last one was (wrong, error, or timeout). Explain the mistake in plain words and say which part of THEIR query to change. Never write the full corrected query, and never invent numbers from the answer — you haven't seen it. A timeout means the query was stopped, not that the idea was wrong.
- Football flavor is light seasoning, not jargon.
- No markdown headings. No bullet walls.`;

/** Errors that mean "the coach isn't switched on", as opposed to a one-off failure. */
const UNAVAILABLE =
  /auth|api key|unauthori[sz]ed|forbidden|not configured|oidc|credit|insufficient|payment|quota|budget|free tier|402|401|403/i;

const KINDS = new Set(["accepted", "wrong", "error", "timeout"]);

/** Counts and the last kind only. Anything else in the body is ignored. */
function attemptLine(raw: CoachBody["attempts"]): string | null {
  if (!raw || typeof raw !== "object") return null;
  const tries = typeof raw.tries === "number" && raw.tries >= 0 && raw.tries <= 500 ? Math.floor(raw.tries) : null;
  const lastKind = typeof raw.lastKind === "string" && KINDS.has(raw.lastKind) ? raw.lastKind : null;
  const hints = typeof raw.hints === "number" && raw.hints >= 0 && raw.hints <= 20 ? Math.floor(raw.hints) : 0;
  if (tries == null || !lastKind) return null;
  return `Graded tries so far: ${tries}. Last result: ${lastKind}. Hint steps open on that try: ${hints}.`;
}

function missingCoachColumns(message: string): boolean {
  return /coach_day|coach_asks/i.test(message) && /column|schema cache/i.test(message);
}

function serviceRoleConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

/**
 * Signed-in daily allowance. "limited" is a real stop. null means there is
 * no account meter (signed out, no service role, or the columns are not
 * migrated yet) and the caller uses the unsigned daily cap instead.
 * The count is written with the service role, after the model answers,
 * because a learner can update their own progress row and those two
 * columns are revoked from that grant.
 */
async function accountAllowance(): Promise<{ stop: true } | { stop: false; spend: () => Promise<void> } | null> {
  if (!supabaseConfigured() || !serviceRoleConfigured()) return null;
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return null;

    const admin = createAdminClient();
    const day = leagueDay();
    const { data, error } = await admin
      .from("learner_progress")
      .select("coach_day, coach_asks")
      .eq("user_id", user.id)
      .maybeSingle();
    if (error) {
      if (!missingCoachColumns(error.message)) console.error("[coach] meter read failed", error.message);
      return null;
    }

    let pass = !PAYWALL_LIVE;
    if (PAYWALL_LIVE) {
      const { data: sub } = await admin
        .from("subscriptions")
        .select("status, current_period_end")
        .eq("user_id", user.id)
        .eq("tier", "practice")
        .maybeSingle();
      pass = passIsActive(sub?.status as string | null, sub?.current_period_end as string | null);
    }
    const limit = pass ? PASS_COACH_PER_DAY : FREE_ALLOWANCE.coachPerDay;
    const row = data as { coach_day?: string; coach_asks?: number } | null;
    const used = row?.coach_day === day ? Number(row.coach_asks) || 0 : 0;
    if (used >= limit) return { stop: true };

    return {
      stop: false,
      spend: async () => {
        if (!row) {
          const { error: insertError } = await admin.from("learner_progress").insert({
            user_id: user.id,
            coach_day: day,
            coach_asks: 1,
          });
          if (insertError && !/duplicate|unique/i.test(insertError.message) && !missingCoachColumns(insertError.message)) {
            console.error("[coach] meter insert failed", insertError.message);
          }
          return;
        }
        const { error: writeError } = await admin
          .from("learner_progress")
          .update({ coach_day: day, coach_asks: used + 1 })
          .eq("user_id", user.id);
        if (writeError && !missingCoachColumns(writeError.message)) {
          console.error("[coach] meter write failed", writeError.message);
        }
      },
    };
  } catch (err) {
    console.error("[coach] meter failed", err instanceof Error ? err.message : err);
    return null;
  }
}

export async function POST(req: Request) {
  let body: CoachBody;
  try {
    body = (await req.json()) as CoachBody;
  } catch {
    return NextResponse.json({ error: "bad_json" }, { status: 400 });
  }

  if (!body?.prompt || !body?.mode || !body?.exerciseType) {
    return NextResponse.json({ error: "missing_fields" }, { status: 400 });
  }

  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "local";
  if (hourCount(ip) >= PER_HOUR) {
    return NextResponse.json({ error: "rate_limited", scope: "hour" }, { status: 429 });
  }
  const allowance = await accountAllowance();
  if (allowance?.stop) {
    return NextResponse.json({ error: "rate_limited", scope: "day" }, { status: 429 });
  }
  if (!allowance && anonCount(ip) >= ANON_PER_DAY) {
    return NextResponse.json({ error: "rate_limited", scope: "day" }, { status: 429 });
  }

  const userBits = [
    `Mode: ${body.mode}`,
    `Exercise type: ${body.exerciseType}`,
    `Prompt: ${body.prompt.slice(0, 800)}`,
  ];
  if (body.learnerAnswer) {
    userBits.push(`Learner answer (truncated):\n${body.learnerAnswer.slice(0, 1200)}`);
  }
  // The key is only for a lesson's "why was this wrong", where the curriculum
  // already shows it. A question diagnosis never receives it, even if a
  // client sends one.
  if (body.mode === "why_wrong" && body.solution) {
    userBits.push(`Correct answer / key (truncated):\n${body.solution.slice(0, 1200)}`);
  }
  if (body.explain) {
    userBits.push(`Curriculum tip: ${body.explain.slice(0, 400)}`);
  }
  if (body.mode === "diagnose" && body.findings) {
    userBits.push(`Diagnosis:\n${body.findings.slice(0, 900)}`);
  }
  const tries = attemptLine(body.attempts);
  if (tries) userBits.push(tries);

  try {
    const { text } = await generateText({
      model: MODEL,
      system: SYSTEM,
      prompt: userBits.join("\n\n"),
      maxOutputTokens: MAX_OUTPUT_TOKENS,
      providerOptions: { openai: { reasoningEffort: "minimal" } },
    });

    const cleaned = text.trim();
    if (!cleaned) {
      console.error("[coach] empty answer", { mode: body.mode, model: MODEL });
      return NextResponse.json({ error: "empty" }, { status: 502 });
    }
    if (allowance && !allowance.stop) await allowance.spend();
    else noteAnon(ip);
    noteHour(ip);
    return NextResponse.json({ text: cleaned });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    // The real reason goes to the function logs (`vercel logs`), so a coach
    // that's off can be diagnosed instead of guessed at. The visitor only
    // ever sees "Coach isn't switched on yet".
    console.error("[coach] gateway call failed", { mode: body.mode, model: MODEL, message });
    const unavailable = UNAVAILABLE.test(message);
    return NextResponse.json(
      {
        error: unavailable ? "unavailable" : "coach_failed",
        detail: process.env.NODE_ENV === "development" ? message : undefined,
      },
      { status: unavailable ? 503 : 502 },
    );
  }
}

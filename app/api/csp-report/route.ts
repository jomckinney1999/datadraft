import { NextResponse } from "next/server";
import { callerIp, perMinute } from "@/lib/rate-limit";

/**
 * Content Security Policy reports, written to the Vercel logs.
 *
 * The policy in `next.config.mjs` is report-only, so nothing is blocked: a
 * browser that would have refused something posts here instead, and this
 * route prints one `[csp]` line (the directive, what would have been
 * blocked, the page) for the Logs tab to search. Read a week of them before
 * the policy is enforced; each one is either a host to allow or something
 * that shouldn't be on the page.
 *
 * Browsers send two shapes: the old `report-uri` one ({"csp-report": …}) and
 * the Reporting API's array of {type: "csp-violation", body}. Both are
 * reduced to the same few fields. URLs keep their origin and path, never the
 * query string, and the same violation on the same page is logged once an
 * hour per instance so one busy page can't flood the logs.
 */

export const runtime = "nodejs";

const allowed = perMinute(20);
const seen = new Map<string, number>();
const HOUR = 60 * 60 * 1000;

type Violation = {
  directive: string;
  blocked: string;
  page: string;
  source?: string;
  line?: number;
  sample?: string;
};

/** A URL cut to origin + path; keywords ("inline", "eval", "data") pass through. */
function strip(v: unknown, max = 200): string {
  if (typeof v !== "string" || !v) return "";
  try {
    const u = new URL(v);
    if (u.protocol === "data:" || u.protocol === "blob:") return u.protocol.slice(0, -1);
    return (u.origin + u.pathname).slice(0, max);
  } catch {
    return v.split(/[?#]/)[0].slice(0, max);
  }
}

function pagePath(v: unknown): string {
  if (typeof v !== "string" || !v) return "";
  try {
    return new URL(v).pathname.slice(0, 200);
  } catch {
    return v.split(/[?#]/)[0].slice(0, 200);
  }
}

function fromLegacy(r: Record<string, unknown>): Violation {
  return {
    directive: String(r["effective-directive"] ?? r["violated-directive"] ?? "").split(" ")[0].slice(0, 60),
    blocked: strip(r["blocked-uri"]),
    page: pagePath(r["document-uri"]),
    source: strip(r["source-file"]) || undefined,
    line: typeof r["line-number"] === "number" ? r["line-number"] : undefined,
    sample: typeof r["script-sample"] === "string" && r["script-sample"] ? r["script-sample"].slice(0, 80) : undefined,
  };
}

function fromReportingApi(b: Record<string, unknown>): Violation {
  return {
    directive: String(b.effectiveDirective ?? "").slice(0, 60),
    blocked: strip(b.blockedURL),
    page: pagePath(b.documentURL),
    source: strip(b.sourceFile) || undefined,
    line: typeof b.lineNumber === "number" ? b.lineNumber : undefined,
    sample: typeof b.sample === "string" && b.sample ? b.sample.slice(0, 80) : undefined,
  };
}

export async function POST(request: Request) {
  if (!allowed(callerIp(request))) return new NextResponse(null, { status: 429 });

  let body: unknown;
  try {
    const text = await request.text();
    if (text.length > 32_000) return new NextResponse(null, { status: 413 });
    body = JSON.parse(text);
  } catch {
    return new NextResponse(null, { status: 400 });
  }

  const found: Violation[] = [];
  if (Array.isArray(body)) {
    for (const r of body.slice(0, 20)) {
      if (r && typeof r === "object" && (r as { type?: unknown }).type === "csp-violation") {
        const b = (r as { body?: unknown }).body;
        if (b && typeof b === "object") found.push(fromReportingApi(b as Record<string, unknown>));
      }
    }
  } else if (body && typeof body === "object" && "csp-report" in body) {
    const r = (body as Record<string, unknown>)["csp-report"];
    if (r && typeof r === "object") found.push(fromLegacy(r as Record<string, unknown>));
  }

  const now = Date.now();
  if (seen.size > 5_000) seen.clear();
  for (const v of found) {
    if (!v.directive) continue;
    const key = `${v.directive}|${v.blocked}|${v.page}`;
    const last = seen.get(key);
    if (last && now - last < HOUR) continue;
    seen.set(key, now);
    console.warn(
      "[csp]",
      JSON.stringify({ ...v, ua: request.headers.get("user-agent")?.slice(0, 160), build: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) }),
    );
  }
  return new NextResponse(null, { status: 204 });
}

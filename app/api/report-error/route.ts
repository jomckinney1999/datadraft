import { NextResponse } from "next/server";

/**
 * Browser errors, written to the Vercel logs.
 *
 * Until this existed, a page that broke for a real visitor broke silently:
 * nothing reached us unless they took the trouble to email. The browser
 * posts here from `components/error-reporter.tsx` (uncaught errors and
 * rejected promises) and `app/error.tsx` (a page that threw), and this route
 * prints one line that `vercel logs` and the dashboard's Logs tab can search
 * for `[client-error]`. No third-party service, no database table.
 *
 * What's kept is what debugging needs and nothing about the person: the
 * message, the top of the stack, the path (never the query string), the
 * error's digest if Next gave it one, the browser's user agent and the build.
 * Anything shaped like an email address is masked. It isn't trusted input,
 * so every field is clipped, and one visitor can send at most a few a minute.
 */

export const runtime = "nodejs";

const LIMIT_PER_MINUTE = 10;
const hits = new Map<string, { at: number; n: number }>();

function allowed(key: string): boolean {
  const now = Date.now();
  const seen = hits.get(key);
  if (!seen || now - seen.at > 60_000) {
    hits.set(key, { at: now, n: 1 });
    if (hits.size > 5_000) hits.clear();
    return true;
  }
  seen.n += 1;
  return seen.n <= LIMIT_PER_MINUTE;
}

const EMAIL = /[^\s@"'<>()]+@[^\s@"'<>()]+\.[a-z]{2,}/gi;

function clip(v: unknown, max: number): string | undefined {
  if (typeof v !== "string") return undefined;
  const t = v.replace(EMAIL, "[email]").trim();
  return t ? t.slice(0, max) : undefined;
}

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!allowed(ip)) return new NextResponse(null, { status: 429 });

  let body: Record<string, unknown>;
  try {
    const text = await request.text();
    if (text.length > 8_000) return new NextResponse(null, { status: 413 });
    body = JSON.parse(text);
  } catch {
    return new NextResponse(null, { status: 400 });
  }

  const message = clip(body.message, 500);
  if (!message) return new NextResponse(null, { status: 400 });

  const rawPath = clip(body.path, 200) ?? "";
  const path = rawPath.split(/[?#]/)[0] || undefined;

  const entry = {
    kind: body.kind === "route" || body.kind === "rejection" ? body.kind : "error",
    message,
    path,
    source: clip(body.source, 300),
    digest: clip(body.digest, 64),
    stack: clip(body.stack, 2_000),
    ua: clip(request.headers.get("user-agent"), 200),
    build: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7),
  };

  console.error("[client-error]", JSON.stringify(entry));
  return new NextResponse(null, { status: 204 });
}

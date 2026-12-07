/**
 * Whether this browser looks signed in, without loading Supabase: the same
 * cookie test middleware.ts uses (`sb-…-auth-token`, possibly chunked as
 * `.0`, `.1`). Pages call it before importing lib/progress-sync, so an
 * anonymous visitor never downloads the auth client just to find out there's
 * nobody to sync. A stale cookie only costs one getUser() that comes back
 * empty.
 */
export function hasSessionCookie(): boolean {
  if (typeof document === "undefined") return false;
  return document.cookie
    .split(";")
    .some((c) => {
      const name = c.trim().split("=")[0];
      return name.startsWith("sb-") && name.includes("auth-token");
    });
}

const SYNCED_KEY = "sqlsports.synced.v1";

/**
 * Pull and merge the account's progress once per browser session, so a solve
 * made on another device shows up here without a visit to /account.
 */
export function syncOncePerSession(): void {
  if (!hasSessionCookie()) return;
  try {
    if (sessionStorage.getItem(SYNCED_KEY)) return;
    sessionStorage.setItem(SYNCED_KEY, "1");
  } catch {
    /* storage blocked: sync anyway, it's idempotent */
  }
  void import("@/lib/progress-sync").then((m) => m.syncProgress()).catch(() => {});
}

/** Push this device's progress up after a change, if signed in. */
export function pushIfSignedIn(): void {
  if (!hasSessionCookie()) return;
  void import("@/lib/progress-sync").then((m) => m.pushProgress()).catch(() => {});
}

/** Push the graded-attempt book after a Submit, if signed in. */
export function pushAttemptsIfSignedIn(): void {
  if (!hasSessionCookie()) return;
  void import("@/lib/progress-sync").then((m) => m.syncAttempts()).catch(() => {});
}

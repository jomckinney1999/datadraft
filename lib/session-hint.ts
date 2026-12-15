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

/** How long an in-app visit trusts its last pull before asking again. */
const PULL_EVERY_MS = 60_000;
let lastPull = 0;

/**
 * Pull the account's progress and merge it in, so work done on another
 * device shows up here. The first call on every page load always pulls
 * (lastPull lives in memory, so a reload resets it); after that, moving
 * between pages or coming back to the tab pulls at most once a minute.
 * It used to be once per tab session, which meant reloading a tab that was
 * already open never saw the other device (2026-12-07).
 */
export function pullIfSignedIn(): void {
  if (!hasSessionCookie()) return;
  const now = Date.now();
  if (lastPull && now - lastPull < PULL_EVERY_MS) return;
  lastPull = now;
  void import("@/lib/progress-sync").then((m) => m.syncProgress()).catch(() => {});
}

const PUSH_AFTER_MS = 1500;
let pushTimer: ReturnType<typeof setTimeout> | undefined;

/**
 * Upload progress shortly after it changes. Debounced, because finishing a
 * lesson writes several times in a row (XP, streak, badges). The session is
 * checked when it fires, so a sign-out in between sends nothing.
 */
export function schedulePush(): void {
  if (typeof window === "undefined") return;
  if (pushTimer) clearTimeout(pushTimer);
  pushTimer = setTimeout(() => {
    pushTimer = undefined;
    if (!hasSessionCookie()) return;
    void import("@/lib/progress-sync").then((m) => m.pushProgress()).catch(() => {});
  }, PUSH_AFTER_MS);
}

/** Push this device's progress up after a change, if signed in. */
export function pushIfSignedIn(): void {
  if (!hasSessionCookie()) return;
  void import("@/lib/progress-sync").then((m) => m.pushProgress()).catch(() => {});
}

let rollCallTimer: ReturnType<typeof setTimeout> | undefined;

/**
 * Send Roll Call's board and scores up, if signed in: debounced while a board
 * is being played, at once (`now`) when it ends. It merges with the account's
 * copy first, so it can't undo a board another device finished.
 */
export function scheduleRollCallPush(now = false): void {
  if (typeof window === "undefined") return;
  if (rollCallTimer) clearTimeout(rollCallTimer);
  const go = () => {
    rollCallTimer = undefined;
    if (!hasSessionCookie()) return;
    void import("@/lib/progress-sync").then((m) => m.syncRollCall()).catch(() => {});
  };
  if (now) go();
  else rollCallTimer = setTimeout(go, 800);
}

/** Push the graded-attempt book after a Submit, if signed in. */
export function pushAttemptsIfSignedIn(): void {
  if (!hasSessionCookie()) return;
  void import("@/lib/progress-sync").then((m) => m.syncAttempts()).catch(() => {});
}

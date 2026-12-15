/**
 * Signing out, the same way from every place that offers it (the profile
 * menu, /account).
 *
 * This browser's progress is pushed to the account first, then the session
 * ends, then the progress that came from the account is cleared here, so the
 * next person on a shared computer doesn't see it, or merge it into their own
 * account when they sign in. It comes back on the next sign-in. If the push
 * fails, nothing is cleared: losing a learner's work is worse than leaving it
 * on the device they used.
 *
 * Kept quick on purpose (2026-12-07: the first version saved progress, then
 * attempt history, then signed out, about five seconds of "Signing out…" that
 * the owner read as "nothing happened"). The save and the sign-out each have
 * a short cap; the auth cookies are then expired here directly, so the page
 * can never still look signed in; and it lands on /account?signed_out=1,
 * which says so in words.
 *
 * Preferences (sport, look, sound) and per-browser scratch work (drafts, the
 * solve calendar) stay, as they never belonged to the account.
 */

const PROGRESS_KEYS = ["sqlsports.progress.v1", "sqlsports.pass.checked"];
const ATTEMPTS_KEY = "sqlsports.attempts.v1";
const AVATAR_KEY = "sqlsports.avatar.v1";
const ROLL_CALL_KEYS = ["sqlsports.rollcall.v1", "sqlsports.rollcall.history.v1"];
const SAVE_MS = 2500;
const SIGN_OUT_MS = 2500;

function within<T>(p: Promise<T>, ms: number, fallback: T): Promise<T> {
  return Promise.race([p.catch(() => fallback), new Promise<T>((r) => setTimeout(() => r(fallback), ms))]);
}

/** Expire every Supabase auth cookie (chunked or not) on this site. */
function dropAuthCookies(): void {
  for (const part of document.cookie.split(";")) {
    const name = part.trim().split("=")[0];
    if (name.startsWith("sb-") && name.includes("auth-token")) {
      document.cookie = `${name}=; Path=/; Max-Age=0; SameSite=Lax`;
    }
  }
}

export async function signOutHere(): Promise<void> {
  const [{ createClient, supabaseConfigured }, sync] = await Promise.all([
    import("@/lib/supabase/client"),
    import("@/lib/progress-sync"),
  ]);
  if (!supabaseConfigured()) {
    window.location.href = "/account";
    return;
  }
  // Progress and attempt history in parallel, under one short cap. Each is
  // cleared from this browser only if its own save finished.
  const [saved, attemptsSaved, avatarSaved, rollCallSaved] = await within(
    Promise.all([sync.pushProgress(), sync.syncAttempts().then(() => true), sync.pushAvatarIfSignedIn(), sync.syncRollCall()]),
    SAVE_MS,
    [false, false, false, false] as [boolean, boolean, boolean, boolean],
  );
  await within(
    createClient()
      .auth.signOut()
      .then(() => undefined),
    SIGN_OUT_MS,
    undefined,
  );
  try {
    dropAuthCookies();
    if (saved) for (const k of PROGRESS_KEYS) localStorage.removeItem(k);
    if (saved && attemptsSaved) localStorage.removeItem(ATTEMPTS_KEY);
    // The picture is yours, so it goes with the rest; kept if it never reached the account.
    if (avatarSaved) localStorage.removeItem(AVATAR_KEY);
    // Today's Roll Call board is the account's too: left here, the next
    // person to sign in would inherit it as their own day.
    if (rollCallSaved) for (const k of ROLL_CALL_KEYS) localStorage.removeItem(k);
    sessionStorage.removeItem("sqlsports.synced.v1");
  } catch {
    /* storage blocked: nothing to clear */
  }
  window.location.replace(`/account?signed_out=${saved ? "1" : "kept"}`);
}

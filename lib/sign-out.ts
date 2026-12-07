/**
 * Signing out, the same way from every place that offers it (the profile
 * menu, the drawer, /account).
 *
 * This browser's progress is pushed to the account first, then the session
 * ends, then the progress that came from the account is cleared here, so the
 * next person on a shared computer doesn't see it, or merge it into their own
 * account when they sign in. It comes back on the next sign-in. If the push
 * fails, nothing is cleared: losing a learner's work is worse than leaving it
 * on the device they used.
 *
 * Preferences (sport, look, sound) and per-browser scratch work (drafts, the
 * solve calendar) stay, as they never belonged to the account.
 */

const ACCOUNT_KEYS = ["sqlsports.progress.v1", "sqlsports.attempts.v1", "sqlsports.pass.checked"];

export async function signOutHere(): Promise<void> {
  const [{ createClient, supabaseConfigured }, sync] = await Promise.all([
    import("@/lib/supabase/client"),
    import("@/lib/progress-sync"),
  ]);
  if (!supabaseConfigured()) {
    window.location.href = "/account";
    return;
  }
  let saved = false;
  try {
    saved = await Promise.race([
      sync.pushProgress(),
      new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 4000)),
    ]);
    if (saved) await sync.syncAttempts().catch(() => {});
  } catch {
    saved = false;
  }
  await createClient().auth.signOut();
  try {
    if (saved) for (const k of ACCOUNT_KEYS) localStorage.removeItem(k);
    sessionStorage.removeItem("sqlsports.synced.v1");
  } catch {
    /* storage blocked: nothing to clear */
  }
  window.location.href = "/";
}
